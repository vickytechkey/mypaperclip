import { createHash } from "node:crypto";
import type { AdapterModel } from "@paperclipai/adapter-utils";
import { models as DIRECT_MODELS } from "../index.js";
import { sortClaudeModels } from "./model-order.js";

const ANTHROPIC_MODELS_ENDPOINT = "/v1/models";
const ANTHROPIC_MODELS_TIMEOUT_MS = 5000;
const ANTHROPIC_MODELS_CACHE_TTL_MS = 60_000;
const ANTHROPIC_API_VERSION = "2023-06-01";
const OLLAMA_MODELS_TIMEOUT_MS = 1000;
const OLLAMA_MODEL_PREFIX = "ollama/";

export function resolveOllamaBaseUrl(): string {
  const raw = process.env.OLLAMA_HOST?.trim() || "http://127.0.0.1:11434";
  const normalized = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  return normalized.replace(/\/+$/, "");
}

export function isOllamaModelId(model: string): boolean {
  return model.trim().startsWith(OLLAMA_MODEL_PREFIX);
}

export function stripOllamaModelPrefix(model: string): string {
  const trimmed = model.trim();
  return trimmed.startsWith(OLLAMA_MODEL_PREFIX)
    ? trimmed.slice(OLLAMA_MODEL_PREFIX.length).trim()
    : trimmed;
}

export function applyOllamaConfig(
  config: Record<string, unknown>,
): { isOllama: boolean; ollamaModel: string | null; baseUrl: string; config: Record<string, unknown> } {
  const rawModel = typeof config.model === "string" ? config.model.trim() : "";
  const baseUrl = resolveOllamaBaseUrl();
  if (!isOllamaModelId(rawModel)) {
    return { isOllama: false, ollamaModel: null, baseUrl, config };
  }
  const ollamaModel = stripOllamaModelPrefix(rawModel);
  const rawEnv =
    typeof config.env === "object" && config.env !== null && !Array.isArray(config.env)
      ? (config.env as Record<string, unknown>)
      : {};
  const nextEnv: Record<string, unknown> = { ...rawEnv };
  if (typeof nextEnv.ANTHROPIC_BASE_URL !== "string" || !nextEnv.ANTHROPIC_BASE_URL.trim()) {
    nextEnv.ANTHROPIC_BASE_URL = baseUrl;
  }
  if (
    (typeof nextEnv.ANTHROPIC_AUTH_TOKEN !== "string" || !nextEnv.ANTHROPIC_AUTH_TOKEN.trim()) &&
    (typeof nextEnv.ANTHROPIC_API_KEY !== "string" || !nextEnv.ANTHROPIC_API_KEY.trim())
  ) {
    nextEnv.ANTHROPIC_AUTH_TOKEN = "ollama";
  }
  if (typeof nextEnv.MAX_THINKING_TOKENS !== "string" || !nextEnv.MAX_THINKING_TOKENS.trim()) {
    nextEnv.MAX_THINKING_TOKENS = "0";
  }
  const nextConfig: Record<string, unknown> = {
    ...config,
    model: ollamaModel,
    env: nextEnv,
  };
  delete nextConfig.effort;
  return {
    isOllama: true,
    ollamaModel,
    baseUrl: typeof nextEnv.ANTHROPIC_BASE_URL === "string" ? nextEnv.ANTHROPIC_BASE_URL : baseUrl,
    config: nextConfig,
  };
}

