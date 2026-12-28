import { SupabaseClient } from "@supabase/supabase-js";
import { authGuard } from "./auth-guard.js";
import { answerQuery } from "./answer.js";
import { isRateLimited, RATE_LIMIT_REPLY } from "./input-guard.js";
import { quotaReply } from "../billing/quota.js";
import { TraceRecorder } from "./trace.js";
import { traceQuery, type QueryTraceHandle } from "./langfuse.js";
import { EntityCollector, combineObservers, entitiesFromHistory, loadHistory, toModelHistory, type StoredMessage } from "./memory.js";
import type { GatewayModel } from "./ai-gateway.js";
import { createActions, addActionCards, type PersistedAction } from "./actions.js";
import { replyLocale, toLocale } from "../locale/locale.js";
import { localizeFixed } from "../locale/text.js";
import type { Draft } from "../tools/types.js";
import type { ConversationMessage } from "./sub-agents.js";

/** Whole-request budget; each model attempt is also capped (ai-gateway.ts). */
const REQUEST_TIMEOUT_MS = 90_000;

/**
 * Shown when the agent fails (every model failed, a tool threw): no technical detail reaches the
 * user (QUERY_AGENT_TPM_ALIGNMENT.md §3.4); the error itself is kept in query_traces.
 */
export const AGENT_FAILURE_REPLY = "Query 這次沒辦法完成，請稍後再試，或換個方式描述你要做的事。";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface QueryRequest {
  message: string;
  organizationId: unknown;
  /** The chat session; history is read from it and the reply is saved to it. */
  sessionId?: unknown;
  /** The user message (already saved) this request answers; history is everything before it. */
  messageId?: unknown;
  /** Only for callers without a session (stateless); ignored when sessionId is valid. */
  history?: ConversationMessage[];
  /** The Interface Locale; missing or unknown means Traditional Chinese. */
  locale?: unknown;
}

export interface QueryResponse {
  reply: string;
  allowedToolCount: number;
  /** query_traces.id — lets a reported problem be looked up. */
  traceId: string;
  /** The saved assistant message; null when there is no session or saving failed (caller saves it). */
  messageId: string | null;
  /** Writes awaiting confirmation (POST /query/actions/:id/confirm); a card is added to the session for each. */
  actions: PersistedAction[];
}

const asUuid = (v: unknown): string | null => (typeof v === "string" && UUID_RE.test(v) ? v : null);

/** The chat session, if the caller sent one that belongs to them and this organization. */
async function resolveSessionId(supabase: SupabaseClient, sessionId: unknown, organizationId: string): Promise<string | null> {
  const id = asUuid(sessionId);
  if (!id) return null;
  const { data } = await supabase.from("query_sessions").select("id")
    .eq("id", id).eq("organization_id", organizationId).maybeSingle();
  return data?.id ?? null;
}

async function saveReply(
  supabase: SupabaseClient,
  sessionId: string,
  reply: string,
  metadata: StoredMessage["metadata"]
): Promise<string | null> {
  const { data, error } = await supabase.from("query_messages")
    .insert({ session_id: sessionId, role: "assistant", content: reply, metadata })
    .select("id").single();
  if (error) {
    console.error("[Query] 儲存回覆失敗:", error.message);
    return null;
  }
  return (data as { id: string }).id;
}

/**
 * 主入口：接收用戶訊息，完整走完三層流程
 * Layer 1 → Auth Guard（組織成員與權限）
 * Layer 2 → Router Agent
 * Layer 3 → Sub Agents
 */
export async function handleQuery(
  supabase: SupabaseClient,
  request: QueryRequest,
  options: { models?: GatewayModel[] } = {}
): Promise<QueryResponse> {
  const access = await authGuard(supabase, request.organizationId);
  const sessionId = await resolveSessionId(supabase, request.sessionId, access.organizationId);
  const stored: StoredMessage[] = sessionId
    ? await loadHistory(supabase, sessionId, asUuid(request.messageId))
    : request.history ?? [];

  const trace = new TraceRecorder();
  const meta = { userId: access.userId, organizationId: access.organizationId, sessionId };
  // One Langfuse trace per request, its id derived from query_traces.id (langfuse.ts).
  return traceQuery({ id: trace.id, ...meta, input: request.message }, (lf) =>
    answerAndSave(supabase, request, access, sessionId, stored, trace, lf, options)
  );
}

