import { asNumber, asString, parseJson, parseObject } from "@paperclipai/adapter-utils/server-utils";

export interface AntigravityUsageSummary {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
}

export interface AntigravityParsedOutput {
  sessionId: string | null;
  summary: string;
  usage: AntigravityUsageSummary;
  errorMessage: string | null;
  resultJson: Record<string, unknown> | null;
}

function readConversationId(event: Record<string, unknown>): string | null {
  const top =
    asString(event.conversation_id, "").trim() ||
    asString(event.conversationId, "").trim() ||
    asString(event.session_id, "").trim() ||
    asString(event.sessionId, "").trim();
  if (top) return top;

  const stepUpdate = parseObject(event.step_update);
  const stepConv =
    asString(stepUpdate.conversation_id, "").trim() ||
    asString(stepUpdate.conversationId, "").trim();
  if (stepConv) return stepConv;

  const result = parseObject(event.result);
  const resultConv =
    asString(result.conversation_id, "").trim() ||
    asString(result.conversationId, "").trim();
  return resultConv || null;
}

function extractUsageFromRecord(usageRaw: unknown): AntigravityUsageSummary {
  const usage = parseObject(usageRaw);
  const inputRaw = asNumber(usage.input_tokens, asNumber(usage.inputTokens, 0));
  const cached = asNumber(
    usage.cache_read_tokens,
    asNumber(usage.cached_input_tokens, asNumber(usage.cachedInputTokens, 0)),
  );
  const output = asNumber(usage.output_tokens, asNumber(usage.outputTokens, 0));
  return {
    inputTokens: Math.max(0, inputRaw - cached),
    cachedInputTokens: Math.max(0, cached),
    outputTokens: Math.max(0, output),
  };
}

function asErrorText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  const rec = parseObject(value);
  return (
    asString(rec.message, "").trim() ||
    asString(rec.error, "").trim() ||
    asString(rec.detail, "").trim() ||
    asString(rec.code, "").trim()
  );
}

export function parseAntigravityJsonl(stdout: string): AntigravityParsedOutput {
  let sessionId: string | null = null;
  let deltaText = "";
  let finalResponse = "";
  let errorMessage: string | null = null;
  let resultJson: Record<string, unknown> | null = null;
  let authoritativeUsage: AntigravityUsageSummary | null = null;
  const stepUsage: AntigravityUsageSummary = {
    inputTokens: 0,
    cachedInputTokens: 0,
    outputTokens: 0,
  };

  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const event = parseJson(line);
    if (!event) continue;

    const convId = readConversationId(event);
    if (convId) sessionId = convId;

    const eventName = asString(event.event, "").trim() || asString(event.type, "").trim();

    if (eventName === "step_update") {
      const step = parseObject(event.step_update);
      const stepType = asString(step.step_type, "").trim();
      if (stepType === "agent_response") {
        const delta = asString(step.text_delta, "");
        if (delta) deltaText += delta;
      }
      if (step.state === "DONE" && step.usage !== undefined) {
        const u = extractUsageFromRecord(step.usage);
        stepUsage.inputTokens += u.inputTokens;
        stepUsage.cachedInputTokens += u.cachedInputTokens;
        stepUsage.outputTokens += u.outputTokens;
      }
      const stepErr = asErrorText(step.error);
      if (stepErr) errorMessage = stepErr;
      continue;
    }

    if (eventName === "result") {
      const result = parseObject(event.result);
      resultJson = Object.keys(result).length > 0 ? result : event;
      const responseText = asString(result.response, "").trim() || asString(event.response, "").trim();
      if (responseText) finalResponse = responseText;

      const status = asString(result.status, "").trim().toUpperCase();
      if (status && status !== "SUCCESS" && status !== "OK") {
        const errText =
          asErrorText(result.error) ||
          asErrorText(result.error_message) ||
          asErrorText(event.error) ||
          `Antigravity run finished with status ${status}`;
        errorMessage = errText;
      }

      if (result.usage !== undefined) {
        authoritativeUsage = extractUsageFromRecord(result.usage);
      } else if (event.usage !== undefined) {
        authoritativeUsage = extractUsageFromRecord(event.usage);
      }
      continue;
    }

    if (eventName === "error") {
      const errText = asErrorText(event.error) || asErrorText(event.message) || "Antigravity CLI error";
      errorMessage = errText;
    }
  }

  return {
    sessionId,
    summary: (finalResponse || deltaText).trim(),
    usage: authoritativeUsage ?? stepUsage,
    errorMessage,
    resultJson,
  };
}

export function isAntigravityUnknownSessionError(stdout: string, stderr: string): boolean {
  const combined = `${stdout}\n${stderr}`;
  return /unknown conversation|conversation\s+not\s+found|no conversation found|invalid conversation|session\s+not\s+found|unknown session/i.test(
    combined,
  );
}
