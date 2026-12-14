import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const OCM_BASE = "https://api.openchargemap.io/v3/poi/";
const SECRET_NAME = "OPENCHARGEMAP_API_KEY";

async function getApiKey(): Promise<string | null> {
  const envKey = Deno.env.get(SECRET_NAME);
  if (envKey) return envKey;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return null;

  const supabase = createClient(supabaseUrl, serviceKey);

  const { data, error } = await supabase.rpc("get_station_api_key");

  if (error) {
    console.error("secret lookup failed:", error.code);
    return null;
  }
  return typeof data === "string" && data.length > 0 ? data : null;
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    const { searchParams } = new URL(req.url);
    const latitude = Number(searchParams.get("lat"));
    const longitude = Number(searchParams.get("lng"));
    const distanceKm = Math.min(Math.max(Number(searchParams.get("distance")) || 25, 1), 100);
    const maxResults = Math.min(Math.max(Number(searchParams.get("maxresults")) || 50, 1), 100);

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return json({ error: "Invalid lat" }, 400);
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return json({ error: "Invalid lng" }, 400);
    }

    const apiKey = await getApiKey();
    if (!apiKey) {
      return json(
        { error: "Open Charge Map API key is not configured yet." },
        503,
      );
    }

    const params = new URLSearchParams({
      output: "json",
      compact: "false",
      verbose: "true",
      latitude: String(latitude),
      longitude: String(longitude),
      distance: String(distanceKm),
      distanceunit: "KM",
      maxresults: String(maxResults),
    });

    const upstream = await fetch(`${OCM_BASE}?${params}`, {
      headers: {
        "X-API-Key": apiKey,
        "User-Agent": "PlugAndPower/1.0",
      },
    });

    if (!upstream.ok) {
      console.error("Open Charge Map error", upstream.status);
      return json({ error: "Upstream station service unavailable" }, 502);
    }

    const raw = await upstream.json();
    if (!Array.isArray(raw)) {
      return json({ error: "Unexpected upstream response" }, 502);
    }

    const stations = raw.map(mapStation).filter((s) => s.name);

    return json({ stations });
  } catch (err) {
    console.error("stations function error", err);
    return json({ error: "Internal error" }, 500);
  }
});

type OcmAddress = {
  Title?: string;
  AddressLine1?: string;
  Town?: string;
  StateOrProvince?: string;
  Postcode?: string;
  Latitude?: number;
  Longitude?: number;
};

type OcmConnection = {
  ConnectionTypeTitle?: string;
  ConnectionType?: { Title?: string };
  PowerKW?: number;
  Quantity?: number;
};

type OcmPoi = {
  ID?: number;
  Title?: string;
  AddressInfo?: OcmAddress;
  Connections?: OcmConnection[];
  UserComments?: { Rating?: boolean }[];
  StatusType?: { IsOperational?: boolean };
};

function mapStation(poi: OcmPoi) {
  const a = poi.AddressInfo ?? {};
  const connections = Array.isArray(poi.Connections) ? poi.Connections : [];
  const types = [
    ...new Set(
      connections
        .map((c) => c.ConnectionType?.Title ?? c.ConnectionTypeTitle)
        .filter((t): t is string => Boolean(t)),
    ),
  ];
  const totalPoints = connections.reduce((sum, c) => sum + (c.Quantity ?? 1), 0);
  const powerKw = connections
    .map((c) => c.PowerKW)
    .filter((p): p is number => typeof p === "number" && p > 0);

  return {
    id: poi.ID ?? 0,
    name: poi.Title ?? a.Title ?? "",
    address: [a.AddressLine1, a.Town, a.StateOrProvince, a.Postcode]
      .filter(Boolean)
      .join(", "),
    lat: a.Latitude ?? null,
    lng: a.Longitude ?? null,
    types,
    connections: connections.map((c) => ({
      type: c.ConnectionType?.Title ?? c.ConnectionTypeTitle ?? null,
      powerKw: typeof c.PowerKW === "number" && c.PowerKW > 0 ? c.PowerKW : null,
    })),
    powerKw: powerKw.length ? Math.max(...powerKw) : null,
    totalPoints: totalPoints || 1,
    statusType: poi.StatusType?.IsOperational === true
      ? "operational"
      : poi.StatusType?.IsOperational === false ? "not-operational" : "unknown",
  };
}
