// Calls to Claude, injected so the pipeline is tested without the API; every call's tokens and cost are recorded.
import Anthropic from '@anthropic-ai/sdk';
import { PRICE_PER_MTOK } from './config.ts';

export type ModelRequest = Anthropic.MessageCreateParamsNonStreaming;
export type ModelCall = (req: ModelRequest) => Promise<Anthropic.Message>;

export interface Usage { model: string; purpose: string; inputTokens: number; outputTokens: number; costUsd: number }

/** Tokens and cost of one response; batch requests are billed at half the standard rates. */
export function usageOf(message: Anthropic.Message, purpose: string, { batch = false } = {}): Usage {
  const price = PRICE_PER_MTOK[message.model] ?? Object.entries(PRICE_PER_MTOK).find(([k]) => message.model.startsWith(k))?.[1];
  if (!price) throw new Error(`no price for ${message.model}`);
  const u = message.usage;
  const input = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
  return { model: message.model, purpose, inputTokens: input, outputTokens: u.output_tokens, costUsd: ((input * price.input + u.output_tokens * price.output) / 1e6) * (batch ? 0.5 : 1) };
}

export function anthropicCall(apiKey: string): ModelCall {
  const client = new Anthropic({ apiKey, maxRetries: 4 });
  return (req) => client.messages.create(req);
}
