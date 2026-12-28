/**
 * The languages Query answers in (docs/requirements/MULTI_LANGUAGE.md, "Query AI").
 *
 * - Interface Locale: sent by the app; decides the language of what the server writes itself.
 * - Reply language: that of the user's message, or the Interface Locale when the message does not tell.
 */

export type Locale = "zh-TW" | "en";
export const DEFAULT_LOCALE: Locale = "zh-TW";

/** The app's locale; missing or unknown (an older client) means Traditional Chinese. */
export const toLocale = (value: unknown): Locale => (value === "en" ? "en" : DEFAULT_LOCALE);

// Words of a request rather than of a name, so "Create an order for 億豐紡織" is English and
// 「查 Chen Textile Co」 is Chinese, whatever language the name in it is.
const ENGLISH_WORDS = /\b(a|an|the|this|that|these|my|our|i|we|you|me|is|are|was|were|do|does|did|can|could|would|should|have|has|need|want|please|help|show|list|find|get|give|tell|check|create|add|make|new|edit|update|change|remove|cancel|activate|deactivate|receive|ship|shipped|order|orders|ordered|purchase|purchases|stock|inventory|shipment|shipments|customer|customers|factory|factories|product|products|roll|rolls|shelf|shelves|price|quantity|color|status|what|which|who|when|where|why|how|many|much|any|all|latest|recent|last|today|yesterday|and|or|not|no|yes|ok|hello|hi|hey|thanks|of|for|to|from|in|on|with|by|at|per|each)\b/gi;
const CHINESE_WORDS = /[我你您的了嗎呢吧請幫查找看要想有把給是不好用對這那哪誰還多少幾個張筆卷]|什麼|怎麼|新增|建立|修改|更新|取消|停用|啟用|刪除|列出|訂單|採購|入庫|出貨|庫存|客戶|工廠|產品|貨架|布卷|單價|數量|顏色|最近|最新|今天|昨天|公斤|謝謝/g;

const count = (text: string, words: RegExp): number => text.match(words)?.length ?? 0;

/** The language to answer a message in. A name, a number or a code alone does not tell. */
export function replyLocale(message: string, interfaceLocale: Locale): Locale {
  const english = count(message, ENGLISH_WORDS);
  const chinese = count(message, CHINESE_WORDS);
  if (english === chinese) return interfaceLocale;
  return english > chinese ? "en" : "zh-TW";
}

/**
 * Added to the prompt of whichever agent writes the user's reply. The prompts themselves ask for
 * Traditional Chinese, so a Chinese reply adds nothing and those prompts stay byte-identical.
 */
export function languageNote(locale: Locale | undefined): string {
  if (locale !== "en") return "";
  return `

回覆語言（優先於上方的語言規則）：
- 這次用英文回覆整則訊息；工具回傳的中文說明、狀態、單位與錯誤也翻譯成英文，意思與數字不變
- 客戶、工廠、產品、顏色、貨架的名稱與單據編號照原文，不要翻譯
- 確認卡片稱為 confirmation card，草稿稱為 draft；沒有建立草稿時不可提到它們`;
}
