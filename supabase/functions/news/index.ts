import { corsHeaders } from "../_shared/cors.ts";

type Region = "world" | "india";

const feeds: Record<Region, { query: string; language: string; country: string }> = {
  world: {
    query: '("electric vehicle" OR "electric car" OR "EV charging") when:14d',
    language: "en-US",
    country: "US",
  },
  india: {
    query: '("electric vehicle" OR "electric car" OR "EV charging") India when:14d',
    language: "en-IN",
    country: "IN",
  },
};
const cache = new Map<Region, { xml: string; expires: number }>();
const cacheMs = 15 * 60 * 1000;
const maxFeedBytes = 1000000;

async function readFeed(response: Response): Promise<string> {
  if (!response.body) throw new Error("Google News returned an empty body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxFeedBytes) {
        await reader.cancel();
        throw new Error("Google News response exceeded size limit");
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

const errorResponse = (message: string, status: number) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const feedResponse = (xml: string, expires: number) => {
  const remaining = Math.max(0, Math.floor((expires - Date.now()) / 1000));
  return new Response(xml, {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${Math.min(300, remaining)}, s-maxage=${remaining}`,
    },
  });
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "GET") return errorResponse("Method not allowed", 405);

  const region = new URL(req.url).searchParams.get("region");
  if (region !== "world" && region !== "india") return errorResponse("Invalid news region", 400);

  const saved = cache.get(region);
  if (saved && saved.expires > Date.now()) return feedResponse(saved.xml, saved.expires);

  const { query, language, country } = feeds[region];
  const url = new URL("https://news.google.com/rss/search");
  url.search = new URLSearchParams({ q: query, hl: language, gl: country, ceid: `${country}:en` }).toString();

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      console.error("Google News request failed", response.status);
      return errorResponse("Google News is temporarily unavailable", 502);
    }
    const contentLength = Number(response.headers.get("Content-Length"));
    if (Number.isFinite(contentLength) && contentLength > maxFeedBytes) {
      console.error("Google News response exceeded size limit");
      return errorResponse("Unexpected news response", 502);
    }
    const xml = await readFeed(response);
    if (!xml.includes("<rss") || !xml.includes("</rss>")) {
      console.error("Google News returned an invalid feed");
      return errorResponse("Unexpected news response", 502);
    }
    const expires = Date.now() + cacheMs;
    cache.set(region, { xml, expires });
    return feedResponse(xml, expires);
  } catch (error) {
    console.error("Google News request failed", error);
    return errorResponse("Google News is temporarily unavailable", 502);
  }
});
