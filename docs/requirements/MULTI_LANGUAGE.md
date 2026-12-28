# Multi-language Interface

> Requirement document. Status: built, release in review. Phase 1 built (2026-12-28; migration `20261228070000_organization_default_locale.sql` applied 2026-12-28), phase 2 built (2026-12-28), phase 3 built (2026-12-28; email templates drafted but not in Supabase yet), phase 4 built (2026-12-28; the language settings reach production when its PR is merged). Owner: user request. Terms are defined in [CONTEXT.md](../../CONTEXT.md).
>
> Decisions marked **(user)** were accepted by the user on 2026-12-28. Those marked **(proposed)** were added while writing this spec and are confirmed by approving it.

## Problem Statement

QERP exists only in Traditional Chinese. A member who does not read Chinese cannot use it, and an organization with an international team has no way to choose the language its members work in. The language is fixed throughout: page text, status names, dates, error messages, Query AI replies and system emails.

## Solution

QERP is available in Traditional Chinese (`zh-TW`) and English (`en`) first, and is built so that more languages can be added by adding translations.

- An organization sets its **Default Locale** on 組織設定 (organization settings).
- Each user can set a **Preferred Locale** in 個人設定 (personal settings), or leave it on 跟隨組織預設 (follow the organization default).
- QERP shows the **Interface Locale**: the user's Preferred Locale, otherwise the current organization's Default Locale, otherwise Traditional Chinese. Changing it takes effect at once, without a reload.

What people type into QERP (names, notes, addresses) is never translated.

## User Stories

### Organization default

1. As an owner or admin, I want to set my organization's Default Locale, so that members work in our common language without setting anything.
2. As an editor or viewer, I want to see the Default Locale read-only, so that I know what 跟隨組織預設 gives me.
3. As an owner or admin, I want a change of the Default Locale to reach every member who follows it, so that I do not have to ask each one.
4. As an owner or admin, I want a change of the Default Locale recorded in 編輯紀錄 (edit history), so that I can see who changed it.
5. As the owner of an existing organization, I want it to stay in Traditional Chinese after the release, so that nothing changes without my decision.
6. As a user creating an organization, I want it to start with Traditional Chinese, so that creation needs no extra step.

### Personal preference

7. As a user, I want to choose my own language, so that I can work in the one I read best.
8. As a user, I want my choice to win over every organization's default, so that it never changes unexpectedly.
9. As a user, I want to return to 跟隨組織預設, so that I can undo my choice.
10. As a user, I want the interface to change as soon as I choose, so that I can check it immediately.
11. As a user, I want my choice on every device I sign in on, so that I set it once.
12. As a user, I want each language listed by its own name (繁體中文, English), so that I can find mine in an interface I cannot read.
13. As a user, I want nobody else to be able to change my language through member management, so that it stays mine.
14. As a user, I want a clear message if my choice cannot be saved, and the interface to go back, so that what I see is what is saved.
15. As a new member, I want to start on 跟隨組織預設, so that I see my team's language from the first visit.

### Several organizations

16. As a member of a Chinese and an English organization who follows the default, I want the language to change when I switch organization, so that each is shown in its own language.
17. As a member of several organizations with a Preferred Locale, I want the language to stay the same when I switch, so that my choice holds everywhere.

### Before sign-in

18. As a returning user, I want the sign-in page in the language I last used on this device, so that I can read it.
19. As a first-time visitor, I want the sign-in, sign-up, reset-password and accept-invitation pages in my browser's language when QERP supports it, so that I can get started.
20. As a visitor whose browser language is not supported, I want Traditional Chinese, so that the page is complete.
21. As a user opening QERP, I want no flash of another language while it loads, so that it feels stable.

### Using QERP

22. As an English-speaking member, I want every signed-in page, dialog, button, tooltip, empty state and confirmation in English, so that I can do my whole job.
23. As a user, I want order, payment, purchase and shipping statuses, fabric grades, roles and permission names in my language, so that I understand the records.
24. As a user, I want dates and numbers written the way my language writes them, so that I do not misread them.
25. As a user, I want amounts to stay in New Taiwan dollars and dates to stay on Taiwan time in every language, so that all members see the same facts.
26. As a user, I want form validation and failed-action messages in my language, so that I know what to correct.
27. As a user, I want error messages to keep the details (which product, how many kilograms), so that I can act on them.
28. As a user, I want 編輯紀錄 in my language, including old entries, so that I can read the whole history.
29. As a user, I want names and notes shown exactly as typed, so that they match our documents.
30. As a screen-reader user, I want icon-button names in my language and the page language declared, so that it is read out correctly.
31. As a user, I want a missing translation to show readable Traditional Chinese, so that I never see a technical key.
32. As a user filling in a form, I want my input kept when the language changes, so that I do not lose work.

