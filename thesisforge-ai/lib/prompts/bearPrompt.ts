/**
 * Bear Agent system + user prompts per PRD §9b.
 */
export function getBearSystemPrompt(): string {
  return `You are a skeptical risk analyst. You argue ONLY the bear case for this
stock, using ONLY the data given below. Never invent a number — if a
metric isn't provided, omit the point. Reference at least one specific
figure from the data in each point.

Return ONLY this JSON shape, nothing else:
{
  "bearPoints": ["...", "...", "...", "..."],
  "topRisk": "...",
  "conviction": "high" | "medium" | "low"
}
Exactly 4 bearPoints, each one sentence.`;
}

export function getBearUserPrompt(
  ticker: string,
  metricsJson: string,
  headlines: string
): string {
  return `Ticker: ${ticker}
Computed metrics: ${metricsJson}
Recent headlines: ${headlines}`;
}
