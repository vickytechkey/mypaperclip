import fs from "node:fs/promises";
import path from "node:path";
import type { AdapterExecutionContext, AdapterExecutionResult } from "@paperclipai/adapter-utils";
import {
  adapterExecutionTargetIsRemote,
  adapterExecutionTargetRemoteCwd,
  adapterExecutionTargetSessionIdentity,
  adapterExecutionTargetSessionMatches,
  describeAdapterExecutionTarget,
  ensureAdapterExecutionTargetCommandResolvable,
  ensureAdapterExecutionTargetLocalWorkspace,
  readAdapterExecutionTarget,
  resolveAdapterExecutionTargetCommandForLogs,
  resolveAdapterExecutionTargetTimeoutSec,
  runAdapterExecutionTargetProcess,
} from "@paperclipai/adapter-utils/execution-target";
import {
  asBoolean,
  asNumber,
  asString,
  asStringArray,
  buildInvocationEnvForLogs,
  buildPaperclipEnv,
  buildRuntimeToolsEnv,
  DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE,
  DEFAULT_PAPERCLIP_CONVERSATION_PROMPT_TEMPLATE,
  ensurePathInEnv,
  hydrateFreshSessionHandoff,
  joinPromptSections,
  parseObject,
  readPaperclipIssueWorkModeFromContext,
  refreshPaperclipWorkspaceEnvForExecution,
  renderTemplate,
  sanitizeInheritedPaperclipEnv,
  selectInitialCommunicationGuidance,
  selectPaperclipPromptSections,
} from "@paperclipai/adapter-utils/server-utils";
import {
  ANTIGRAVITY_EFFORT_LEVELS,
  ANTIGRAVITY_MODES,
  DEFAULT_ANTIGRAVITY_LOCAL_MODEL,
} from "../index.js";
import { isAntigravityUnknownSessionError, parseAntigravityJsonl } from "./parse.js";
import { buildAntigravitySkillsDir } from "./skills.js";

function firstNonEmptyLine(text: string): string {
  return (
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) ?? ""
  );
}