async function fetchOllamaModels(): Promise<AdapterModel[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OLLAMA_MODELS_TIMEOUT_MS);
  try {
    const response = await fetch(`${resolveOllamaBaseUrl()}/api/tags`, {
      signal: controller.signal,
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { models?: unknown };
    const items = Array.isArray(payload.models) ? payload.models : [];
    const result: AdapterModel[] = [];
    for (const item of items) {
      if (typeof item !== "object" || item === null) continue;
      const name = (item as { name?: unknown }).name;
      if (typeof name !== "string" || !name.trim()) continue;
      const trimmed = name.trim();
      result.push({
        id: `${OLLAMA_MODEL_PREFIX}${trimmed}`,
        label: `Ollama: ${trimmed}`,
      });
    }
    return dedupeModels(result);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * AWS Bedrock model IDs — region-qualified identifiers required by the Bedrock API. Listed in
 * the order the picker shows them (see model-order.ts): newest release of each family first,
 * then older releases grouped by family.
 */
const BEDROCK_MODELS: AdapterModel[] = [
  // Anthropic documents Fable 5.2 on Bedrock only by its global inference profile ID.
  { id: "global.anthropic.claude-fable-5-2", label: "Bedrock Fable 5.2" },
  // Fable 5.1's documented geo inference ID carries no -v1 suffix, unlike earlier entries.
  { id: "us.anthropic.claude-fable-5-1", label: "Bedrock Fable 5.1" },
  { id: "us.anthropic.claude-opus-5-5", label: "Bedrock Opus 5.5" },
  // Sonnet 5.5's documented Bedrock ID is dateless, like Fable 5.1 and Opus 5.5.
  { id: "us.anthropic.claude-sonnet-5-5", label: "Bedrock Sonnet 5.5" },
  { id: "us.anthropic.claude-haiku-5-5", label: "Bedrock Haiku 5.5" },
  { id: "us.anthropic.claude-fable-5", label: "Bedrock Fable 5" },
  { id: "us.anthropic.claude-opus-5", label: "Bedrock Opus 5" },
  { id: "us.anthropic.claude-opus-4-8", label: "Bedrock Opus 4.8" },
  { id: "us.anthropic.claude-opus-4-7", label: "Bedrock Opus 4.7" },
  { id: "us.anthropic.claude-opus-4-6-v1", label: "Bedrock Opus 4.6" },
  { id: "us.anthropic.claude-sonnet-5", label: "Bedrock Sonnet 5" },
  { id: "us.anthropic.claude-sonnet-4-6", label: "Bedrock Sonnet 4.6" },
  { id: "us.anthropic.claude-sonnet-4-5-20250929-v2:0", label: "Bedrock Sonnet 4.5" },
  { id: "us.anthropic.claude-haiku-4-5-20251001-v1:0", label: "Bedrock Haiku 4.5" },
];

let cached: { keyFingerprint: string; baseUrl: string; expiresAt: number; models: AdapterModel[] } | null = null;

function isBedrockEnv(): boolean {
  return (
    process.env.CLAUDE_CODE_USE_BEDROCK === "1" ||
    process.env.CLAUDE_CODE_USE_BEDROCK === "true" ||
    (typeof process.env.ANTHROPIC_BEDROCK_BASE_URL === "string" &&
      process.env.ANTHROPIC_BEDROCK_BASE_URL.trim().length > 0)
  );
}

function fingerprint(apiKey: string): string {
  const digest = createHash("sha256").update(apiKey).digest("base64url").slice(0, 16);
  return `${apiKey.length}:${digest}`;
}

function dedupeModels(models: AdapterModel[]): AdapterModel[] {
  const seen = new Set<string>();
  const deduped: AdapterModel[] = [];
  for (const model of models) {
    const id = model.id.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    deduped.push({ id, label: model.label.trim() || id });
  }
  return deduped;
}

function mergedWithFallback(models: AdapterModel[]): AdapterModel[] {
  // The Anthropic API returns models in its own order; the picker shows the curated one.
  return sortClaudeModels(dedupeModels([
    ...models,
    ...DIRECT_MODELS,
  ]));
}

function resolveAnthropicApiKey(): string | null {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  return apiKey && apiKey.length > 0 ? apiKey : null;
}

export function canDiscoverClaudeModels(): boolean {
  return !isBedrockEnv() && resolveAnthropicApiKey() !== null;
}

function resolveAnthropicBaseUrl(): string {
  const baseUrl = process.env.ANTHROPIC_BASE_URL?.trim();
  return baseUrl && baseUrl.length > 0 ? baseUrl.replace(/\/+$/, "") : "https://api.anthropic.com";
}

async function fetchAnthropicModels(apiKey: string, baseUrl: string): Promise<AdapterModel[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ANTHROPIC_MODELS_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}${ANTHROPIC_MODELS_ENDPOINT}`, {
      headers: {
        "anthropic-version": ANTHROPIC_API_VERSION,
        "x-api-key": apiKey,
      },
      signal: controller.signal,
    });
    if (!response.ok) return [];

    const payload = (await response.json()) as { data?: unknown };
    const data = Array.isArray(payload.data) ? payload.data : [];
    const models: AdapterModel[] = [];
    for (const item of data) {
      if (typeof item !== "object" || item === null) continue;
      const record = item as { id?: unknown; display_name?: unknown };
      if (typeof record.id !== "string" || record.id.trim().length === 0) continue;
      const displayName =
        typeof record.display_name === "string" && record.display_name.trim().length > 0
          ? record.display_name
          : record.id;
      models.push({
        id: record.id,
        label: displayName,
      });
    }
    return dedupeModels(models);
  } catch (error) {
    console.warn("[paperclip] Claude model discovery failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function loadClaudeModels(options?: { forceRefresh?: boolean }): Promise<AdapterModel[]> {
  const ollamaModels = await fetchOllamaModels();
  if (isBedrockEnv()) return dedupeModels([...sortClaudeModels(dedupeModels(BEDROCK_MODELS)), ...ollamaModels]);

  const fallback = dedupeModels([...sortClaudeModels(dedupeModels(DIRECT_MODELS)), ...ollamaModels]);
  const apiKey = resolveAnthropicApiKey();
  if (!apiKey) return fallback;

  const now = Date.now();
  const baseUrl = resolveAnthropicBaseUrl();
  const keyFingerprint = fingerprint(apiKey);
  if (
    options?.forceRefresh !== true &&
    cached &&
    cached.keyFingerprint === keyFingerprint &&
    cached.baseUrl === baseUrl &&
    cached.expiresAt > now
  ) {
    return dedupeModels([...cached.models, ...ollamaModels]);
  }

  const fetched = await fetchAnthropicModels(apiKey, baseUrl);
  if (fetched.length > 0) {
    const merged = mergedWithFallback(fetched);
    cached = {
      keyFingerprint,
      baseUrl,
      expiresAt: now + ANTHROPIC_MODELS_CACHE_TTL_MS,
      models: merged,
    };
    return dedupeModels([...merged, ...ollamaModels]);
  }

  if (cached && cached.keyFingerprint === keyFingerprint && cached.baseUrl === baseUrl && cached.models.length > 0) {
    return dedupeModels([...cached.models, ...ollamaModels]);
  }

  return fallback;
}

/**
 * Return the model list appropriate for the current auth mode.
 * When Bedrock env vars are detected, returns Bedrock-native model IDs;
 * otherwise returns standard Anthropic API model IDs.
 */
export async function listClaudeModels(): Promise<AdapterModel[]> {
  return loadClaudeModels();
}

export async function refreshClaudeModels(): Promise<AdapterModel[]> {
  return loadClaudeModels({ forceRefresh: true });
}

export function resetClaudeModelsCacheForTests() {
  cached = null;
}

/** Check whether a model ID is a Bedrock-native identifier (not an Anthropic API short name). */
/** Bedrock model IDs use region-qualified prefixes (e.g. us.anthropic.*, eu.anthropic.*) or ARNs. */
export function isBedrockModelId(model: string): boolean {
  return /^\w+\.anthropic\./.test(model) || model.startsWith("arn:aws:bedrock:");
}
