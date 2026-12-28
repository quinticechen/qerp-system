# Legal and Compliance Basics

> Status: done 2026-12-28 (branch `vps/legal-compliance`); open points in §4.
> This lowers risk. It is not legal advice, and the texts have not been reviewed by a lawyer.

The user asked for 20 points to be in place in QERP. This document records what was decided for each one and what is still open.

## 1. The 20 points

| # | Point | What QERP does |
|---|---|---|
| 1–4 | Privacy policy, terms of service, refund policy, cookie policy | Four public pages in Chinese and English: `/privacy`, `/terms`, `/refund`, `/cookies` and the same under `/en`. Linked from the footer, sign-in page and checkout |
| 5 | Cookie notice | Shown once per device until dismissed. QERP stores only what sign-in and preferences need, so the notice informs and offers no accept / refuse choice that would change nothing |
| 6 | Consent on forms | Required, never pre-ticked: trial request, sign-up (Google sign-up too), checkout. Sign-up by email stores `terms_version` and `terms_accepted_at` in the user metadata |
| 7 | No excess data | Trial form: only name, phone and company are required; the optional fields (email, company size, note) help to choose a plan |
| 8 | Third-party SDKs | No advertising, analytics or tracking SDK. The processors are listed in the privacy policy (§3) |
| 9 | Dark patterns | The pricing page starts on monthly, not on the largest prepayment; nothing is preselected or worded to shame |
| 10 | Hidden fees | Tax included; the pricing page and checkout state the amount, the automatic renewal and that a card issuer may add its own foreign transaction fee |
| 11 | Fake reviews | None. Sample data on the home page is labelled as a sample |
| 12 | Unfounded claims | The 90% figure (5–6 hours → 30 minutes per order) has a note that results differ. The user has records that support it (2026-12-28); keep them |
| 13–15 | Alt text, contrast, keyboard | Every signed-in and public page audited in both languages: no missing alt text, contrast at WCAG AA, every control named and reachable by keyboard, skip links |
| 16 | Company information | Footer and legal pages, from `src/lib/companyInfo.ts` |
| 17 | Children | A business product for people aged 18 or over, stated in the terms, the privacy policy and the sign-up consent. No children's data is asked for |
| 18 | Cancel subscription | 「取消訂閱」 (cancel subscription) in Organization Settings opens the Stripe portal; no contact with us is needed |
| 19 | Licences | npm packages use permissive licences; interface fonts are the device's own; icons are lucide (ISC); the share images use Noto Sans TC (OFL) |
| 20 | Data deletion | Personal settings has a request by email. The team handles it by hand |

## 2. Decisions

- **A production build fails while the company email is missing** (`vite-plugin-public-pages.ts`): policies that name no contact would be worse than none. Previews show 「（待補…）」 (to be added).
- **An organization with a subscription that still renews can't be deleted** in the interface. Deleting is a soft delete that does not touch Stripe, so the customer would have kept being charged. Migration `20261228150000_block_deleting_subscribed_organization.sql` makes the database refuse it too (`55000`, `subscription_renews`), also when the owner updates the table directly (applied in the SQL Editor on 2026-12-28).
- Adding anything optional (analytics, ads, chat widgets) first needs a real choice in the cookie notice, and the privacy and cookie policies updated.
- Changing a policy: edit both `legal.json` files and `LEGAL_UPDATED`, the version people agree to.
- The user confirmed (2026-12-28) QWIZ AI LLC as the operator, the public contact email and these terms, drafted by the AI from how the system works: refund in full within 7 days of the first purchase, no pro-rata refund afterwards, reply in 5 working days, data requests handled within 30 days, Taiwan law, liability capped at the fees of the last 12 months.

## 3. Who processes data

Supabase (database and sign-in, Mumbai), Google Cloud Run (AI server, Mumbai), Vercel (website), OpenRouter with Google and Anthropic models (Query messages), Langfuse (EU; masked, 5% of replies plus failed and thumbs-down ones), Stripe (payment), Google (sign-in with Google).

## 4. Open points

1. The company address is not shown (user decision, 2026-12-28). Consumer law may require a business address for online sales to consumers (Taiwan: Consumer Protection Act, Article 18); ask the lawyer.
2. A lawyer reviews the texts.
3. The manta ray icon was generated with Gemini (user, 2026-12-28). An AI-generated image may have no copyright protection, so others might copy it; a trademark search and registration would protect it better.
4. Known vulnerabilities in packages: updated in a separate PR (branch `vps/update-packages`).
5. Google sign-up records no `terms_version`; the consent is only enforced on screen.
6. Uniform invoices (統一發票) are not covered.

## 5. Verification

`supabase/tests/block_deleting_subscribed_organization.test.sql` covers the database check; it was run against a local Postgres with stand-in tables, failing without the migration and passing with it.

`src/components/legal/legal.test.tsx`, `TrialRequestDialog.test.tsx` and `PricingPage.test.tsx` cover consent, the policies in both languages, the notice, the deletion block and the cancel link. The accessibility audit was a scripted walk through the built app with simulated data; it is not part of the repository.
