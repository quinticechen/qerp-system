/**
 * What the server itself writes, in the Interface Locale. The fixed replies, the tools and the
 * business APIs all write Chinese; the exact sentence is recognised here and replaced. Anything
 * unknown stays as it was written.
 *
 * errors.*.json are copies of the app's src/i18n/resources/<locale>/errors.json (the server is built
 * without the rest of the repository); tests/locale.test.ts fails when they differ.
 */

import zhErrors from "./errors.zh-TW.json" with { type: "json" };
import enErrors from "./errors.en.json" with { type: "json" };
import type { ActionSummary } from "../tools/types.js";
import type { Locale } from "./locale.js";

const FIXED: Record<string, string> = {
  // Replies without the agent, or instead of its reply
  "Query 不能進行這個操作。": "Query cannot do this.",
  "讓 Query 休息一下，請一分鐘後再試。": "Query needs a short break. Please try again in a minute.",
  "這個組織還沒開通，開通後就能使用 Query。可以到「方案與價格」選擇方案，或申請免費試用，我們會盡快與您聯繫。":
    "This organization is not activated yet; Query is available once it is. Choose a plan on the pricing page or request a free trial, and we will contact you soon.",
  "這個月的 Query 使用次數已經用完了，下個月會自動恢復。需要更多次數，可以請擁有者或管理員升級方案。":
    "This month’s Query messages are used up and will be available again next month. If you need more, ask an owner or admin to upgrade the plan.",
  "Query 這次沒辦法完成，請稍後再試，或換個方式描述你要做的事。":
    "Query could not finish this time. Please try again later, or describe what you want to do in another way.",
  "Query 現在還沒有這個功能。": "Query cannot do this yet.",
  "Query 沒辦法在這裡完成這項操作。如果你沒有這項操作的權限，需要請管理員幫你操作；也可以換個方式描述你要做的事。":
    "Query cannot complete this here. If you do not have permission for it, ask an admin to do it for you, or describe what you want to do in another way.",
  "Query 發現你沒有這項操作的權限，需要請管理員幫你開通或操作；你也可以改做其他有權限的操作。":
    "You do not have permission for this. Ask an admin to grant it or to do it for you, or choose something you do have permission for.",
  "很抱歉，你目前沒有任何操作權限。請聯繫系統管理員。": "Sorry, you do not have permission for anything yet. Please contact an admin.",
  "你沒有執行此操作所需的權限。": "You do not have the permission this needs.",
  "已建立草稿，請在下方的確認卡片確認內容。": "The draft is ready. Please check it on the confirmation card below.",
  "你沒有客戶與訂單相關功能的操作權限。": "You do not have permission for customers and orders.",
  "你沒有採購與入庫相關功能的操作權限。": "You do not have permission for purchasing and receiving.",
  "你沒有庫存與出貨相關功能的操作權限。": "You do not have permission for inventory and shipping.",
  "你沒有產品相關功能的操作權限。": "You do not have permission for products.",
  "你沒有工廠與貨架相關功能的操作權限。": "You do not have permission for factories and shelves.",
  "你沒有系統管理相關功能的操作權限。": "You do not have permission for system administration.",
  // Section headings and the failure note when the summary step fails (agent/summary.ts)
  "📋 客戶與訂單": "📋 Customers and orders",
  "🏭 採購與入庫": "🏭 Purchasing and receiving",
  "📦 庫存與出貨": "📦 Inventory and shipping",
  "🧵 產品": "🧵 Products",
  "🗄️ 工廠與貨架": "🗄️ Factories and shelves",
  "⚠️ 這部分處理時發生錯誤，請稍後再試或換個方式描述。": "⚠️ This part could not be completed. Please try again later or describe it in another way.",
  // Errors of the confirmation card, feedback and billing
  "系統暫時無法完成這項操作，請稍後再試": "This could not be completed right now. Please try again later",
  "此操作正在處理中": "This action is being processed",
  "此操作已取消": "This action was cancelled",
  "此草稿已過期，請重新提出要求": "This draft has expired. Please ask again",
  "此操作已執行失敗": "This action has failed",
  "此操作無法確認": "This action cannot be confirmed",
  "此操作已完成，無法取消": "This action is completed and cannot be cancelled",
  "你目前沒有執行此操作的權限": "You no longer have permission for this action",
  "找不到此操作": "Action not found",
  "只有擁有者或管理員可以管理方案": "Only an owner or admin can manage the plan",
  "這個組織已有付費訂閱，請到「方案與帳單」變更": "This organization already has a paid subscription. Change it under plan and billing",
  "這個組織還沒有付款紀錄": "This organization has no payments yet",
  "測試環境只有測試帳號可以付款": "Only test accounts can pay in the test environment",
};

