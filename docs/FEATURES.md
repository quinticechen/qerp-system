# Features

> Current-state document (2026-10-09). Each feature is available by role, see [PERMISSIONS.md](./PERMISSIONS.md); all data writes go through the business APIs in [API.md](./API.md).

## 0. Public Home page (`/`, English `/en`)

Signed-out visitors see the QERP Home page: the key result (time to process one order), the problem it solves, the order-to-shipping flow, a sample Query conversation, features, the four roles and an FAQ. The address decides the language, and a switch in the header opens the same page in the other one. Animations are short and are off when the device asks for reduced motion. The logo on the public, checkout and sign-in pages is the browser tab icon (`public/favicon.ico`, shown by `BrandIcon`). Signed-in members still go straight to `/dashboard` (or `/create-organization`).

- 「免費試用」 (free trial, in the header, the hero and the closing section) goes to the pricing page (below). Its free plan opens a form: name, phone and company name are required; email, company size and note are optional. After 「建立」 (create), the form is replaced by 「我們會盡快致電給您，並為您開通 QERP 帳號。感謝您的耐心等候！」 (we'll call you and open your account as soon as possible; thanks for waiting). The request is saved to `trial_requests` for the team to follow up; it doesn't create an account. Repeat requests from the same phone within 10 minutes show 「申請太頻繁，請稍後再試」 (too many requests, try again later).
- 「登入」 (sign in) opens `/login`, where self sign-up still works.
- Search and sharing: title 「QERP｜紡織業 ERP 與 AI 助理」, description, canonical URL on `https://qerp.qwizai.com`, Open Graph and Twitter cards with `public/og-image.png`, and JSON-LD (`SoftwareApplication`, `Organization`, `WebSite`, `FAQPage`). `sitemap.xml` lists the public pages and `/login`; `robots.txt` keeps crawlers out of the signed-in pages ([requirements/HOME_PAGE.md](./requirements/HOME_PAGE.md)).

- Policies: privacy, terms, refund and cookies (`/privacy`, `/terms`, `/refund`, `/cookies`, English under `/en`), linked from the footer, sign-in and checkout. The footer shows the company's name, address and email. First-time visitors see a cookie notice. The trial form and sign-up need consent to the policies ([requirements/LEGAL_COMPLIANCE.md](./requirements/LEGAL_COMPLIANCE.md)).

## 0.1 Pricing and subscriptions (`/pricing`, English `/en/pricing`)

Three plans with a 月繳／年繳／兩年繳 (monthly / yearly / two-year) switch that shows each period's saving (年繳 省 17%, 兩年繳 省 25%; each card also shows the TWD saved against monthly; monthly is selected first): Free (3 members, Query 100 messages a month), Standard (10, 1,000; NT$1,490 / 14,900 / 26,800) and Pro (30, 5,000; NT$3,990 / 39,900 / 71,800). Every plan has the whole ERP.

- Free: 「申請免費試用」 opens the free-trial form; the team calls and activates the organization.
- Paid: 「選擇…方案」 → sign in or sign up → create an organization if needed → `/checkout` (organization, plan, price; owner or admin only) → Stripe payment → `/billing/success`, activated within seconds.
- An organization created without paying is **not activated**: ERP pages (except Organization Settings) show 「尚未開通」 with links to pricing and the free-trial form; only the owner can be a member; Query replies that it isn't activated.
- Members per organization and Query messages per month are limited by plan; past the limit, inviting fails with 「已達目前方案的成員上限」 and Query replies that this month's messages are used up.
- Organization Settings → 「方案與帳單」 (plan and billing): plan, status, period, renewal date, members and Query usage; 「管理方案與付款」 opens Stripe's billing portal (change plan or card, invoices, cancel at period end), 「取消訂閱」 goes there too, 「升級方案」 on the free plan. An organization whose subscription still renews can't be deleted. A cancelled or ended subscription drops to the free plan with all data kept.

Details: [requirements/PRICING_AND_BILLING.md](./requirements/PRICING_AND_BILLING.md).

## 1. Accounts and organizations

| Feature | Page | Description |
|---------|------|-------------|
| Sign in, sign up, forgot password | `/login`, `/reset-password` | Email/password or Google sign-in |
| Delete account and personal data | Personal settings | A request by email to the company; handled by the team |
| Navigation | Left sidebar | Organization switcher on top, pages by permission, account menu at the bottom. Collapses to icons (button or Ctrl/⌘ + B) and remembers the choice; on mobile it is a drawer opened by the menu button |
| Personal settings | Account menu at the bottom of the sidebar | Email, name, change password; interface language |
| Create organization, switch organization | `/create-organization`, menu at the top of the sidebar | The creator becomes the owner; one account can belong to several organizations |
| Accept invitation | `/accept-invitation`, invitation card on the dashboard | |
| User management | `/user` | Invite members, change roles, deactivate (in the member's edit mode), resend invitations, view the activity log |
| Permission guide | `/permission`, `/organization-roles` | The four fixed roles and what each can use |
| Organization settings | `/system` | 組織資訊 (organization information): name, address, phone, fax, 統一編號 (business ID), bank account, logo (PNG/JPG up to 2 MB, replaces the default icon next to the organization name in the sidebar); owner and admin edit, others view. Plan and billing. Transfer ownership, delete organization (owner). The other settings cards are not implemented yet and are hidden in production (CLAUDE.md "Unfinished Features") |

## 2. Master data

| Feature | Page | Description |
|---------|------|-------------|
| Products | `/product` | Two levels: product (name, category, unit) and color (color, color code, color value, safety stock). Expand a row to see each color's stock and low-stock warning; products and colors are edited and deactivated separately, each with its own edit history |
| Customers | `/customer` | Contact details; once deactivated, they don't appear in new orders |
| Factories | `/factory` | Same as customers; once deactivated, they can't be assigned to new orders or purchase orders |
| Shelves | `/shelf` | Name, location, the rolls currently stored; once deactivated, no new rolls can be placed |

## 3. From order to shipping

| Feature | Page | Description |
|---------|------|-------------|
| Orders | `/order` | Customer, line items (product color, kilograms, unit price, rolls, specification), assigned factories, note; status, payment status; shipping progress is computed automatically. Shipped or purchased lines are locked; an order can be cancelled (when it has no shippings and no active purchase orders) |
| Purchasing | `/purchase` | Place purchase orders with factories and link them to orders (the orders automatically become 「已向工廠下單」, ordered from factory); a list awaiting receipt. Receiving progress is computed automatically; the list shows the latest receiving date, and the details show each product's received quantity and receiving dates; cancellable until goods are received |
| Receiving | `/inventory` | Receive against a purchase order, recording each roll's weight, grade, shelf and position; receipt numbers and roll numbers are generated automatically. Over-receiving shows a warning |
| Inventory | `/inventory` | Stock per product, grade breakdown, awaiting receipt, awaiting shipment; roll details for each product; edit a roll's weight, grade and position |
| Shipping | `/shipping` | Ship rolls against an order, deducting stock and updating the order's shipping progress; can be edited or cancelled (stock is returned) |

Common to all:

- Clicking a record in a list opens it in view mode; editing requires pressing "Edit", and the bottom left of edit mode holds Void or Deactivate / Activate ([requirements/UI_CONSISTENCY.md](./requirements/UI_CONSISTENCY.md)). Order, purchase order, receiving and shipping lists all have a note column.
- Number fields accept digits only and are empty by default.
- Document numbers are "letter + date + sequence number": orders B, purchase orders P, receipts I, shippings O ([API.md](./API.md) §2.5).
- Every document and master record has an "Edit history" showing who changed what and when.
- Actions blocked by a rule show the reason in the interface language (for example 「已有入庫紀錄，不能取消」, "already received, can't cancel").

## 4. Dashboard (`/dashboard`)

Stat cards (orders, products in stock, customers, awaiting shipment), recent orders, and quick actions shown by permission. The "vs last month" change on the stat cards is not implemented yet and is hidden in production.

## 5. AI query assistant

The Query button at the bottom right: ask about and operate on customers, factories, products, shelves, orders, purchasing, receiving, inventory and shipping in Chinese or English; it answers in the language of the question. For any create, edit, deactivate or cancel, the AI first shows a confirmation card, and nothing is written until the user presses "Confirm"; after the write, the ERP switches to that record's page and opens it (for example, after creating an order it opens that order on `/order`). For the architecture and planning, see [AGENT.md](./AGENT.md).

Each AI reply has thumbs-up and thumbs-down icon buttons beneath it; pressing again undoes it. The feedback is used to improve Query ([AGENT.md](./AGENT.md)).

The buttons on the right of the Query title bar, left to right: History (conversation list; pin, delete), Display mode (desktop), New conversation, Delete conversation, Close. Deleting a conversation asks the user to confirm and cannot be undone.

On desktop, clicking "Display mode" (its icon shows the current mode) offers these three, and the last choice is remembered:

| Mode | Layout |
|------|--------|
| Floating window (default) | A 380×580 panel at the bottom right |
| Sidebar | Full height on the right, with the ERP shrinking to the left; drag the left edge to resize (320px to half the screen) |
| Full screen | Fills the whole screen; after confirming a write, switches to the sidebar so the opened record is visible |

On mobile it is a full-screen chat page; use the back button or swipe from the left edge to return to the ERP.

Each page can open a record from the URL: `?open=<record id>` (receiving records also add `tab=records`); the parameters are removed from the URL once it opens.
