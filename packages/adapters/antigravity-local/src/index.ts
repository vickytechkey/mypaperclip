export const type = "antigravity_local";
export const label = "Antigravity CLI";

export const DEFAULT_ANTIGRAVITY_LOCAL_MODEL = "gemini-helium-low";

export const models = [
  { id: "gemini-4-hydrogen-medium", label: "Gemini Hydrogen (Medium)" },
  { id: "gemini-4-hydrogen-high", label: "Gemini Hydrogen (High)" },
  { id: "gemini-4-hydrogen-xhigh", label: "Gemini Hydrogen (XHigh)" },
  { id: "gemini-4-hydrogen-low", label: "Gemini Hydrogen (Low)" },
  { id: "gemini-helium-high", label: "Gemini Helium (High)" },
  { id: "gemini-helium-xhigh", label: "Gemini Helium (XHigh)" },
  { id: "gemini-helium-medium", label: "Gemini Helium (Medium)" },
  { id: "gemini-helium-low", label: "Gemini Helium (Low)" },
];

export const ANTIGRAVITY_EFFORT_LEVELS = [
  "none",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export const ANTIGRAVITY_MODES = [
  "auto",
  "accept-edits",
  "plan",
] as const;

export const agentConfigurationDoc = `# antigravity_local agent configuration

Adapter: antigravity_local

Use when:
- You want Paperclip to run the local Antigravity CLI (\`agy\`) directly on the host machine (including Windows, macOS, and Linux)
- You want resumable Antigravity conversations across heartbeats via \`--conversation\`
- You want Paperclip skills injected via \`--add-dir\` without modifying the agent's working directory

Don't use when:
- You want to run Antigravity through Paperclip Runner's pinned ACPX runtime on Cloud/Linux/macOS (use \`paperclip_runner\` with \`acpxAgent: "antigravity"\`)
- You only need a one-shot shell script without an AI coding agent loop (use \`process\`)
- The \`agy\` CLI is not installed or authenticated on the host machine

Core fields:
- cwd (string, optional): default absolute working directory fallback for the agent process (created if missing when possible)
- instructionsFilePath (string, optional): absolute path to a markdown instructions file prepended to the run prompt
- promptTemplate (string, optional): run prompt template
- model (string, optional): Antigravity model id from \`agy models\` (e.g. \`gemini-4-hydrogen-medium\`). Leave blank to use the CLI's default model.
- effort (string, optional): reasoning effort passed via \`--effort\` (\`none\`, \`low\`, \`medium\`, \`high\`, \`xhigh\`, \`max\`)
- mode (string, optional): execution mode passed via \`--mode\` (\`auto\`, \`accept-edits\`, \`plan\`). Plan work mode forces \`plan\`.
- dangerouslySkipPermissions (boolean, optional, default true): pass \`--dangerously-skip-permissions\` for unattended non-interactive runs. Disable only if running with explicit approval policies.
- sandbox (boolean, optional, default false): pass \`--sandbox\` to run with terminal restrictions enabled
- command (string, optional): defaults to \`"agy"\`
- extraArgs (string[], optional): additional CLI args
- env (object, optional): KEY=VALUE environment variables

Operational fields:
- timeoutSec (number, optional): run timeout in seconds (0 disables timeout)
- graceSec (number, optional): SIGTERM grace period in seconds

Notes:
- Runs execute \`agy --output-format stream-json --print <prompt>\`.
- Sessions resume with \`--conversation <conversationId>\` when the stored session \`cwd\` matches the current \`cwd\`.
- Authentication uses the local \`agy login\` session on the host.
`;