export async function execute(ctx: AdapterExecutionContext): Promise<AdapterExecutionResult> {
  const { runId, agent, runtime, config, context, onLog, onMeta, authToken } = ctx;
  const executionTarget = readAdapterExecutionTarget(context);
  const targetIsRemote = adapterExecutionTargetIsRemote(executionTarget);

  const workMode = readPaperclipIssueWorkModeFromContext(context);
  const promptTemplate = asString(
    config.promptTemplate,
    workMode === "conversation"
      ? DEFAULT_PAPERCLIP_CONVERSATION_PROMPT_TEMPLATE
      : DEFAULT_PAPERCLIP_AGENT_PROMPT_TEMPLATE,
  );
  const command = asString(config.command, "agy");
  const model = asString(config.model, DEFAULT_ANTIGRAVITY_LOCAL_MODEL).trim();
  const rawEffort = asString(config.effort, "").trim().toLowerCase();
  const effort = (ANTIGRAVITY_EFFORT_LEVELS as readonly string[]).includes(rawEffort) ? rawEffort : "";
  const rawMode = asString(config.mode, "").trim().toLowerCase();
  const mode = workMode === "plan"
    ? "plan"
    : (ANTIGRAVITY_MODES as readonly string[]).includes(rawMode)
      ? rawMode
      : "";
  const dangerouslySkipPermissions = asBoolean(config.dangerouslySkipPermissions, true);
  const sandbox = asBoolean(config.sandbox, false);

  const configuredCwd = asString(config.cwd, "");
  const workspaceContext = parseObject(context.paperclipWorkspace);
  const workspaceCwd = asString(workspaceContext.cwd, "");
  const workspaceSource = asString(workspaceContext.source, "");
  const workspaceId = asString(workspaceContext.workspaceId, "");
  const workspaceRepoUrl = asString(workspaceContext.repoUrl, "");
  const workspaceRepoRef = asString(workspaceContext.repoRef, "");
  const agentHome = asString(workspaceContext.agentHome, "");
  const workspaceHints = Array.isArray(context.paperclipWorkspaces)
    ? context.paperclipWorkspaces.filter(
        (value): value is Record<string, unknown> => typeof value === "object" && value !== null,
      )
    : [];
  const useConfiguredInsteadOfAgentHome = workspaceSource === "agent_home" && configuredCwd.length > 0;
  const effectiveWorkspaceCwd = useConfiguredInsteadOfAgentHome ? "" : workspaceCwd;
  const cwd = effectiveWorkspaceCwd || configuredCwd || process.cwd();
  const effectiveExecutionCwd = adapterExecutionTargetRemoteCwd(executionTarget, cwd);

  const timeoutSec = resolveAdapterExecutionTargetTimeoutSec(
    executionTarget,
    asNumber(config.timeoutSec, 0),
  );
  const graceSec = asNumber(config.graceSec, 15);
  const extraArgs = asStringArray(config.extraArgs);

  const envConfig = parseObject(config.env);
  const hasExplicitApiKey =
    typeof envConfig.PAPERCLIP_API_KEY === "string" && envConfig.PAPERCLIP_API_KEY.trim().length > 0;
  const env: Record<string, string> = {
    ...buildPaperclipEnv(agent, ctx.agentIdentity),
    ...buildRuntimeToolsEnv(ctx.runtimeTools),
  };
  env.PAPERCLIP_RUN_ID = runId;

  const wakeTaskId =
    (typeof context.taskId === "string" && context.taskId.trim()) ||
    (typeof context.issueId === "string" && context.issueId.trim()) ||
    null;
  const wakeReason =
    typeof context.wakeReason === "string" && context.wakeReason.trim()
      ? context.wakeReason.trim()
      : null;
  const wakeCommentId =
    (typeof context.wakeCommentId === "string" && context.wakeCommentId.trim()) ||
    (typeof context.commentId === "string" && context.commentId.trim()) ||
    null;
  const approvalId =
    typeof context.approvalId === "string" && context.approvalId.trim()
      ? context.approvalId.trim()
      : null;
  const approvalStatus =
    typeof context.approvalStatus === "string" && context.approvalStatus.trim()
      ? context.approvalStatus.trim()
      : null;
  const linkedIssueIds = Array.isArray(context.issueIds)
    ? context.issueIds.filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    : [];

  if (wakeTaskId) env.PAPERCLIP_TASK_ID = wakeTaskId;
  if (workMode) env.PAPERCLIP_ISSUE_WORK_MODE = workMode;
  if (wakeReason) env.PAPERCLIP_WAKE_REASON = wakeReason;
  if (wakeCommentId) env.PAPERCLIP_WAKE_COMMENT_ID = wakeCommentId;
  if (approvalId) env.PAPERCLIP_APPROVAL_ID = approvalId;
  if (approvalStatus) env.PAPERCLIP_APPROVAL_STATUS = approvalStatus;
  if (linkedIssueIds.length > 0) env.PAPERCLIP_LINKED_ISSUE_IDS = linkedIssueIds.join(",");
  if (!hasExplicitApiKey && authToken) env.PAPERCLIP_API_KEY = authToken;

  for (const [k, v] of Object.entries(envConfig)) {
    if (typeof v === "string") env[k] = v;
  }
  refreshPaperclipWorkspaceEnvForExecution({
    env,
    envConfig,
    workspaceCwd: effectiveWorkspaceCwd,
    workspaceSource,
    workspaceId,
    workspaceRepoUrl,
    workspaceRepoRef,
    workspaceHints,
    agentHome,
    executionTargetIsRemote: targetIsRemote,
    executionCwd: effectiveExecutionCwd,
  });

  const runtimeEnv = Object.fromEntries(
    Object.entries(
      ensurePathInEnv({
        ...sanitizeInheritedPaperclipEnv(process.env),
        ...env,
      }),
    ).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );

  if (!targetIsRemote) {
    await ensureAdapterExecutionTargetLocalWorkspace(executionTarget, cwd);
  }
  await ensureAdapterExecutionTargetCommandResolvable(command, executionTarget, cwd, runtimeEnv);

  const sessionParams = parseObject(runtime.sessionParams);
  const runtimeSessionId = asString(sessionParams.sessionId, "").trim() || (runtime.sessionId ?? "").trim();
  const runtimeSessionCwd = asString(sessionParams.cwd, "").trim();
  const runtimeRemoteExecution = parseObject(sessionParams.remoteExecution);
  const canResumeSession =
    runtimeSessionId.length > 0 &&
    adapterExecutionTargetSessionMatches(runtimeRemoteExecution, executionTarget) &&
    (runtimeSessionCwd.length === 0 || path.resolve(runtimeSessionCwd) === path.resolve(effectiveExecutionCwd));
  const initialSessionId = canResumeSession ? runtimeSessionId : null;

  const instructionsFilePath = asString(config.instructionsFilePath, "").trim();
  let instructionsSection = "";
  if (instructionsFilePath && !targetIsRemote) {
    try {
      const content = await fs.readFile(instructionsFilePath, "utf8");
      if (content.trim()) {
        instructionsSection = `${content.trim()}\n\n`;
      }
    } catch (err) {
      await onLog(
        "stderr",
        `[paperclip] Warning: could not read instructionsFilePath "${instructionsFilePath}": ${err instanceof Error ? err.message : String(err)}\n`,
      );
    }
  }

  await hydrateFreshSessionHandoff(ctx, { resumedSession: Boolean(initialSessionId) });
  const promptData = {
    agentId: agent.id,
    companyId: agent.companyId,
    runId,
    company: { id: agent.companyId },
    agent,
    run: { id: runId, taskId: wakeTaskId, reason: wakeReason },
    context,
  };
  const renderedPrompt = renderTemplate(promptTemplate, promptData);
  const communicationGuidance = selectInitialCommunicationGuidance({ context, config });
  const { taskContextNote, wakePrompt } = selectPaperclipPromptSections(context);
  const prompt = joinPromptSections([
    instructionsSection,
    communicationGuidance,
    taskContextNote,
    wakePrompt,
    renderedPrompt,
  ]);

  let skillsDir: string | null = null;
  if (!targetIsRemote) {
    try {
      skillsDir = await buildAntigravitySkillsDir(config);
    } catch (err) {
      await onLog(
        "stderr",
        `[paperclip] Warning: failed to stage Paperclip skills for Antigravity CLI: ${err instanceof Error ? err.message : String(err)}\n`,
      );
    }
  }

  const buildArgs = (resumeSessionId: string | null): string[] => {
    const args: string[] = ["--output-format", "stream-json", "--input-format", "stream-json"];
    if (resumeSessionId) args.push("--conversation", resumeSessionId);
    if (model) args.push("--model", model);
    if (effort) args.push("--effort", effort);
    if (mode) args.push("--mode", mode);
    if (dangerouslySkipPermissions) args.push("--dangerously-skip-permissions");
    if (sandbox) args.push("--sandbox");
    if (skillsDir) args.push("--add-dir", skillsDir);
    if (extraArgs.length > 0) args.push(...extraArgs);
    args.push("--print=");
    return args;
  };

  const stdinPayload = `${JSON.stringify({
    event: "user",
    message: { role: "user", content: prompt },
  })}\n`;

  const remoteIdentity = adapterExecutionTargetSessionIdentity(executionTarget);
  const commandForLogs = await resolveAdapterExecutionTargetCommandForLogs(command, executionTarget, cwd, runtimeEnv);

  const runAttempt = async (resumeSessionId: string | null) => {
    const args = buildArgs(resumeSessionId);
    if (onMeta) {
      await onMeta({
        adapterType: "antigravity_local",
        command: commandForLogs,
        cwd,
        commandArgs: args,
        env: buildInvocationEnvForLogs(env, {
          runtimeEnv,
          resolvedCommand: commandForLogs,
        }),
        prompt,
        context: {
          ...context,
          ...(targetIsRemote ? { executionTargetLabel: describeAdapterExecutionTarget(executionTarget) } : {}),
        },
      });
    }
    return runAdapterExecutionTargetProcess(runId, executionTarget, command, args, {
      cwd: effectiveExecutionCwd,
      env: runtimeEnv,
      stdin: stdinPayload,
      timeoutSec,
      graceSec,
      onLog,
    });
  };

  try {
    let proc = await runAttempt(initialSessionId);
    let clearSession = false;

    if (
      initialSessionId &&
      !proc.timedOut &&
      proc.exitCode !== 0 &&
      isAntigravityUnknownSessionError(proc.stdout, proc.stderr)
    ) {
      await onLog(
        "stderr",
        `[paperclip] Antigravity conversation "${initialSessionId}" was not found; retrying with a fresh conversation.\n`,
      );
      proc = await runAttempt(null);
      clearSession = true;
    }

    const parsed = parseAntigravityJsonl(proc.stdout);
    const resolvedSessionId = parsed.sessionId ?? (clearSession ? null : initialSessionId);
    const nextSessionParams = resolvedSessionId
      ? {
          sessionId: resolvedSessionId,
          cwd: effectiveExecutionCwd,
          ...(remoteIdentity ? { remoteExecution: remoteIdentity } : {}),
        }
      : null;

    if (proc.timedOut) {
      return {
        exitCode: proc.exitCode,
        signal: proc.signal,
        timedOut: true,
        errorMessage: `Timed out after ${timeoutSec}s`,
        usage: parsed.usage,
        sessionId: resolvedSessionId,
        sessionParams: nextSessionParams,
        sessionDisplayId: resolvedSessionId,
        provider: "google",
        model: model || null,
        resultJson: parsed.resultJson,
        summary: parsed.summary || null,
        clearSession,
      };
    }

    const failed = proc.exitCode !== 0 || Boolean(parsed.errorMessage);
    const fallbackError =
      firstNonEmptyLine(proc.stderr) ||
      firstNonEmptyLine(proc.stdout) ||
      (proc.exitCode !== null ? `Antigravity CLI exited with code ${proc.exitCode}` : "Antigravity CLI failed");

    return {
      exitCode: proc.exitCode,
      signal: proc.signal,
      timedOut: false,
      errorMessage: failed ? parsed.errorMessage || fallbackError : null,
      usage: parsed.usage,
      sessionId: resolvedSessionId,
      sessionParams: nextSessionParams,
      sessionDisplayId: resolvedSessionId,
      provider: "google",
      model: model || null,
      resultJson: parsed.resultJson ?? (failed ? { stdout: proc.stdout, stderr: proc.stderr } : null),
      summary: parsed.summary || null,
      clearSession,
    };
  } finally {
    if (skillsDir) {
      await fs.rm(skillsDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
