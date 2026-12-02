import type { ToolCall } from "./kit";

export type UsageTotals = {
  scrapes: number;
  credits: number;
  wiroCalls: number;
  tokens: number;
  falJobs: number;
};

export function usageTotals(calls: ToolCall[] = []): UsageTotals {
  const t: UsageTotals = { scrapes: 0, credits: 0, wiroCalls: 0, tokens: 0, falJobs: 0 };
  for (const c of calls) {
    if (c.tool === "Scrape.do") {
      t.scrapes++;
      t.credits += Number(c.meta?.match(/(\d+) kredi/)?.[1] ?? 0);
    } else if (c.tool === "Wiro") {
      t.wiroCalls++;
      t.tokens += Number(c.meta?.match(/([\d.]+) token/)?.[1]?.replace(/\./g, "") ?? 0);
    } else if (c.tool === "fal" && c.what === "İş kuyruğa gönderildi") {
      t.falJobs++;
    }
  }
  return t;
}

export function usageLine(t: UsageTotals): string {
  return `Scrape.do ${t.scrapes} istek (${t.credits} kredi), Wiro ${t.wiroCalls} çağrı (${t.tokens.toLocaleString("tr-TR")} token), fal ${t.falJobs} iş.`;
}
