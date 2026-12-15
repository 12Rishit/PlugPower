import { corsHeaders } from "../_shared/cors.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function consumeBudget(): Promise<boolean | null> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    console.error("Routing rate limit is not configured");
    return null;
  }
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_routing_budget`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) {
      console.error("Routing rate limit request failed", response.status);
      return null;
    }
    const allowed = await response.json();
    return typeof allowed === "boolean" ? allowed : null;
  } catch (error) {
    console.error("Routing rate limit request failed", error);
    return null;
  }
}

function isCoordinate(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length === 2 &&
    typeof value[0] === "number" && Number.isFinite(value[0]) && Math.abs(value[0]) <= 180 &&
    typeof value[1] === "number" && Number.isFinite(value[1]) && Math.abs(value[1]) <= 90;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const key = Deno.env.get("OPENROUTESERVICE_API_KEY");
  if (!key) return json({ error: "Routing service is not configured" }, 503);

  const params = new URL(req.url).searchParams;
  const action = params.get("action");
  let url: URL;
  let init: RequestInit;

  if (req.method === "POST" && action === "matrix") {
    let body: unknown;
    try {
      const text = await req.text();
      if (text.length > 10000) return json({ error: "Request too large" }, 413);
      body = JSON.parse(text);
    } catch {
      return json({ error: "Invalid request body" }, 400);
    }
    if (!body || typeof body !== "object" || !("origin" in body) || !("destinations" in body) ||
      !isCoordinate(body.origin) || !Array.isArray(body.destinations) ||
      body.destinations.length < 1 || body.destinations.length > 25 ||
      !body.destinations.every(isCoordinate)) {
      return json({ error: "Invalid matrix coordinates" }, 400);
    }
    url = new URL("https://api.heigit.org/openrouteservice/v2/matrix/driving-car");
    init = {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({
        locations: [body.origin, ...body.destinations],
        sources: ["0"],
        destinations: body.destinations.map((_, index) => String(index + 1)),
        metrics: ["distance"],
        units: "km",
      }),
    };
  } else if (req.method === "GET" && action === "search") {
    const text = params.get("text")?.trim() ?? "";
    if (text.length < 3 || text.length > 200) return json({ error: "Enter a place of 3 to 200 characters" }, 400);
    url = new URL("https://api.heigit.org/pelias/v1/search");
    url.searchParams.set("text", text);
    url.searchParams.set("size", "5");
    init = { headers: { Authorization: key } };
  } else if (req.method === "GET" && action === "reverse") {
    const latText = params.get("lat");
    const lngText = params.get("lng");
    const lat = latText === null || latText.trim() === "" ? NaN : Number(latText);
    const lng = lngText === null || lngText.trim() === "" ? NaN : Number(lngText);
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) {
      return json({ error: "Invalid coordinates" }, 400);
    }
    url = new URL("https://api.heigit.org/pelias/v1/reverse");
    url.searchParams.set("point.lat", String(lat));
    url.searchParams.set("point.lon", String(lng));
    url.searchParams.set("layers", "locality,localadmin,county,region");
    url.searchParams.set("size", "1");
    init = { headers: { Authorization: key } };
  } else if (req.method === "GET" && action === "route") {
    const values = ["startLng", "startLat", "endLng", "endLat"].map((name) => {
      const value = params.get(name);
      return value === null || value.trim() === "" ? NaN : Number(value);
    });
    const [startLng, startLat, endLng, endLat] = values;
    if (values.some((v) => !Number.isFinite(v)) || Math.abs(startLng) > 180 ||
      Math.abs(endLng) > 180 || Math.abs(startLat) > 90 || Math.abs(endLat) > 90) {
      return json({ error: "Invalid coordinates" }, 400);
    }
    url = new URL("https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson");
    init = {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({ coordinates: [[startLng, startLat], [endLng, endLat]], instructions: false }),
    };
  } else {
    return json({ error: "Invalid action" }, 400);
  }

  const allowed = await consumeBudget();
  if (allowed === null) return json({ error: "Routing service temporarily unavailable" }, 503);
  if (!allowed) return json({ error: "Routing limit reached. Please try again later." }, 429);

  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      console.error("OpenRouteService error", response.status);
      return json({ error: "Routing service could not process the request" }, response.status === 429 ? 429 : 502);
    }
    return json(await response.json());
  } catch (error) {
    console.error("Routing request failed", error);
    return json({ error: "Routing service unavailable" }, 502);
  }
});
