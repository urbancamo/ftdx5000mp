// The real ModelCall: the Anthropic SDK, with the key from the Convex environment (never the client).
import Anthropic from "@anthropic-ai/sdk";
import type { ModelCall } from "./askCore";

export const anthropicCall: ModelCall = async (request) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set on this Convex deployment");
  const client = new Anthropic({ apiKey });
  return await client.beta.messages.create(request);
};
