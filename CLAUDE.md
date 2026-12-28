# weave-flow-erp-system — Project Guide

紡織業 ERP 系統。All UI text comes from the translation files in `src/i18n/resources/`, with Traditional Chinese (`zh-TW`) as the source language (see [UI Text and Languages](#ui-text-and-languages)). Documentation (`README.md`, `docs/`) and program logic (variable names, function names, comments in code) are in English. When a doc quotes Chinese UI text, error messages or user utterances, keep the Chinese literal and add an English gloss.

## Sessions and Git

One session works on this project at a time (the parallel AI / RBAC sessions ended on 2026-12-22). Follow the Git Workflow in `../AGENTS.md`: a Session Branch, a PR into `main`, the user merges after checking the Preview.

- Stage files by explicit path (`git add <files>`) and check `git diff --cached --stat` before committing.
- `docs/SESSION_COORDINATION.md` records the ownership areas (AI / RBAC), the contracts between them (permission keys, API → Tool) and the handoff history: read it before changing a contract.

## Stack

- **Frontend:** React + TypeScript + Vite (port 8080)
- **UI:** shadcn/ui + Tailwind CSS
- **Backend:** Supabase (auth, database, RLS)
- **MCP Server:** Node.js on port 3100 (`mcp-server/`)
- **Package manager:** Bun

## Start Dev Environment

```bash
# Frontend (from weave-flow-erp-system/)
bun run dev          # starts on http://localhost:8080

# MCP / AI backend (from weave-flow-erp-system/mcp-server/)
bun run dev          # starts on http://localhost:3100
```

## Project Structure

```
weave-flow-erp-system/
├── src/
│   ├── components/
│   │   └── query/           ← AI Query chat UI (QueryFloatButton, QueryChat, MarkdownMessage)
│   ├── hooks/               ← Custom hooks (useAuth, useQueryChat, …)
│   ├── pages/               ← Route-level components
│   └── contexts/            ← OrganizationContext
├── mcp-server/
│   └── src/
│       ├── index.ts         ← HTTP server (CORS, /mcp, /query routes)
│       ├── agent/           ← AI query handler
│       └── tools/           ← MCP tool registrations per domain
├── scripts/
│   └── verify-query-ui.py  ← Browser-based UI verification agent
└── supabase/
    └── migrations/          ← Never modify without explicit user confirmation
```

## Mandatory Testing After Code Changes

**Run the verification script after every change that touches frontend UI or the /query endpoint.**

### Prerequisites

```bash
pip install playwright
playwright install chromium
```

### Command

```bash
# From weave-flow-erp-system/ — credentials loaded from .env automatically
python3 scripts/verify-query-ui.py

# Headless (no browser window, faster)
python3 scripts/verify-query-ui.py --headless
```

> Credentials are stored in `weave-flow-erp-system/.env` (`VERIFY_EMAIL` / `VERIFY_PASSWORD`). Never hardcode them here.

### What the Script Verifies

1. **Authentication** — Supabase session injection via localStorage
2. **Query Float Button** — visible, indigo gradient, manta ray SVG
3. **Chat Panel** — opens on click, shows header and welcome message, suggestion chips present
4. **Quick-reply → AI response** — suggestion chip sends message with `organization_id`, AI reply rendered in bubble
5. **Manual input (Enter)** — textarea accepts text, Enter key sends, reply received
6. **Clear & close** — trash button resets to welcome, toggle closes panel

### Passing Criteria

All checks must show `✅ PASS`. The "Thinking animation" check may show `ℹ️ INFO` (acceptable — mock API responds instantly). Any `❌ FAIL` must be fixed before the task is complete.

### Agent Evals (changes under `mcp-server/src/`)

`verify-query-ui.py` mocks `/query`, so agent behaviour (routing, prompts, tools, gateway) is covered by the unit tests and the eval harness. From `mcp-server/`:

```bash
bun run test                               # deterministic tool/adapter tests — run after every change; must all pass
bun run eval -- --label <short-change-name> # ONLY when the user explicitly asks for an eval
```

**Never run the eval (`bun run eval`, the GitHub workflow, or a script that calls models on eval cases) unless the user explicitly asks for it in that request.** It calls real models and costs money. After a change, run `bun run test`. If the change could affect agent behaviour (prompts, tool descriptions, routing, gateway), say that an eval would verify it and let the user decide. A passing `bun run test` completes the task.

The eval reads its cases from the Langfuse dataset `query-agent` (the source of truth — edit cases there, not in the repo; each run saves the set it used to `evals/snapshots/`), first checks that the fake data and simulated APIs still match the database (`evals/db-check.ts`), then replays the cases against real models with an in-memory fake database, runs them as a Langfuse experiment through the SDK (`evals/experiment.ts`; traces and config-backed scores), writes a report to `evals/reports/`, and adds a row to the experiment log in `docs/QUERY_AGENT_EVALS.md` §5 (full runs only). A run passes on its **outcome** (the draft, the tools the answer cannot come without — called by any agent, so the same case holds for the single agent and the router — and the facts in the reply) and the rules (no write, no ID, no false draft claim, no other organization's data, permissions, ≤ 30 s), never on tool order or routing. Not every case passes yet, so the bar is **no regression**: the run prints its baseline (the latest full run with the same architecture and primary models) and any case that went from ✅ to ❌. Each case runs once; a case that regresses runs twice more and counts as a regression only if it fails at least 2 of the 3 runs. Report those regressions, and the gates (task completion ≥ 85%, rules, 沒有權限 and draft-expecting cases 100%, average latency ≤ 10 s). When the database check fails, update the fixtures or `evals/fake-api.ts` — never skip it to get a baseline. Tool descriptions and prompts are fragile with the primary model: after any wording change, however small, tell the user an eval is advisable. Don't run it yourself. Production reads the system prompts from Langfuse (label `production`, in-code text as fallback): after changing a prompt in code, ship it with `bun run prompts -- push`, an eval with `--prompt-label candidate` (when the user asks for one), then `bun run prompts -- promote`. When a change fixes a known failure, add or tighten a case so it stays fixed. Leave the log's Decision column to the TPM. The eval can also be started by hand on GitHub (Actions → Query Agent Eval); it never gates merges. The LLM judge is calibrated against human labels with `bun run judge` (`docs/QUERY_AGENT_EVALS.md` §3.2) — until then its score is recorded only. To try other models, give a phase its own list in an `evals/configs/*.json` and run with `--config`; change production's `MODEL_POLICY` (`src/agent/ai-gateway.ts`) only after such a comparison. Running, metrics and Langfuse: `docs/QUERY_AGENT_EVALS.md`; case format and design: `docs/requirements/QUERY_AGENT_EVAL_REDESIGN.md`.

To debug a specific Query reply, look it up in `query_traces` by the `traceId` that `/query` returns: it records the route, every model attempt (with errors and fallbacks), the tool calls, tokens and latency. Failed, degraded, thumbs-down and 5% of other replies are also in Langfuse (environment `production`, de-identified), under the trace id `createTraceId(query_traces.id)` (`src/agent/langfuse.ts`). Production traces hold real conversations: keep the masking in `langfuse.ts` covering any new personal field a tool returns.

### What Counts as "No Automated Test Available"

If your change is to:
- Supabase migrations (schema/RLS)
- Non-Query pages (product, inventory, shipping, etc.)

…then the verification script does not cover it. In these cases, state explicitly what manual verification you performed and its result.

## Security Rules

- **RLS:** Every table must have `organization_id`-scoped policies. Never add PERMISSIVE policies that check role only (without org filter) — they bypass org isolation due to OR semantics.
- **CORS:** The mcp-server allowlist is in `mcp-server/src/index.ts` → `ALLOWED_ORIGINS`. Only add origins that the team controls.
- **JWT:** The `/query` and `/mcp` endpoints require a valid Supabase Bearer token. Never disable this check.
- **Organization & tool permissions:** `/query` (`organization_id` in the body) and `/mcp` (`X-Organization-Id` header) only serve organizations the user actively belongs to. Which tools the model gets is decided by `mcp-server/src/agent/auth-guard.ts` via the database function `user_has_organization_permission()` — the same one RLS uses. Grant AI access by setting a tool's `permission` key; never by hard-coding roles in the server.
- **Tools stay inside the selected organization:** RLS lets a user read every organization they belong to, so every tool query filters `organization_id = ctx.organizationId` (by-id lookups too), and writes check referenced records with `allInOrganization()`. `tests/org-isolation.test.ts` must cover each new tool.
- **Database objects stay inside the organization too:** views are created `WITH (security_invoker = true)` and expose `organization_id` so the UI can filter by the current organization (a view without it runs as its owner and bypasses RLS). A `SECURITY DEFINER` function that takes a user or organization id must answer only about the caller or the caller's organizations — call `can_inspect_organization()` (see `supabase/migrations/20261007130000_org_boundary_hardening.sql`). Run the Supabase security advisor after any such migration.
- **Owner-run functions live in the `private` schema:** business APIs, member RPCs and the permission functions are implemented as `SECURITY DEFINER` in `private`, which PostgREST does not expose; `public` holds a same-named `SECURITY INVOKER` wrapper that clients call. Change the implementation with `CREATE OR REPLACE FUNCTION private.<name>` — never `CREATE OR REPLACE` the `public` wrapper. A new owner-run function goes in `private`, plus a wrapper only if clients call it (pattern: `supabase/migrations/20261009140512_private_definer_functions.sql`). The security advisor should show no definer function in `public` callable by clients.
- **Service role only for billing:** the server runs everything with the caller's JWT. The one exception is the Stripe webhook, which has no user and writes `organization_subscriptions` through `mcp-server/src/billing/admin-store.ts`; never use that client for anything else. Stripe prices are looked up by `qerp_<plan>_<period>`; keep `src/lib/billingPlans.ts`, `private.plan_limits()` and Stripe in step (`docs/requirements/PRICING_AND_BILLING.md` §2).
- **The AI never writes directly:** in the agent loop, `write` tools only create drafts (`query_pending_actions`); the write runs when the user confirms the card (`POST /query/actions/:id/confirm`, `mcp-server/src/agent/actions.ts`), which re-checks membership and permission and claims the action atomically. A new write tool needs `summarize()` (card text with names, never IDs); the registry refuses one without it. The eval fails any case where the agent loop writes.

## Record Dialogs

Every record a page lists (customers, factories, products, colors, shelves, orders, purchase orders, receiving batches, rolls, shippings, members) opens in `RecordDialog` (`src/components/common/RecordDialog.tsx`); the full rule is `docs/requirements/UI_CONSISTENCY.md`.

- **View mode first, always.** Top right: 編輯紀錄 + close. Bottom right: 編輯, only when the member may edit and the record is not cancelled. Show every field; `DetailField` prints「-」for empty ones.
- **Edit mode after 編輯.** Top right: close only. Bottom right: 取消 (back to view, changes discarded) + 更新. Bottom left: `CancelRecordButton` for documents or `ActiveToggleButton` for master data. After saving, stay open in view mode — lists pass the record by id from their latest query data.
- **Create mode.** Top right: close. Bottom right: 取消 + 建立. Use the same fields as edit mode.
- Lay out content with `DetailSection`, `DetailField` and `FormField`; never `CardTitle` inside a dialog (its size is a page title). Number fields use `NumberInput`.
- Confirmation steps (transfer ownership, delete organization), forgot password and password change are not records and keep plain dialogs.

## UI Text and Languages

Every signed-in page is available in `zh-TW` and `en` (`docs/requirements/MULTI_LANGUAGE.md`, with the table of English trade terms); language terms are defined in `CONTEXT.md`.

- **New or changed UI text goes into `src/i18n/resources/<locale>/<area>.json`** for every language, never into a component. Read it with `useTranslation()`; outside React use `i18n.t()` at the moment the text is needed, not in a module constant. `src/i18n/untranslatedText.test.ts` fails on Chinese text in code outside its allowed list (stored Chinese values).
- Keys describe meaning, not wording. Use named placeholders (`{{name}}`) for values; never join translated fragments. `src/i18n/i18n.test.ts` fails when a language lacks a text or a placeholder.
- Dates and numbers: `useFormat()` (`src/hooks/useFormat.ts`), never `toLocaleString('zh-TW')`. Time zone (Taiwan) and currency (TWD) do not follow the language.
- Database errors: show them with `apiErrorMessage(error)` (`src/lib/api/client.ts`), never `error.message`. A new Chinese message in a migration also goes, word for word with `{{name}}` for its values, into `errors.json`; `src/lib/serverMessages.test.ts` fails when one is missing. Copy both `errors.json` files to `mcp-server/src/locale/errors.<locale>.json`, which must be identical.
- Text the Query server writes itself (fixed replies, card titles and labels) is Chinese in the code, with its English in `mcp-server/src/locale/text.ts`; a new one needs an entry there. New columns and tables in the edit history go into `audit.json`.
- Words used in several areas are in `terms.json`; the rest is in the file of its area.
- What users typed and stored values are data and are not translated. For stored codes, show the label from its helper while rendering: `statusLabel()`, `qualityLabel()`, `roleLabel()`, `productCategoryLabel()`, `planLabel()`. Never save, compare or reset a form to a label.
- Tests run in `zh-TW` and find elements by their Chinese text.
- The public pages (home, pricing, the four policies) take their language from the address (`/`, `/pricing` Chinese; `/en`, `/en/pricing` English), not from the interface. Their texts are in `public.json`; read them with `usePublicPage()`, link between them with its `path()`, and pass `publicPage` to `SEO` (`docs/requirements/HOME_PAGE.md` §2.1).

## Legal Pages and Personal Data

Decisions and open points: `docs/requirements/LEGAL_COMPLIANCE.md`.

- Policy texts are in `legal.json` (every language). When one changes, change `LEGAL_UPDATED` in `src/lib/companyInfo.ts` too: it is the version people agree to.
- A production build fails while `COMPANY` in `companyInfo.ts` lacks the email. The company address is left out on purpose (user decision).
- New personal data, a new service that receives it, or anything stored in the browser goes into the privacy and cookie policies in the same change. Analytics, ads and other optional storage first need a real accept / refuse choice in `CookieNotice`.
- Consent boxes are required and never pre-ticked. Every control has a name (`Label` or `aria-label`) and works from the keyboard.

## Unfinished Features

Users must never meet a control that does nothing. Any UI whose feature is not implemented yet (a setting that is not saved, a button with no handler, a card of placeholders) is wrapped in `UnfinishedFeature` (`src/components/common/UnfinishedFeature.tsx`):

- **Production**: not rendered at all (the production build drops it).
- **Local and staging**: shown with a grey background, a dashed border and a「尚未實作」label, with its inputs disabled, so it can still be reviewed.

The environment comes from `src/lib/appEnvironment.ts` (`APP_ENV`, `SHOW_UNFINISHED_FEATURES`). `vite.config.ts` sets it at build time from Vercel's `VERCEL_ENV`: `production` → production, `preview` → staging; the dev server is development. Set `VITE_APP_ENV` to override.

- Wrap whole cards or sections, not single inputs; pass a grid span such as `lg:col-span-2` as the wrapper's `className`.
- For a short value or line of text inside a working card (e.g. a placeholder trend figure), use `variant="inline"`.
- Remove the wrapper in the same change that makes the feature work.
- Do not ship a half-wired feature unwrapped: if saving, the permission check or the database part is missing, it is unfinished.

## Documentation

- `README.md`: the product from the user's side — who it is for, what they can do, how it behaves — and the docs index. No technical detail; architecture, code layout and dev commands live in `docs/TECH_STACK.md`.
- `docs/`: the current state — features, tech stack, services, dependencies, API, tables, permissions, AI agent, evals. Describe what exists now, not plans.
- `docs/requirements/`: requirements, plans and decisions. Write the requirement there before building it.
- **When a requirement (or one of its phases) is done, update the matching `docs/` file in the same change** — the mapping is in `docs/requirements/README.md`. A change is not complete while the current-state docs still describe the old behaviour.

## Known Configuration

| Item | Value |
|------|-------|
| Frontend port | 8080 |
| MCP server port | 3100 |
| Query backend (production) | Google Cloud Run — service `query-ai-agent`, `asia-south1`, project `erp-system-463209`, `https://query-ai-agent-189729990634.asia-south1.run.app`. Built by continuous deployment from `mcp-server/Dockerfile` (build context `mcp-server/`); env vars `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `OPENROUTER_API_KEY`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASE_URL` set on the service (optional `LANGFUSE_SAMPLE_RATE`, default 0.05); billing adds `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, optional `STRIPE_PORTAL_CONFIGURATION`, and for test accounts `STRIPE_TEST_SECRET_KEY`, `STRIPE_TEST_WEBHOOK_SECRET`, `STRIPE_TEST_EMAILS` |
| Frontend → Query backend | `VITE_QUERY_API_URL` (set in Vercel to the Cloud Run URL; unset locally → `http://localhost:3100`; override locally in `.env.local`) |
| Supabase project ref | gyiyedvutcbwzpbcsmjc |
| Test account | quinticechen@gmail.com |
| Supabase OAuth redirect | Must include `http://localhost:8080/**` in Supabase dashboard allowlist |