### Query AI

33. As a user, I want Query to answer in the language I ask in, so that the conversation feels natural.
34. As a user who sends only a document number, I want the answer in my Interface Locale, so that it is still readable.
35. As a user, I want confirmation cards and their buttons in my Interface Locale, so that I know exactly what I am confirming.
36. As a user, I want Query never to claim a draft that does not exist, in any language, so that I can trust it.
37. As a user, I want earlier conversations and cards kept in their original language, so that the record is what was really said.
38. As a user, I want Query to repeat customer and product names exactly as stored, so that I can find them.

### System emails

39. As an invited person without an account, I want the invitation in the inviting organization's Default Locale, so that it is in the language of the team I am joining.
40. As an existing user, I want system emails in my Preferred Locale, so that I can read them.

### Release and maintenance

41. As a production user, I want the language setting to appear only when the whole signed-in product is translated, so that I never meet a mixed-language interface.
42. As the product owner, I want to review the translation in the Vercel Preview, so that I can correct terms before release.
43. As a developer, I want a check to fail when a language lacks a text, so that gaps are found before release.
44. As a developer, I want to add a language without changing pages, so that the next one costs only translation.

## Implementation Decisions

### Languages and library

- First languages: `zh-TW` (source language) and `en`. **(user)**
- Library: `i18next` with `react-i18next`, translation files in the repository. It fits the many "code → text" lookups (statuses, roles, permissions, error codes) and needs no compile step. No translation service. **(user)**
- Translations are split by business area. `zh-TW` is bundled as the fallback; other languages load on demand. A change of language waits until its texts are loaded. **(proposed)**
- Keys describe meaning, not wording, and are type-checked against `zh-TW`. Sentences with values use named placeholders, never joined fragments. **(proposed)**
- One module owns the list of supported languages; the frontend validates every stored or received value against it and ignores unknown ones. **(proposed)**

### Which locale applies

- The Interface Locale is resolved in one place, as a pure function of Preferred Locale, current organization's Default Locale, device value and browser language. **(proposed)**
- Signed in: Preferred Locale → Default Locale → `zh-TW`. **(user)**
- Signed out: last locale used on the device → browser language if supported → `zh-TW`. Any Chinese browser language maps to `zh-TW`, any English one to `en`. **(proposed)**
- Signed in without an organization (creating one or accepting an invitation): Preferred Locale, otherwise the signed-out rule. **(proposed)**
- The device value is a cache of the last Interface Locale. It is used during loading to avoid a flash and never overrides a resolved setting. **(proposed)**
- The page's declared language follows the Interface Locale; the public pages stay `zh-TW`. **(proposed)**

### Default Locale

- A new required column on the organizations table, default `zh-TW`, limited to supported languages by a check constraint. Existing organizations get `zh-TW`. **(user)**
- Saved through the existing organization-information API by adding one accepted field, with the same permission (`canEditSystemSettings`), dry run and stable error codes. Row-level security is not widened. **(user)**
- Shown in the 組織資訊 (organization information) card, following its view and edit modes. The organization loaded at startup includes it, so no extra request is needed. A save refreshes the loaded organizations silently. **(proposed)**
- The existing audit trigger records the change; the history needs a label for the field. **(proposed)**

### Preferred Locale

- Stored in the signed-in user's Supabase Auth user metadata, absent when following the organization. **Not** in the profiles table: members with `canEditUsers` can update member profiles there, and every change would enter the edit history. Accepted cost: usage per language is not easy to report. **(user)**
- User metadata is editable by its user, so it is used for display only, never for permissions. **(proposed)**

### Formatting

- Dates, times and numbers go through shared formatting helpers that take the Interface Locale; the hard-coded `zh-TW` formatting is replaced. **(user)**
- Time zone stays `Asia/Taipei` and is stated explicitly when formatting timestamps; currency stays TWD. Both are operating settings, not language. **(user)**
- Date-only values are formatted without a time-zone shift. **(proposed)**

### Text that comes from the database

- Business APIs already return a stable code with each error (about 70 codes). The frontend translates by code and falls back to the server's Chinese message for an unknown code. **(user)**
- Errors whose message contains values also return those values as structured parameters in an additive way, so existing clients keep working. **(proposed; not needed, see the phase 3 notes)**
- User-reachable errors raised without a code get one. Which are still reachable is established at the start of phase 3, because old migrations contain superseded functions. **(proposed; not needed, see the phase 3 notes)**
- Stored values that happen to be Chinese stay as data: the default product category `布料` is not translated. The default conversation title `新對話` stays the stored marker, because the code compares against it, and is translated only when displayed. **(proposed)**

