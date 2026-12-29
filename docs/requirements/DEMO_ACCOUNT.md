# Demo Account

> Requirement document (user request, 2026-12-29). Status: done, live since 2026-12-29. One shared sign-in that companies the user applies to can use to try QERP.

## 1. Decisions

| Question | Decision |
|----------|----------|
| Account | `demo@qerp.qwizai.com`, one password shared by every company. The password is not in this repository |
| Organization | "Harbour & Loom Textiles (Demo)", interface in English, fictional English sample data |
| Role | Editor: can view, create, edit and cancel business data; can't invite people, change settings or pay |
| Owner | `demo-owner@qerp.qwizai.com`, which nobody signs in to. An editor sees members' names, emails and phones, so the owner must not be a real person |
| Plan | Free, activated by hand: 100 Query messages a month for all visitors together |

## 2. What the database refuses

Migration `20261229120000_demo_account.sql`; the account is listed in `private.demo_accounts`.

| Risk | Protection |
|------|------------|
| A visitor changes the password or email and locks everyone out | `protect_demo_sign_in` on `auth.users`; `refuse_demo_mfa` on `auth.mfa_factors` |
| A visitor edits the profile or saves another interface language | `protect_demo_profile`; the metadata keeps its old value |
| The account creates or joins another organization (and becomes an owner there) | `keep_demo_account_in_its_organization` on `user_organizations` |
| Reading other organizations | The normal RLS policies |
| Query costs | 6 questions a minute, and the monthly allowance, which now also counts `query_traces` |

Signing out in the app ends only that browser's session, so visitors don't sign each other out.

## 3. Known limits

- Visitors share everything: each sees the data and Query chats the previous one left. Reset before sending the demo to a company.
- The allowance is checked before each answer, so requests sent at the same moment can go slightly over it. A spending limit on the OpenRouter key is the final stop.
- A visitor who calls the Auth server directly can still sign the other visitors out; they can sign in again.

## 4. Operations (SQL Editor)

- Create (once): `supabase/scripts/create_demo_account.sql` with the password filled in.
- Reset the data, with dates moved to today: `select private.reset_demo_organization();`
- Change the password: `update auth.users set encrypted_password = extensions.crypt('<new password>', extensions.gen_salt('bf', 10)) where email = 'demo@qerp.qwizai.com';`
- Close the demo: `update auth.users set banned_until = 'infinity' where email = 'demo@qerp.qwizai.com';` (open sessions end within an hour).
- Tests: `supabase/tests/demo_account.test.sql`. After creating the account, also sign in and check that changing the password is refused.