async function answerAndSave(
  supabase: SupabaseClient,
  request: QueryRequest,
  access: Awaited<ReturnType<typeof authGuard>>,
  sessionId: string | null,
  stored: StoredMessage[],
  trace: TraceRecorder,
  lf: QueryTraceHandle,
  options: { models?: GatewayModel[] }
): Promise<QueryResponse> {
  const entities = new EntityCollector();
  const drafts: Draft[] = [];
  const locale = toLocale(request.locale);
  const meta = { userId: access.userId, organizationId: access.organizationId, sessionId };

  // Rate limit (TPM §3.3): answered without the agent; the trace row still counts the request.
  if (await isRateLimited(supabase, access.userId)) {
    const limited = localizeFixed(RATE_LIMIT_REPLY, locale);
    await trace.save(supabase, meta);
    lf.end({ output: limited, degraded: false, metadata: { rate_limited: true } });
    const messageId = sessionId ? await saveReply(supabase, sessionId, limited, { trace_id: trace.id }) : null;
    return { reply: limited, allowedToolCount: access.allowedTools.length, traceId: trace.id, messageId, actions: [] };
  }

  // Plan allowance (PRICING_AND_BILLING.md §3): a pending organization, or one past its monthly
  // Query messages, gets a fixed reply without the agent.
  const planLimit = await quotaReply(supabase, access.organizationId);
  if (planLimit) {
    const planReply = localizeFixed(planLimit, locale);
    await trace.save(supabase, meta);
    lf.end({ output: planReply, degraded: false, metadata: { plan_limited: true } });
    const messageId = sessionId ? await saveReply(supabase, sessionId, planReply, { trace_id: trace.id }) : null;
    return { reply: planReply, allowedToolCount: access.allowedTools.length, traceId: trace.id, messageId, actions: [] };
  }

  try {
    let agentError: unknown = null;
    const answer = await answerQuery(
      request.message,
      { supabase, userId: access.userId, organizationId: access.organizationId },
      access.allowedTools,
      toModelHistory(stored),
      {
        observer: combineObservers(trace, entities),
        deadline: Date.now() + REQUEST_TIMEOUT_MS,
        entities: entitiesFromHistory(stored),
        drafts,
        models: options.models,
        replyLocale: replyLocale(request.message, locale),
      }
    ).catch((err: unknown) => {
      // The agent's own failure: answer politely and keep no half-made drafts. Failures before
      // this point (sign-in, membership) still fail the request.
      agentError = err;
      drafts.length = 0;
      return AGENT_FAILURE_REPLY;
    });
    const reply = localizeFixed(answer, locale);
    await trace.save(supabase, agentError ? { ...meta, error: agentError } : meta);
    const actions = await createActions(supabase, drafts, meta, locale);
    lf.end({
      output: reply,
      degraded: trace.degraded,
      error: agentError ?? undefined,
      metadata: { ...trace.summary(), drafts: drafts.map((d) => d.tool) },
    });
    // action_ids marks a reply that introduced drafts — its text is left out of later model
    // history (memory.ts toModelHistory) because the model imitates it instead of calling tools.
    const messageId = sessionId
      ? await saveReply(supabase, sessionId, reply, {
          trace_id: trace.id,
          entities: entities.entities,
          ...(actions.length ? { action_ids: actions.map((a) => a.id) } : {}),
        })
      : null;
    // Cards go after the reply so the conversation reads: answer, then what to confirm.
    if (sessionId) await addActionCards(supabase, sessionId, actions);
    return { reply, allowedToolCount: access.allowedTools.length, traceId: trace.id, messageId, actions };
  } catch (err) {
    await trace.save(supabase, { ...meta, error: err });
    throw err;
  }
}