/** "產品「{{name}}」已停用" → the sentence as a pattern, and its translation. */
interface Template {
  pattern: RegExp;
  text: string;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const literalLength = (template: string): number => template.replace(/\{\{\w+\}\}/g, "").length;

function templates(pairs: [zh: string, en: string][]): Template[] {
  return pairs
    // The most specific sentence first, so a name cannot make a shorter one match.
    .sort(([a], [b]) => literalLength(b) - literalLength(a))
    .map(([zh, text]) => ({
      pattern: new RegExp(`^${zh.split(/\{\{(\w+)\}\}/).map((part, i) => (i % 2 ? `(?<${part}>.+)` : escapeRegExp(part))).join("")}$`, "s"),
      text,
    }));
}

const colorCode = (value: string): string => value.replace(/（色號 ([^）]+)）/g, " (color code $1)");

function applyTemplates(list: Template[], text: string): string | null {
  for (const template of list) {
    const match = template.pattern.exec(text);
    if (match) return template.text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => colorCode(match.groups?.[name] ?? ""));
  }
  return null;
}

const ERRORS = templates(Object.entries(zhErrors.server).map(([key, zh]) => [zh, (enErrors.server as Record<string, string>)[key] ?? zh]));

/** A fixed text. Only whole sentences match, so a reply the model wrote is never touched. */
export function localizeFixed(text: string, locale: Locale): string {
  return locale === "zh-TW" ? text : FIXED[text] ?? text;
}

/** An error message of the server or of a business API. */
export function localizeError(message: string, locale: Locale): string {
  if (locale === "zh-TW") return message;
  return FIXED[message] ?? applyTemplates(ERRORS, message) ?? message;
}

// ── Confirmation cards: the APIs' `summary` (docs/API.md §2.2) ──────────────────

const RECORDS = { 客戶: "customer", 工廠: "factory", 產品: "product", 貨架: "shelf", 顏色: "color" };

const TITLES = templates([
  ["建立客戶", "Create customer"], ["建立工廠", "Create factory"], ["建立產品", "Create product"], ["建立貨架", "Create shelf"],
  ["建立訂單", "Create order"], ["建立採購單", "Create purchase order"], ["建立出貨單", "Create shipment"], ["入庫", "Receive goods"],
  ["新增顏色到「{{name}}」", "Add a color to “{{name}}”"],
  ["修改訂單 {{number}}", "Edit order {{number}}"], ["修改採購單 {{number}}", "Edit purchase order {{number}}"],
  ["修改出貨單 {{number}}", "Edit shipment {{number}}"], ["修改進貨單 {{number}}", "Edit receiving record {{number}}"], ["修改布卷 {{number}}", "Edit roll {{number}}"],
  ["取消訂單 {{number}}", "Cancel order {{number}}"], ["取消採購單 {{number}}", "Cancel purchase order {{number}}"], ["取消出貨單 {{number}}", "Cancel shipment {{number}}"],
  ...Object.entries(RECORDS).flatMap(([zh, en]): [string, string][] => [
    [`修改${zh}「{{name}}」`, `Edit ${en} “{{name}}”`],
    [`啟用${zh}「{{name}}」`, `Activate ${en} “{{name}}”`],
    [`停用${zh}「{{name}}」`, `Deactivate ${en} “{{name}}”`],
  ]),
]);

const STATUSES: Record<string, string> = {
  待確認: "To confirm", 已確認: "Confirmed", 已向工廠下單: "Ordered from factory", 已完成: "Completed", 已取消: "Cancelled",
  未付款: "Unpaid", 部分付款: "Partially paid", 已付清: "Paid",
  未出貨: "Not started", 部分出貨: "Partially shipped", 已出貨: "Shipped",
  已下單: "Ordered", 部分到貨: "Partially arrived", 部分入庫: "Partially received",
  啟用: "Active", 停用: "Inactive",
};
const CATEGORIES: Record<string, string> = { 布料: "Fabric", 胚布: "Greige fabric", 紗線: "Yarn", 輔料: "Trims" };

type ValueText = (value: string) => string;
const asTyped: ValueText = (value) => value;
const lookup = (labels: Record<string, string>): ValueText => (value) => labels[value] ?? value;

const N = "([\\d.]+)";
const rollCount = (count: string): string => `${count} ${count === "1" ? "roll" : "rolls"}`;
/** Rewrites a value of a known shape; any other value stays as it is. */
const shape = (pattern: string, write: (...parts: string[]) => string): ValueText => {
  const re = new RegExp(`^${pattern}$`, "s");
  return (value) => {
    const match = re.exec(value);
    return match ? colorCode(write(...match.slice(1))) : value;
  };
};

const orderLine = shape(`(.+) × ${N} 公斤，單價 ${N}`, (product, kg, price) => `${product} × ${kg} kg, unit price ${price}`);
const productRolls = shape(`(.+) × (\\d+) 卷，共 ${N} 公斤`, (product, rolls, kg) => `${product} × ${rollCount(rolls)}, ${kg} kg`);
const rollTotal = shape(`(\\d+) 卷，${N} 公斤`, (rolls, kg) => `${rollCount(rolls)}, ${kg} kg`);
const weight = shape(`${N} 公斤`, (kg) => `${kg} kg`);
const colorLine = shape(`(.+?)(?:，安全庫存 ${N} 公斤)?`, (color, kg) => (kg ? `${color}, safety stock ${kg} kg` : color));
/** A shipped roll, or a received one with its grade and shelf. */
const roll = shape(`(.+) ${N} 公斤(?:（(?:([A-D]) ?級|(瑕疵)品?)(?:，倉庫 (.+))?）)?`, (name, kg, grade, defective, shelf) => {
  const details = [grade ? `Grade ${grade}` : defective ? "Defective" : "", shelf ? `shelf ${shelf}` : ""].filter(Boolean).join(", ");
  return `${name} ${kg} kg${details ? ` (${details})` : ""}`;
});

