export function placeName(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('features' in data) || !Array.isArray(data.features)) return null;
  for (const feature of data.features) {
    if (!feature || typeof feature !== 'object' || !('properties' in feature)) continue;
    const properties: unknown = feature.properties;
    if (!properties || typeof properties !== 'object') continue;
    for (const key of ['locality', 'localadmin', 'county', 'region', 'name'] as const) {
      const value: unknown = key in properties ? Reflect.get(properties, key) : null;
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
    }
  }
  return null;
}
