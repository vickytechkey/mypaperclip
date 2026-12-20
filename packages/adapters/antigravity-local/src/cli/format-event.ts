import pc from "picocolors";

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

export function printAntigravityStreamEvent(raw: string, debug: boolean): void {
  const line = raw.trim();
  if (!line) return;

  const parsed = asRecord(safeJsonParse(line));
  if (!parsed) {
    console.log(line);
    return;
  }

  const eventName = asString(parsed.event) || asString(parsed.type);

  if (eventName === "init") {
    const convId = asString(parsed.conversation_id);
    console.log(pc.blue(`Antigravity session initialized${convId ? ` (${convId})` : ""}`));
    return;
  }

  if (eventName === "step_update") {
    const step = asRecord(parsed.step_update);
    if (!step) return;
    const stepType = asString(step.step_type);
    const state = asString(step.state);

    if (stepType === "agent_response") {
      const delta = asString(step.text_delta);
      if (delta) process.stdout.write(pc.green(delta));
      return;
    }

    if (stepType === "thinking") {
      const delta = asString(step.text_delta);
      if (delta && debug) process.stdout.write(pc.gray(delta));
      return;
    }

    if (stepType === "tool") {
      const toolInfo = asRecord(step.tool_info);
      const toolName = asString(step.tool_name) || asString(toolInfo?.name) || "tool";
      if (state === "ACTIVE") {
        console.log(pc.yellow(`tool_call: ${toolName}`));
        if (debug && toolInfo?.parameters !== undefined) {
          console.log(pc.gray(JSON.stringify(toolInfo.parameters, null, 2)));
        }
      } else if (state === "DONE") {
        const output = typeof toolInfo?.output === "string" ? toolInfo.output.trim() : "";
        if (output && debug) {
          console.log(pc.gray(output));
        }
      }
      return;
    }

    return;
  }

  if (eventName === "result") {
    const result = asRecord(parsed.result) ?? parsed;
    const status = asString(result.status, "DONE");
    const color = status.toUpperCase() === "SUCCESS" ? pc.blue : pc.red;
    console.log(color(`Antigravity finished (${status})`));
    return;
  }

  if (eventName === "error") {
    const msg = asString(parsed.message) || asString(parsed.error) || line;
    console.log(pc.red(`error: ${msg}`));
    return;
  }

  if (debug) {
    console.log(pc.gray(line));
  }
}
