import { buildAdapterEnvConfig, type CreateConfigValues } from "@paperclipai/adapter-utils";

export function buildAntigravityLocalConfig(v: CreateConfigValues): Record<string, unknown> {
  const ac: Record<string, unknown> = {};
  if (v.cwd) ac.cwd = v.cwd;
  if (v.instructionsFilePath) ac.instructionsFilePath = v.instructionsFilePath;
  if (v.promptTemplate) ac.promptTemplate = v.promptTemplate;
  if (v.model) ac.model = v.model;
  if (v.thinkingEffort) ac.effort = v.thinkingEffort;
  if (typeof v.adapterSchemaValues?.mode === "string" && v.adapterSchemaValues.mode) {
    ac.mode = v.adapterSchemaValues.mode;
  }
  if (v.adapterSchemaValues?.sandbox === true) {
    ac.sandbox = true;
  }
  if (v.dangerouslySkipPermissions !== undefined) {
    ac.dangerouslySkipPermissions = v.dangerouslySkipPermissions;
  } else {
    ac.dangerouslySkipPermissions = true;
  }
  ac.timeoutSec = 0;
  ac.graceSec = 15;

  const env = buildAdapterEnvConfig(v.envBindings, v.envVars);
  if (Object.keys(env).length > 0) ac.env = env;
  if (v.command) ac.command = v.command;
  if (v.extraArgs) ac.extraArgs = v.extraArgs;
  if (v.args) ac.args = v.args;

  return ac;
}
