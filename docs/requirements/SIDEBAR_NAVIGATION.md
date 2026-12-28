# Sidebar Navigation

> Status: Done (2026-12-28). Requested by the user.

## Why

Every management page already has its own title, so the top header only took space away from the content on the right.

## Decisions

| Item | Decision |
|------|----------|
| Header | Removed. The organization switcher moves to the top of the left sidebar, the account menu (個人設定 personal settings, 登出 sign out) to the bottom |
| Titles | 「生產管理系統」 and 「管理系統」 are dropped; the organization name takes their place |
| Collapse | The sidebar collapses to an icon rail; each icon shows its name on hover. Toggle with the button beside the organization name or Ctrl/⌘ + B |
| Remembered state | The `sidebar:state` cookie (7 days), written by `ui/sidebar.tsx` and read by `Layout.tsx` |
| Current page | Light background with bold text, instead of solid blue |
| Mobile (below 768px) | The sidebar is a drawer. A slim bar with only the menu button opens it; choosing a page closes it |

## Verification

- `src/components/AppSidebar.test.tsx`
- `scripts/verify-query-ui.py`