/** Label → its translation and how its value is written. A trailing number (品項 2) is kept. */
const FIELDS: Record<string, [label: string, value: ValueText]> = {
  名稱: ["Name", asTyped], 聯絡人: ["Contact person", asTyped], 手機: ["Mobile", asTyped], 市話: ["Landline", asTyped],
  傳真: ["Fax", asTyped], 電子郵件: ["Email", asTyped], 地址: ["Address", asTyped], 備註: ["Note", asTyped],
  客戶: ["Customer", asTyped], 工廠: ["Factory", asTyped], 指定工廠: ["Factories", asTyped], 訂單: ["Order", asTyped],
  採購單: ["Purchase order", asTyped], 進貨單: ["Receiving record", asTyped], 關聯訂單: ["Related orders", asTyped], 取消原因: ["Reason", asTyped],
  產品名稱: ["Product name", asTyped], 類別: ["Category", lookup(CATEGORIES)], 單位: ["Unit", asTyped], 色號: ["Color code", asTyped], 色值: ["Color value", asTyped],
  顏色: ["Color", colorLine], 安全庫存: ["Safety stock", weight], 貨架名稱: ["Shelf name", asTyped], 位置: ["Location", asTyped],
  狀態: ["Status", lookup(STATUSES)], 訂單狀態: ["Order status", lookup(STATUSES)], 付款狀態: ["Payment status", lookup(STATUSES)], 出貨狀態: ["Shipping status", lookup(STATUSES)],
  下單日期: ["Order date", asTyped], 預計到貨日期: ["Expected arrival", asTyped], 到貨日期: ["Arrival date", asTyped], 出貨日期: ["Shipping date", asTyped],
  訂單總額: ["Order total", asTyped], 採購總額: ["Purchase total", asTyped],
  品項: ["Item", orderLine], 新增品項: ["Added item", orderLine], 修改品項: ["Changed item", orderLine], 移除品項: ["Removed item", orderLine],
  新增布卷: ["Added roll", roll], 修改布卷: ["Changed roll", roll], 移除布卷: ["Removed roll", roll],
  產品: ["Product", productRolls], 合計: ["Total", rollTotal], 歸還庫存: ["Returned to stock", rollTotal], 仍有庫存: ["Still in stock", rollTotal],
  超過採購量: ["Over the ordered quantity", shape(`(.+) 已入庫 ${N} 公斤，採購 ${N} 公斤`, (product, done, ordered) => `${product}: ${done} kg received, ${ordered} kg ordered`)],
  超過訂單量: ["Over the ordered quantity", shape(`(.+) 已出貨 ${N} 公斤，訂購 ${N} 公斤`, (product, done, ordered) => `${product}: ${done} kg shipped, ${ordered} kg ordered`)],
};

function localizeField(field: { label: string; value: string }): { label: string; value: string } {
  const [, name, number] = /^(.+?)( \d+)?$/.exec(field.label) ?? [];
  const known = FIELDS[name ?? ""];
  if (!known) return field;
  const [label, write] = known;
  const value = field.value.split(" → ").map((side) => (side === "（空白）" ? "(empty)" : write(side))).join(" → ");
  return { label: `${label}${number ?? ""}`, value };
}

/** A card's title; a card made in another language keeps the language it was made in. */
export function localizeTitle(title: string, locale: Locale): string {
  return locale === "zh-TW" ? title : applyTemplates(TITLES, title) ?? title;
}

/** A confirmation card in the Interface Locale; names, notes and other typed text stay as typed. */
export function localizeSummary(summary: ActionSummary, locale: Locale): ActionSummary {
  if (locale === "zh-TW") return summary;
  return { title: localizeTitle(summary.title, locale), fields: summary.fields.map(localizeField) };
}

/** The lines posted to the conversation after the user decided on a card. */
export const OUTCOME_LINES: Record<Locale, {
  done(title: string, number: unknown): string;
  failed(title: string, error: string): string;
  cancelled(title: string): string;
}> = {
  "zh-TW": {
    done: (title, number) => `✅ ${title}已完成${number ? `：編號 ${number}` : ""}`,
    failed: (title, error) => `⚠️ ${title}失敗：${error}`,
    cancelled: (title) => `已取消：${title}`,
  },
  en: {
    done: (title, number) => `✅ Completed: ${title}${number ? ` (no. ${number})` : ""}`,
    failed: (title, error) => `⚠️ Failed: ${title}. ${error}`,
    cancelled: (title) => `Cancelled: ${title}`,
  },
};
