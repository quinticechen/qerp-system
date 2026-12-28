import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { applyLocale } from "@/i18n";
import { createFakeSupabase } from "@/test/fakeSupabase";
import { CreateProductDialog } from "./CreateProductDialog";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof createFakeSupabase> | null }));

vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return fake.current!.client;
  },
}));
vi.mock("@/hooks/useCurrentOrganization", () => ({ useCurrentOrganization: () => ({ organizationId: "org-1" }) }));

const addProduct = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.type(screen.getByLabelText("Product name *"), name);
  await user.type(screen.getByLabelText("Color 1"), "White");
  await user.click(screen.getByRole("button", { name: "Add product (1 color)" }));
};

describe("CreateProductDialog in English", () => {
  afterEach(() => act(() => applyLocale("zh-TW")));

  it("shows translated categories but always stores the original value", async () => {
    await applyLocale("en");
    fake.current = createFakeSupabase({});
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CreateProductDialog open onOpenChange={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("Category")).toHaveTextContent("Fabric");

    // The form resets after the first product, which must not turn the label into the value
    await addProduct(user, "Cotton");
    await waitFor(() => expect(screen.getByLabelText("Product name *")).toHaveValue(""));
    await addProduct(user, "Linen");

    await waitFor(() => expect(fake.current!.rpcCalls).toHaveLength(2));
    expect(fake.current!.rpcCalls.map(({ args }) => args.p_category)).toEqual(["布料", "布料"]);
  });
});
