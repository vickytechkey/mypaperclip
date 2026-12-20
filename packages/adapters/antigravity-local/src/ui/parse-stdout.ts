import type { TranscriptEntry } from "@paperclipai/adapter-utils";

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function parseAntigravityStdoutLine(line: string, ts: string): TranscriptEntry[] {
  const trimmed = line.trim();
  if (!trimmed) return [];

  const parsed = asRecord(safeJsonParse(trimmed));
  if (!parsed) {
    return [{ kind: "stdout", ts, text: trimmed }];
  }

  const eventName = asString(parsed.event) || asString(parsed.type);

  if (eventName === "init") {
    const init = asRecord(parsed.init);
    const sessionId = asString(parsed.conversation_id) || asString(init?.conversation_id);
    const model = asString(init?.model);
    return [{ kind: "init", ts, model, sessionId }];
  }

  if (eventName === "step_update") {
    const step = asRecord(parsed.step_update);
    if (!step) return [];

    const stepType = asString(step.step_type);
    const state = asString(step.state);

    if (stepType === "agent_response") {
      const text = asString(step.text_delta);
      if (!text) return [];
      return [{ kind: "assistant", ts, text, delta: true }];
    }

    if (stepType === "thinking") {
      const text = asString(step.text_delta);
      if (!text) return [];
      return [{ kind: "thinking", ts, text, delta: true }];
    }

    if (stepType === "tool") {
      const toolInfo = asRecord(step.tool_info);
      const toolName = asString(step.tool_name) || asString(toolInfo?.name) || "tool";
      const stepIndex = asNumber(step.step_index, 0);
      const toolUseId = `agy-step-${stepIndex}`;

      if (state === "ACTIVE") {
        return [
          {
            kind: "tool_call",
            ts,
            name: toolName,
            input: toolInfo?.parameters ?? {},
            toolUseId,
          },
        ];
      }

      if (state === "DONE") {
        const output =
          typeof toolInfo?.output === "string"
            ? toolInfo.output
            : toolInfo?.output !== undefined
              ? JSON.stringify(toolInfo.output)
              : "";
        return [
          {
            kind: "tool_result",
            ts,
            toolUseId,
            content: output,
            isError: Boolean(step.error || toolInfo?.error),
          },
        ];
      }
    }

    return [];
  }

  if (eventName === "result") {
    const result = asRecord(parsed.result) ?? parsed;
    const usage = asRecord(result.usage);
    const inputRaw = asNumber(usage?.input_tokens, 0);
    const cachedTokens = asNumber(usage?.cache_read_tokens, 0);
    const outputTokens = asNumber(usage?.output_tokens, 0);
    const status = asString(result.status).toUpperCase();
    const isError = Boolean(status && status !== "SUCCESS" && status !== "OK");
    const responseText = asString(result.response).trim();
    const errorText = asString(result.error) || asString(result.error_message);

    return [
      {
        kind: "result",
        ts,
        text: responseText,
        inputTokens: Math.max(0, inputRaw - cachedTokens),
        outputTokens,
        cachedTokens,
        costUsd: 0,
        subtype: status.toLowerCase() || "result",
        isError,
        errors: errorText ? [errorText] : [],
      },
    ];
  }

  if (eventName === "error") {
    const errorText = asString(parsed.message) || asString(parsed.error) || trimmed;
    return [{ kind: "stderr", ts, text: errorText }];
  }

  return [{ kind: "stdout", ts, text: trimmed }];
}
