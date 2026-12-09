/*
# Expose Open Charge Map API key to edge functions only

1. Purpose
- The `stations` edge function needs the Open Charge Map API key at runtime.
- The key is stored encrypted in the `vault` schema (Supabase Vault), which is
  NOT reachable through the Data API (only the `public` schema is exposed).
- This migration adds a `public` SECURITY DEFINER function that reads the
  decrypted secret from the vault, so the edge function can fetch it via RPC.

2. New Functions
- `get_station_api_key()` returns text
  - Reads `vault.decrypted_secrets` for the secret named `OPENCHARGEMAP_API_KEY`.
  - Runs as SECURITY DEFINER (owner: postgres) with a fixed search_path.
  - Returns null if the secret does not exist.

3. Security
- The vault remains fully locked down: no new grants on `vault.*` tables.
- EXECUTE on the new function is REVOKED from `PUBLIC` and `anon` so browser
  users (anon or authenticated) can never retrieve the API key.
- EXECUTE is granted only to `service_role`, the role edge functions use.
  RLS does not apply to this function; the privilege model is the grant list.
- The function is a read-only lookup of a server-side secret; callers cannot
  pass any parameters that influence which secret is read.
*/

CREATE OR REPLACE FUNCTION get_station_api_key()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, vault
STABLE
AS $$
  SELECT decrypted_secret
  FROM vault.decrypted_secrets
  WHERE name = 'OPENCHARGEMAP_API_KEY'
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION get_station_api_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION get_station_api_key() TO service_role;
