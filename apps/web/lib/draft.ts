/**
 * Server-only entry point for the draft action: wires the real Anthropic client.
 * Credentials come from the environment (ANTHROPIC_API_KEY), never from the repo.
 * ANTHROPIC_DRAFT_MODEL may override the model (e.g. claude-opus-5-5).
 * Gateway (e.g. OpenRouter): set ANTHROPIC_BASE_URL + ANTHROPIC_AUTH_TOKEN and a gateway
 * model id (e.g. deepseek/deepseek-v4.1-flash); server-side fallbacks are then turned off.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { LawyerBrief } from "@/lib/brief";
import { DRAFT_MODEL, generateDraft, type DraftClient } from "@/lib/drafting/generate";

let client: Anthropic | undefined;

export function getClient(): DraftClient {
  // Target < 30 s (FR-18): one SDK retry, bounded request time.
  client ??= new Anthropic({
    // Compose passes unset vars as empty strings: treat them as absent.
    apiKey: process.env.ANTHROPIC_API_KEY || null,
    authToken: process.env.ANTHROPIC_AUTH_TOKEN || null,
    baseURL: process.env.ANTHROPIC_BASE_URL || undefined,
    timeout: 45_000,
    maxRetries: 1,
  });
  return client;
}

export function draftMiseEnDemeure(brief: LawyerBrief, caseId: string, today: string) {
  return generateDraft({
    client: getClient,
    brief,
    caseId,
    today,
    model: process.env.ANTHROPIC_DRAFT_MODEL || DRAFT_MODEL,
    serverFallbacks: !process.env.ANTHROPIC_BASE_URL,
  });
}
