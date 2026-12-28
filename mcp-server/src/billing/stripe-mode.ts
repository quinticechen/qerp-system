/**
 * Stripe live or test mode (docs/requirements/PRICING_AND_BILLING.md §5). The Previews and production share
 * this server and the database, so the mode follows the signed-in account, never the origin: an origin can
 * be forged, and a test card must not activate a real customer's organization.
 */

import { AccessError } from "../agent/auth-guard.js";
import { verifyStripeSignature } from "./signature.js";
import { StripeClient } from "./stripe-client.js";

type Env = Record<string, string | undefined>;

const isTester = (env: Env, email: string | undefined): boolean =>
  !!email && (env.STRIPE_TEST_EMAILS ?? "").split(",").map((entry) => entry.trim().toLowerCase()).includes(email.toLowerCase());

function liveClient(env: Env): StripeClient {
  if (!env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  return new StripeClient(env.STRIPE_SECRET_KEY, undefined, env.STRIPE_PORTAL_CONFIGURATION);
}

function testClient(env: Env): StripeClient {
  if (!env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_")) throw new Error("STRIPE_TEST_SECRET_KEY is not a test key");
  return new StripeClient(env.STRIPE_TEST_SECRET_KEY);
}

/** Test mode for the accounts in STRIPE_TEST_EMAILS, live for everyone else; a Preview never takes real payments. */
export function stripeForUser(env: Env, email: string | undefined, fromPreview: boolean): StripeClient {
  if (isTester(env, email)) return testClient(env);
  if (fromPreview) throw new AccessError("測試環境只有測試帳號可以付款", 403);
  return liveClient(env);
}

/** The Stripe client for a webhook, by which endpoint's secret signed it; null when neither did. */
export function stripeForWebhook(env: Env, rawBody: string, signature: string | undefined): StripeClient | null {
  if (verifyStripeSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET ?? "")) return liveClient(env);
  if (verifyStripeSignature(rawBody, signature, env.STRIPE_TEST_WEBHOOK_SECRET ?? "")) return testClient(env);
  return null;
}
