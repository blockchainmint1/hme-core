// Telegram outage alerts for the 15-minute monitor poll.
// Stateless: decides from each target's most recent checks, so a target
// alerts once when it goes down and once when it comes back.

export const FAILS_TO_ALERT = 2; // consecutive failed checks before "down"

export type AlertDecision = "down" | "recovered" | null;

/** okHistory is newest-first. */
export function decideAlert(okHistory: boolean[]): AlertDecision {
  const n = FAILS_TO_ALERT;
  if (okHistory.length < n + 1) return null;
  const latest = okHistory.slice(0, n);
  // Just crossed into "down": last n failed, the one before was fine.
  if (latest.every((ok) => !ok) && okHistory[n]) return "down";
  // Just recovered: latest ok, and the previous n were all failures.
  if (okHistory[0] && okHistory.slice(1, n + 1).every((ok) => !ok)) return "recovered";
  return null;
}

const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

export async function sendTelegram(text: string): Promise<void> {
  const lovableKey = process.env['LOVABLE_API_KEY'];
  const telegramKey = process.env['TELEGRAM_API_KEY'];
  const chatId = process.env['TELEGRAM_ALERT_CHAT_ID'];
  if (!lovableKey || !telegramKey || !chatId) {
    console.warn("Monitor alert skipped: Telegram alert settings missing");
    return;
  }
  const res = await fetch(`${GATEWAY_URL}/sendMessage`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": telegramKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) {
    console.error(`Telegram alert failed [${res.status}]: ${await res.text()}`);
  }
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatAlert(
  decision: Exclude<AlertDecision, null>,
  t: { name: string; asset: string | null; url: string },
  error: string | null,
): string {
  const where = t.url.startsWith("env:") ? "" : `\n${esc(t.url)}`;
  if (decision === "down") {
    return `🔴 <b>DOWN</b> — ${esc(t.name)} (${esc(t.asset ?? "TXC")})${where}\nFailed ${FAILS_TO_ALERT} checks in a row${error ? `: ${esc(error)}` : ""}\nhttps://core.honest.money/monitor`;
  }
  return `🟢 <b>BACK UP</b> — ${esc(t.name)} (${esc(t.asset ?? "TXC")})${where}`;
}
