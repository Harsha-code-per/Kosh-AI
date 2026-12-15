import type { AssistantFacts } from "./assistantFacts.ts";
import type { Lang } from "./ownerText.ts";
import { ApiError } from "./tallyApi.ts";

export type HelpSource = { title: string; page?: string };
export type AssistantAnswer = { answer: string; used: string[]; source: "rules" | "model"; sources?: HelpSource[]; grounded: true };
export type AskError = "signIn" | "forbidden" | "invalid" | "rateLimited" | "network" | "timeout" | "unavailable";

export async function askKosh(
  question: string, locale: Lang, facts: AssistantFacts | null, token: string,
  fetcher: typeof fetch = fetch, signal?: AbortSignal, page?: string,
): Promise<{ result: AssistantAnswer } | { error: AskError }> {
  if (!token) return { error: "signIn" };
  const timeout = AbortSignal.timeout(15_000);
  try {
    const response = await fetcher("/api/v1/assistant/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ question, locale, ...(facts ? { facts } : {}), ...(page ? { page } : {}) }),
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    });
    if (!response.ok) throw new ApiError("Ask Kosh request failed", response.status);
    const result: AssistantAnswer = await response.json();
    if (result?.grounded !== true || typeof result.answer !== "string" || !result.answer.trim() ||
      !Array.isArray(result.used) || result.used.some(key => typeof key !== "string") ||
      (result.source !== "rules" && result.source !== "model") ||
      (result.sources !== undefined && (!Array.isArray(result.sources) || result.sources.some(s => typeof s?.title !== "string")))) return { error: "unavailable" };
    return { result };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { error: "signIn" };
      if (error.status === 403) return { error: "forbidden" };
      if (error.status === 422) return { error: "invalid" };
      if (error.status === 429) return { error: "rateLimited" };
      return { error: "unavailable" };
    }
    return { error: timeout.aborted ? "timeout" : error instanceof SyntaxError ? "unavailable" : "network" };
  }
}
