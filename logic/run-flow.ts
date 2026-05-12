import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import Anthropic from "@anthropic-ai/sdk";

// Where the `logic/<flow>/prompt.md` files live. Resolving relative to this
// module so the shim can be imported from any workspace (evals, app dev-proxy,
// CLI) without relying on the caller's cwd.
const logicDir = dirname(fileURLToPath(import.meta.url));

export type FlowName =
  | "document_extract"
  | "policy_lookup"
  | "draft_finding"
  | "summarize_for_reviewer";

export type ValidationResult<T> = { error: string; ok: false } | { ok: true; value: T };

// Strictly typed surface for `Anthropic.messages.create` so tests can inject a
// stub without dragging the full Anthropic class into the call site.
export interface AnthropicMessageBlock {
  text?: string;
  type: string;
}
export interface AnthropicMessageResponse {
  content: readonly AnthropicMessageBlock[];
}
export interface AnthropicClient {
  messages: {
    create: (params: {
      max_tokens: number;
      messages: readonly { content: string; role: "user" | "assistant" }[];
      model: string;
      system: string;
    }) => Promise<AnthropicMessageResponse>;
  };
}

export interface RunFlowOptions<TOutput> {
  client?: AnthropicClient;
  flow: FlowName;
  maxTokens?: number;
  model?: string;
  slots: Record<string, unknown>;
  validate: (value: unknown) => ValidationResult<TOutput>;
}

// Default model lifted from the system instructions: prefer the latest capable
// Claude that still keeps the eval loop cheap. Callers can override per-flow if
// they want Opus 4.7 for orchestrator runs or Haiku 4.5 for high-volume sets.
const DEFAULT_MODEL = "claude-sonnet-4-6";
const DEFAULT_MAX_TOKENS = 4096;

export function loadPrompt(flow: FlowName): string {
  return readFileSync(resolve(logicDir, flow, "prompt.md"), "utf8");
}

// Replaces every `{{slot}}` occurrence with the matching value. Strings pass
// through verbatim so prompt authors can keep multi-line text intact; non-string
// values are pretty-printed JSON so the prompt body stays human-readable when
// debugging a failed run.
export function substituteSlots(template: string, slots: Record<string, unknown>): string {
  return template.replace(/\{\{(\w+)\}\}/gu, (_match, name: string) => {
    if (!(name in slots)) {
      throw new Error(`Unfilled slot: ${name}`);
    }
    const value = slots[name];
    return typeof value === "string" ? value : JSON.stringify(value, null, 2);
  });
}

// Splits `prompt.md` into the System and User halves so the `## System` and
// `## User` markdown headings never bleed into the actual API calls.
export function splitPrompt(rendered: string): { system: string; user: string } {
  const systemMatch = /^##\s*System\s*\n([\s\S]*?)(?=^##\s*User\s*$)/mu.exec(rendered);
  const userMatch = /^##\s*User\s*\n([\s\S]*)$/mu.exec(rendered);
  if (systemMatch?.[1] === undefined || userMatch?.[1] === undefined) {
    throw new Error("Prompt must contain '## System' and '## User' sections");
  }
  return { system: systemMatch[1].trim(), user: userMatch[1].trim() };
}

// JSON extraction prefers a fenced ```json``` block (the prompt explicitly asks
// for JSON only, so models that wrap it in fences should still parse cleanly)
// and falls back to the first balanced `{...}` block if the fence is absent.
export function extractJson(text: string): unknown {
  const fenceMatch = /```(?:json)?\s*\n([\s\S]*?)\n```/mu.exec(text);
  if (fenceMatch?.[1] !== undefined) {
    return JSON.parse(fenceMatch[1]);
  }

  const start = text.indexOf("{");
  if (start === -1) {
    throw new Error("No JSON object found in model response");
  }

  let depth = 0;
  let inString = false;
  let escape = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (char === undefined) {
      break;
    }
    if (inString) {
      if (escape) {
        escape = false;
      } else if (char === "\\") {
        escape = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return JSON.parse(text.slice(start, index + 1));
      }
    }
  }

  throw new Error("Unterminated JSON object in model response");
}

function readResponseText(response: AnthropicMessageResponse): string {
  return response.content
    .filter(
      (block): block is AnthropicMessageBlock & { text: string } =>
        block.type === "text" && typeof block.text === "string",
    )
    .map((block) => block.text)
    .join("\n");
}

export class MissingApiKeyError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not set; runFlow requires a model key.");
    this.name = "MissingApiKeyError";
  }
}

function resolveClient(client: AnthropicClient | undefined): AnthropicClient {
  if (client !== undefined) {
    return client;
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey === undefined || apiKey.length === 0) {
    throw new MissingApiKeyError();
  }
  // The Anthropic SDK's typed surface is wider than we need; the cast pins the
  // shape we actually call so the validator and stub paths stay aligned.
  return new Anthropic({ apiKey }) as unknown as AnthropicClient;
}

// Single round-trip: substitute the prompt, call the model, extract JSON, and
// validate. On validation failure, retry once with the prior error appended as
// a corrective hint, matching `docs/architecture.md` §6.2.
export async function runFlow<TOutput>(options: RunFlowOptions<TOutput>): Promise<TOutput> {
  const client = resolveClient(options.client);
  const promptText = substituteSlots(loadPrompt(options.flow), options.slots);
  const { system, user } = splitPrompt(promptText);
  const model = options.model ?? DEFAULT_MODEL;
  const maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS;

  const callOnce = async (suffix?: string): Promise<unknown> => {
    const userContent = suffix === undefined ? user : `${user}\n\n${suffix}`;
    const response = await client.messages.create({
      max_tokens: maxTokens,
      messages: [{ content: userContent, role: "user" }],
      model,
      system,
    });
    return extractJson(readResponseText(response));
  };

  const first = await callOnce();
  const firstResult = options.validate(first);
  if (firstResult.ok) {
    return firstResult.value;
  }

  const retry = await callOnce(
    `Previous response failed validation: ${firstResult.error}. Output JSON that conforms to the schema and nothing else.`,
  );
  const retryResult = options.validate(retry);
  if (retryResult.ok) {
    return retryResult.value;
  }
  throw new Error(`runFlow ${options.flow} validation failed after retry: ${retryResult.error}`);
}