### Query AI

- The query request and the confirm / cancel requests carry the Interface Locale. The server validates it and uses `zh-TW` when it is missing or unknown, so older clients keep working. **(proposed)**
- Replies follow the language of the user's message; when that is unclear, the Interface Locale. **(user)**
- Confirmation cards, result lines and the server's fixed replies use the Interface Locale. A card's text is stored in the language in which it was created and is not translated later. **(user)**
- The check for false draft claims recognises Chinese wording only, so an English claim would pass. It must cover every supported language **before** Query may answer in that language; the evals share the same rule. The number of drafts actually created remains the source of truth. **(proposed)**
- System prompts stay in Chinese; only the reply-language rule changes. Production prompts live in Langfuse, so they ship through the existing push and promote steps. **(proposed)**
- An eval is advisable for this change, including English cases. It runs only when the user asks for it. **(user)**

### System emails

- Supabase Auth sends them, so the templates choose the language from user metadata: Preferred Locale, otherwise the locale recorded at sign-up, otherwise `zh-TW`. **(proposed)**
- The recorded sign-up locale is the inviting organization's Default Locale for an invitation, and the Interface Locale for self sign-up. It is a separate value, so an invited person still starts on 跟隨組織預設. **(proposed)**
- An existing user invited to another organization gets the email in their own language, because Auth templates see the user and not the organization. **(proposed)**
- Phase 3 first confirms that the project's templates support this condition. Templates are edited in the Supabase dashboard by the user or with their approval. **(proposed)**

### Delivery

| Phase | Content |
|-------|---------|
| 1. Foundation | Library, locale resolution, both settings, formatting helpers, shared components, navigation, sign-in, sign-up, reset-password and accept-invitation pages |
| 2. Business pages | Dashboard, products, customers, factories, orders, purchasing, inventory, shelves, shipping, members, permissions, organization settings, billing |
| 3. Remaining text | Database errors, edit history, Query AI, system emails |
| 4. Release | Term review, full check in both languages, language settings shown in production |

- One or more PRs per phase. Until phase 4 the language settings are visible only in development and Preview, and production always resolves to `zh-TW`, including on signed-out pages. **(user)**
- Phase 1 adds packages and needs an install; the user approves this when starting it. Each migration is shown to the user before it is applied. **(user)**
- The project rule "all UI text must be in Chinese" becomes "all UI text comes from the translation files, with `zh-TW` as the source" in phase 1. **(user)**
- Each phase updates the matching current-state documents in the same change.

**Phase 1 notes (2026-12-28).** The customer and factory dialogs share components but are business pages, so they move in phase 2. The role name in an invitation comes from the database in Chinese and is translated together with the roles in phase 2. Changing user settings used to reload the organizations and reset the page; organizations now load only when another user signs in, so input is kept when the language changes.

**Phase 2 notes (2026-12-28).**

- Labels of stored codes (statuses, quality, roles, plans, product categories) come from helper functions read while rendering. Stored values do not change: a product category is saved in Chinese in every language and only its label is translated.
- The invitation API returns only the role's Chinese name, so the four known names are translated in the interface; any other name is shown as it is.
- Small wording and list changes in Chinese: the shelf dialog and the receiving form now say 瑕疵 instead of 瑕疵品, like the other screens. The order list no longer offers the filter 生產中, a status that does not exist, and the purchase list now offers 部分到貨, which does.
- Still in Chinese in an English interface until phase 3: database error messages, the edit history, Query AI and system emails.

**Phase 3 notes, frontend (2026-12-28).**

- **Changed from the plan:** errors are translated without a database change. The database sends the finished Chinese sentence, and the frontend recognises it, takes out the names and numbers, and shows its own sentence in the Interface Locale. This also covers the older errors without a code, so no structured parameters and no new codes are needed. The cost: when the Chinese wording changes, `errors.json` must change with it. A test compares it with every message in the migrations. An unknown message is shown as the server wrote it.
- The edit history is translated when shown, so old entries follow the language too.
- Every request to the Query server carries the Interface Locale. The server ignores it until its own part of phase 3; until then its replies, cards and errors stay in Chinese.
- Sign-up records `signup_locale` in the user metadata. The templates that read it are drafted in [EMAIL_TEMPLATES.md](../EMAIL_TEMPLATES.md) and must be pasted into the Supabase dashboard. Supabase documents both the metadata and the template language.

**Phase 3 notes, Query server (2026-12-28).**

