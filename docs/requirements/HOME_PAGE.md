# Public Home Page and Free-Trial Requests

> Requirement document. Status: live since 2026-11; redesigned and available in English (2026-12-28, §2.1). Owner: user request (neither parallel session; see [SESSION_COORDINATION.md](../SESSION_COORDINATION.md) §6).

## 1. Goal

`https://qerp.qwizai.com/` used to show a spinner and send every visitor to `/login`. Search engines and people arriving from a shared link saw nothing about the product. The Home page explains QERP to a textile business owner and collects free-trial requests, and it is set up to be found and shared (title, description, canonical URL, Open Graph, structured data).

## 2. Decisions (user, 2026-11-16)

| Question | Decision |
|----------|----------|
| Product name | **QERP** (matches the domain). The UI subtitle stays 紡織業 ERP |
| Main call to action | 「免費試用」 (free trial) opens a request form. After 「建立」 (create), the form is replaced by a thank-you message: the team will call and open the account as soon as possible. **Changed the same day**: 「免費試用」 now goes to `/pricing`, and the form opens from the free plan there ([PRICING_AND_BILLING.md](./PRICING_AND_BILLING.md)) |
| Form fields | Name, phone and company name are required; email, company size and note are optional |
| Where requests go | A new Supabase table `trial_requests`; the team reads it in the Supabase dashboard. No email notification for now |
| Self sign-up | Kept: the login page's sign-up tab works as before, and the Home page links to 登入 (sign in) |
| Signed-in visitors | Opening `/` still goes to `/dashboard` (or `/create-organization` without an organization), as before |

### 2.1 Redesign and English version (user, 2026-12-28)

| Question | Decision |
|----------|----------|
| Languages | Traditional Chinese keeps its addresses (`/`, `/pricing`); English is at `/en` and `/en/pricing`. The **address** decides the language of a public page, not the Interface Locale. The header has a language switch; visitors are never redirected by browser language |
| Reference | [B2B landing page examples](https://www.flowtrix.co/blogs/12-b2b-landing-page-design-examples): one benefit in the headline, one repeated call to action, key results near the top, motion that explains the product |
| Key result | The user reported that processing one order went from "5~6" to 30 minutes. The page says **5–6 hours → 30 minutes, 90% less** (worked out from the shorter 5 hours, so it is not overstated). The user was asked to confirm the unit (hours) and that the figure may be published, and approved it (2026-12-28) |
| Other numbers | Only what the product guarantees (one order record, no AI change without confirmation). No invented customers, logos or quotes. The Standard plan is marked 推薦 (recommended) instead of 最多人選擇 (most chosen), which had no data behind it |
| Motion | Short, plays once, CSS and `IntersectionObserver` only (no animation library). With "reduce motion" on, or without `IntersectionObserver`, everything is shown at once |
| Prices | Stay in TWD in both languages |

## 3. Page content

Header (logo, section links, language switch, sign in, free trial) → hero with a sample order that moves through its four steps → key result → the problem (three lists become one order) → how it works (the picture follows the step being read; on phones each step has its own) → Query with a sample conversation → features and the four roles → FAQ → closing call to action → footer. The texts are in `src/i18n/resources/<locale>/public.json`; what appears in which order is in `src/components/home/homeContent.ts`.

## 4. Free-trial requests

- `public.trial_requests` has no `organization_id`: the visitor is not signed in and belongs to no organization yet. This is the one exception to the "every table is organization-scoped" rule, and it is safe because clients can only insert.
- Clients (`anon`, `authenticated`) may insert only the form's columns; there is no SELECT, UPDATE or DELETE grant or policy. `status` (`new` → `contacted` → `activated`, or `declined`) is set by the team.
- Database checks repeat the form's validation (lengths, phone characters, email shape, size options).
- Rate limit, in a `private` definer trigger: the same phone once per 10 minutes, at most 30 requests per hour overall. It fails with `PT429` (HTTP 429) and 「申請太頻繁，請稍後再試」 (too many requests, try again later).
- The form also has a hidden honeypot field; a filled-in honeypot shows the thank-you message without saving.

## 5. SEO

- The build writes one HTML file per public page and language (`index.html`, `pricing.html`, `en.html`, `en/pricing.html`, and the four policies of [LEGAL_COMPLIANCE.md](./LEGAL_COMPLIANCE.md); `vite-plugin-public-pages.ts`, texts from `public.json`) with its own `lang`, title, description, canonical URL, language alternates, Open Graph and Twitter tags, and JSON-LD, for crawlers and link previews that don't run JavaScript. `vercel.json` serves them at their addresses. At startup the app removes these static tags, so `react-helmet-async` (`SEO`) is the only source on each page.
- The Home page adds JSON-LD `SoftwareApplication`, `Organization`, `WebSite` and `FAQPage` (from the same FAQ the page shows).
- Each language is canonical to its own address, and both list each other (`hreflang` `zh-TW`, `en`, and `x-default` = Chinese).
- Canonical URLs always use `https://qerp.qwizai.com` plus the path, so Vercel preview URLs don't compete with production.
- Share images (1200×630): `public/og-image.png` (Chinese) and `public/og-image-en.png` (English).
- `sitemap.xml` lists only the public pages (home, pricing and the four policies in both languages, `/login`); `robots.txt` keeps crawlers out of the signed-in app pages.

## 6. Out of scope

Email or LINE notifications for new requests, and an admin screen for requests in the ERP.
