# System Email Templates

> Status: **drafts, not yet in the dashboard**, and no email has been sent with them. Compare each with the current template before replacing it.

Supabase Auth sends QERP's emails. The templates are kept in the Supabase dashboard (Authentication → Emails); this file is the reviewed copy. They are Go HTML templates, and `.Data` is the recipient's user metadata ([Supabase documentation](https://supabase.com/docs/guides/auth/auth-email-templates)).

Each template picks its language from that metadata: `preferred_locale` (personal setting), otherwise `signup_locale`, otherwise Traditional Chinese. `signup_locale` is saved at sign-up: the page's language for self sign-up, the inviting organization's default language for an invitation. Accounts created before this, or with Google, have none and get Chinese until they choose a language.

Test after pasting: sign up, invite a new address, invite an existing account and reset a password, once per language.

## Confirm sign up

Sent for: Self sign-up, and an invitation to someone without an account (they have `organization_id` in their metadata).

Subject:

```
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}{{ if $en }}QERP: confirm your email address{{ else }}QERP：請確認您的電子郵件{{ end }}
```

Body:

```html
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}
{{ if $en }}
{{ if .Data.organization_id }}
<h2>You are invited to an organization on QERP</h2>
<p>Confirm your email address to view and accept the invitation.</p>
{{ else }}
<h2>Welcome to QERP</h2>
<p>Confirm your email address to finish signing up.</p>
{{ end }}
<p><a href="{{ .ConfirmationURL }}">Confirm email address</a></p>
{{ else }}
{{ if .Data.organization_id }}
<h2>您受邀加入 QERP 的組織</h2>
<p>請先確認電子郵件，再查看並接受邀請。</p>
{{ else }}
<h2>歡迎使用 QERP</h2>
<p>請確認您的電子郵件，完成註冊。</p>
{{ end }}
<p><a href="{{ .ConfirmationURL }}">確認電子郵件</a></p>
{{ end }}
```

## Magic link

Sent for: An invitation to someone who already has an account. QERP sends magic links for nothing else.

Subject:

```
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}{{ if $en }}QERP: you are invited to an organization{{ else }}QERP：您受邀加入組織{{ end }}
```

Body:

```html
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}
{{ if $en }}
<h2>You are invited to an organization on QERP</h2>
<p>Sign in with this link to view and accept the invitation.</p>
<p><a href="{{ .ConfirmationURL }}">View the invitation</a></p>
{{ else }}
<h2>您受邀加入 QERP 的組織</h2>
<p>請用以下連結登入，查看並接受邀請。</p>
<p><a href="{{ .ConfirmationURL }}">查看邀請</a></p>
{{ end }}
```

## Reset password

Sent for: Forgot password.

Subject:

```
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}{{ if $en }}QERP: reset your password{{ else }}QERP：重設密碼{{ end }}
```

Body:

```html
{{ $en := false }}{{ if .Data.preferred_locale }}{{ $en = eq .Data.preferred_locale "en" }}{{ else if .Data.signup_locale }}{{ $en = eq .Data.signup_locale "en" }}{{ end }}
{{ if $en }}
<h2>Reset your password</h2>
<p>Use this link to choose a new password. If you did not ask for this, ignore this email.</p>
<p><a href="{{ .ConfirmationURL }}">Reset password</a></p>
{{ else }}
<h2>重設密碼</h2>
<p>請用以下連結設定新密碼。如果您沒有提出這項要求，請忽略這封信。</p>
<p><a href="{{ .ConfirmationURL }}">重設密碼</a></p>
{{ end }}
```
