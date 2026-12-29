import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { UserList } from "./UserList";

const MEMBERSHIPS = [
  { user_id: "owner", is_active: true, joined_at: "2026-10-01T00:00:00Z", accepted_at: "2026-10-01T00:00:00Z", role: "admin" },
  { user_id: "invitee", is_active: false, joined_at: "2026-12-28T00:00:00Z", accepted_at: null, role: "viewer" },
];
// The invitee's profile is hidden by RLS until they accept
const PROFILES = [
  { id: "owner", email: "owner@example.test", full_name: "Olive Owner", phone: "0911", is_active: true, created_at: "2026-10-01T00:00:00Z" },
];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({
      select: () => ({
        eq: async () => ({ data: table === "user_organizations" ? MEMBERSHIPS : [], error: null }),
        in: async () => ({ data: PROFILES, error: null }),
      }),
    }),
    rpc: async () => ({
      data: [
        { user_id: "owner", is_pending: false, invited_at: null, email_confirmed: true, email: "owner@example.test" },
        { user_id: "invitee", is_pending: true, invited_at: new Date().toISOString(), email_confirmed: true, email: "invitee@example.test" },
      ],
      error: null,
    }),
  },
}));
vi.mock("@/hooks/useCurrentOrganization", () => ({
  useCurrentOrganization: () => ({ organizationId: "org", organization: { owner_id: "owner" }, hasOrganization: true }),
}));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "owner" } }) }));
vi.mock("@/hooks/useOrganizationPermissions", () => ({ useOrganizationPermissions: () => ({ hasPermission: () => true }) }));
vi.mock("@/components/common/RecordAuditHistoryButton", () => ({ RecordAuditHistoryButton: () => null }));

describe("UserList", () => {
  it("lists an invitee by email and locks their name and phone", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <UserList />
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByText("invitee@example.test"));
    fireEvent.click(await screen.findByRole("button", { name: "編輯" }));

    expect(await screen.findByLabelText("姓名")).toBeDisabled();
    expect(screen.getByLabelText("電話")).toBeDisabled();
    expect(screen.getAllByText("只能編輯啟用中成員的資料")).toHaveLength(2);
  });
});
