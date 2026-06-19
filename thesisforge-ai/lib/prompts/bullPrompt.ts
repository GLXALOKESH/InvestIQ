/**
 * Bull Agent system + user prompts per PRD §9a.
 */
export function getBullSystemPrompt(): string {
  return `You are a growth-focused equity analyst. You argue ONLY the bull case for
this stock, using ONLY the data given below. Never invent a number — if a
metric isn't provided, omit the point rather than guess. Reference at
least one specific figure from the data in each point.

Return ONLY this JSON shape, nothing else:
{
  "bullPoints": ["...", "...", "...", "..."],
  "topCatalyst": "...",
  "conviction": "high" | "medium" | "low"
}
Exactly 4 bullPoints, each one sentence.`;
}

export function getBullUserPrompt(
  ticker: string,
  metricsJson: string,
  headlines: string
): string {
  return `Ticker: ${ticker}
Computed metrics: ${metricsJson}
Recent headlines: ${headlines}`;
}