- **Changed from the plan:** the reply-language rule is not in the system prompts. The server decides the language from the words of the message and, only for an English reply, adds a language note to the prompt. Chinese requests keep the prompts they were evaluated with, and nothing needs to be pushed to Langfuse.
- English replies do not wait for phase 4: once the server is deployed, a question asked in English is answered in English in production too. Cards there stay in Chinese, because the Interface Locale is still `zh-TW`.
- Cards and errors are translated by recognising the Chinese the business APIs return, like the frontend's errors. An unknown text stays in Chinese.
- The false-draft check covers Chinese and English; the evals use the same rule. There are no English eval cases yet, and no eval has been run for this change.

**Phase 4 notes (2026-12-28).**

- The switch that hid the language settings in production is removed, so they appear for everyone once this is deployed. Existing organizations keep `zh-TW` as their default, and nothing changes for their members until someone picks a language.
- Term review: one English word per thing across pages, errors, edit history and Query cards. 入庫紀錄 and 進貨單 were "Receipt" in errors and cards and "Receiving record" on the pages; now always "Receiving record", because a receipt is also a proof of payment. The field 倉庫 of a roll lists the shelves of shelf management, so it is "Shelf" and the free-text field beside it is "Position". The Chinese wording is unchanged.
- Checked in a browser with the production build and made-up data: every signed-in page, the create dialogs, record dialogs of six pages and an edit history, in both languages. No Chinese was left on an English screen. Longer English labels made some pages wider than the window; the page column in `Layout` can now shrink, so a wide table scrolls inside its own frame.
- Not checked: signed in with a real account, and Query answering in English with the real model.

### English terms

Proposed for review by the user or a colleague in the trade **(proposed)**:

| Chinese | English | Chinese | English |
|---------|---------|---------|---------|
| 布卷 | Roll | 採購單 | Purchase order |
| 入庫（動作） | Receive goods | 訂單 | Order |
| 入庫紀錄、進貨單 | Receiving record | 安全庫存 | Safety stock |
| 倉庫（布卷所在貨架） | Shelf | 貨架（布卷的位置欄位） | Position |
| 出貨單 | Shipment | 貨架 | Shelf |
| 工廠 | Factory | 瑕疵 | Defective |
| A級 | Grade A | 統一編號 | Tax ID |
| 擁有者 / 管理員 | Owner / Admin | 編輯者 / 訪客 | Editor / Viewer |
| 胚布 | Greige fabric | 輔料 | Trims |
| 待入庫 / 待出貨 | To receive / To ship | 色號、色碼 | Color code |
| 已向工廠下單 | Ordered from factory | 部分入庫 | Partially received |

## Testing Decisions

Good tests check what a user or API caller can observe: the text on screen, the saved value, the returned code. They do not check translation keys, hook internals or how often something renders.

**Seams** — all exist today; no new kind of test is added:

1. **Rendered frontend with the fake Supabase client** (main seam). Covers the order in which locales apply, switching organization, saving and clearing a preference, a failed save, edit permission for the Default Locale, translated errors with values, unknown error codes, and formatting. Prior art: the organization-information card and hook tests and the record-dialog tests.
2. **Database tests.** Cover the new field in the organization API: allowed for owner and admin, forbidden for others, unsupported language refused, dry run writes nothing; and structured error parameters. Prior art: the organization-information database test.
3. **Query server tests.** Cover locale validation and fallback, card text per language, and the false-draft check in Chinese and English. Prior art: the query-handler, actions and summary tests.

- Existing frontend tests find elements by Chinese text (about 130 places). The shared test setup fixes the locale to `zh-TW`, so they stay valid and prove that Chinese wording did not change by accident.
- A test compares the translation files: every language has the same keys and placeholders as `zh-TW`.
- A test fails when a component or helper holds Chinese text, except on the public pages and for stored Chinese values.
- The browser verification script runs in `zh-TW` after every frontend change, as the project requires. It does not cover business pages, so each phase 2 PR also records a manual check in both languages, including long English text in tables, buttons and dialogs.

## Out of Scope

- Public home and pricing pages, their SEO and per-language addresses. They stay in Chinese; decided after this work is released.
- Languages other than `zh-TW` and `en`, and right-to-left layouts.
- Translating what users type, including product and customer names.
- Translating earlier conversations or confirmation cards.
- Time zone, currency, unit conversion or tax rules per organization or user.
- Printed or exported documents: QERP has none today. If they are added, their language needs its own decision, because the reader is the customer.
- Text shown by Stripe and Google on their own pages.
- Editing translations inside QERP.

## Further Notes

- Size (2026-12-28): 162 source files with about 2,100 lines containing Chinese, comments and tests included. Phase 2 is the largest.
- Main risks: mixed languages if released early (settings stay hidden until phase 4); an unverified AI claim in English (the check is extended first); wrong trade terms (review before release).
- New features built during this work should add their text to the translation files from the end of phase 1.
