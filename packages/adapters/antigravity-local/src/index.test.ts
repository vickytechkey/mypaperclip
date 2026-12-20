import { describe, expect, it } from "vitest";
import {
  isAntigravityUnknownSessionError,
  parseAntigravityJsonl,
  sessionCodec,
} from "./server/index.js";
import {
  buildAntigravityLocalConfig,
  parseAntigravityStdoutLine,
} from "./ui/index.js";

describe("antigravity_local adapter", () => {
  it("parses agy stream-json init, step_update, tool, and result events", () => {
    const stdout = [
      JSON.stringify({
        event: "init",
        conversation_id: "a3ed350d-8247-494b-8b86-5e5ec97f18d7",
        init: { cwd: "D:\\interview\\paperclip", permission_mode: "always-proceed" },
      }),
      JSON.stringify({
        event: "step_update",
        step_update: {
          conversation_id: "a3ed350d-8247-494b-8b86-5e5ec97f18d7",
          step_index: 2,
          state: "ACTIVE",
          step_type: "tool",
          tool_name: "run_command",
          tool_info: { name: "run_command", parameters: { CommandLine: "echo hello" } },
        },
      }),
      JSON.stringify({
        event: "step_update",
        step_update: {
          conversation_id: "a3ed350d-8247-494b-8b86-5e5ec97f18d7",
          step_index: 2,
          state: "DONE",
          step_type: "tool",
          tool_name: "run_command",
          tool_info: { name: "run_command", output: "hello\n" },
        },
      }),
      JSON.stringify({
        event: "step_update",
        step_update: {
          conversation_id: "a3ed350d-8247-494b-8b86-5e5ec97f18d7",
          step_index: 3,
          state: "ACTIVE",
          step_type: "agent_response",
          text_delta: "DONE",
        },
      }),
      JSON.stringify({
        event: "result",
        result: {
          conversation_id: "a3ed350d-8247-494b-8b86-5e5ec97f18d7",
          status: "SUCCESS",
          response: "DONE\n",
          usage: {
            input_tokens: 24791,
            output_tokens: 86,
            cache_read_tokens: 20275,
            total_tokens: 24877,
          },
        },
      }),
    ].join("\n");

    const parsed = parseAntigravityJsonl(stdout);
    expect(parsed.sessionId).toBe("a3ed350d-8247-494b-8b86-5e5ec97f18d7");
    expect(parsed.summary).toBe("DONE");
    expect(parsed.errorMessage).toBeNull();
    expect(parsed.usage).toEqual({
      inputTokens: 4516,
      cachedInputTokens: 20275,
      outputTokens: 86,
    });
  });

  it("detects unknown conversation/session errors", () => {
    expect(isAntigravityUnknownSessionError("", "Error: conversation not found")).toBe(true);
    expect(isAntigravityUnknownSessionError('{"event":"error","message":"unknown conversation"}', "")).toBe(true);
    expect(isAntigravityUnknownSessionError("", "network timeout")).toBe(false);
  });

  it("round-trips sessionCodec params", () => {
    const serialized = sessionCodec.serialize({
      sessionId: "conv-123",
      cwd: "D:\\repo",
    });
    expect(serialized).toEqual({ sessionId: "conv-123", cwd: "D:\\repo" });
    expect(sessionCodec.deserialize(serialized)).toEqual({ sessionId: "conv-123", cwd: "D:\\repo" });
    expect(sessionCodec.getDisplayId?.(serialized ?? null)).toBe("conv-123");
    expect(sessionCodec.deserialize({ cwd: "D:\\repo" })).toBeNull();
  });

  it("parses UI transcript lines for init, assistant, tool_call, tool_result, and result", () => {
    const ts = "2026-12-20T06:00:00Z";
    expect(
      parseAntigravityStdoutLine(
        JSON.stringify({ event: "init", conversation_id: "conv-1", init: { model: "gemini-4-hydrogen-medium" } }),
        ts,
      ),
    ).toEqual([{ kind: "init", ts, model: "gemini-4-hydrogen-medium", sessionId: "conv-1" }]);

    expect(
      parseAntigravityStdoutLine(
        JSON.stringify({
          event: "step_update",
          step_update: { step_index: 1, state: "ACTIVE", step_type: "agent_response", text_delta: "Hi" },
        }),
        ts,
      ),
    ).toEqual([{ kind: "assistant", ts, text: "Hi", delta: true }]);

    expect(
      parseAntigravityStdoutLine(
        JSON.stringify({
          event: "step_update",
          step_update: {
            step_index: 2,
            state: "ACTIVE",
            step_type: "tool",
            tool_name: "run_command",
            tool_info: { parameters: { CommandLine: "ls" } },
          },
        }),
        ts,
      ),
    ).toEqual([{ kind: "tool_call", ts, name: "run_command", input: { CommandLine: "ls" }, toolUseId: "agy-step-2" }]);

    expect(
      parseAntigravityStdoutLine(
        JSON.stringify({
          event: "step_update",
          step_update: {
            step_index: 2,
            state: "DONE",
            step_type: "tool",
            tool_name: "run_command",
            tool_info: { output: "file.txt" },
          },
        }),
        ts,
      ),
    ).toEqual([{ kind: "tool_result", ts, toolUseId: "agy-step-2", content: "file.txt", isError: false }]);
  });

  it("builds adapterConfig from CreateConfigValues", () => {
    const cfg = buildAntigravityLocalConfig({
      adapterType: "antigravity_local",
      cwd: "D:\\repo",
      model: "gemini-4-hydrogen-medium",
      thinkingEffort: "high",
      dangerouslySkipPermissions: false,
      adapterSchemaValues: { mode: "accept-edits", sandbox: true },
    } as never);

    expect(cfg).toEqual({
      cwd: "D:\\repo",
      model: "gemini-4-hydrogen-medium",
      effort: "high",
      mode: "accept-edits",
      sandbox: true,
      dangerouslySkipPermissions: false,
      timeoutSec: 0,
      graceSec: 15,
    });
  });
});
