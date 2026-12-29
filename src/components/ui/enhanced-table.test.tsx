import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EnhancedTable, type TableColumn } from "./enhanced-table";

const COLUMNS: TableColumn[] = [
  { key: "order_number", title: "Order no." },
  { key: "customers.name", title: "Customer", sortable: true, render: (_value, row) => row.customers?.name },
  { key: "status", title: "Status", filterOptions: [{ value: "in_production", label: "生產中" }] },
];
const ORDERS = [
  { id: "id-abc", order_number: "B1", status: "in_production", customers: { name: "Peak Trail Outdoor" } },
  { id: "id-def", order_number: "B2", status: "pending", customers: { name: "Northgate Apparel" } },
  { id: "id-ghi", order_number: "B3", status: "pending", customers: null },
];

const shownOrders = () => screen.queryAllByText(/^B\d$/).map((cell) => cell.textContent);
const search = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });

describe("EnhancedTable", () => {
  it("finds rows by a joined record, by number and by the status label", () => {
    render(<EnhancedTable columns={COLUMNS} data={ORDERS} />);

    search(" northgate ");
    expect(shownOrders()).toEqual(["B2"]);
    search("b3");
    expect(shownOrders()).toEqual(["B3"]);
    search("生產中");
    expect(shownOrders()).toEqual(["B1"]);
  });

  it("does not match ids or other data the table doesn't show", () => {
    render(<EnhancedTable columns={COLUMNS} data={ORDERS} />);

    search("id-abc");
    expect(shownOrders()).toEqual([]);
    search("object");
    expect(shownOrders()).toEqual([]);
  });

  it("sorts by a joined record", () => {
    render(<EnhancedTable columns={COLUMNS} data={ORDERS.slice(0, 2)} />);

    fireEvent.click(screen.getAllByRole("button")[0]);
    expect(shownOrders()).toEqual(["B2", "B1"]);
  });
});
