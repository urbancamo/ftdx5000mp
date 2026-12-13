import type { BeforeSendEvent } from "@vercel/analytics/react";

// Keep what people type (search terms, Ask questions) out of analytics: it travels in the query string.
export function stripQuery(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  url.search = "";
  return { ...event, url: url.toString() };
}
