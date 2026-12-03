/**
 * Server-side geocoding via Google Maps Platform Geocoding API.
 * Docs: https://developers.google.com/maps/documentation/geocoding?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 *
 * Biased to Guadeloupe (region GP, French language).
 */

const GMP_SOLUTION_ID = "gmp_mcp_codeassist_v1_aistudio";

// Guadeloupe bounding box for viewport biasing
const GP_BOUNDS = {
  lowLat: "15.80",
  lowLng: "-61.85",
  highLat: "16.55",
  highLng: "-61.00",
};

export type GeocodeHit = {
  lat: number;
  lng: number;
  displayName: string;
  placeId?: string;
};

export class GeocodeQuotaError extends Error {
  constructor(message = "Quota Google Maps Platform atteint") {
    super(message);
    this.name = "GeocodeQuotaError";
  }
}

function getServerMapsApiKey(): string | undefined {
  const key =
    process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
  return key && key.trim().length > 0 ? key.trim() : undefined;
}

/**
 * Forward geocoding using Geocoding API v4, with fallback to Geocoding REST JSON endpoint.
 */
export async function googleGeocode(query: string): Promise<GeocodeHit | null> {
  const apiKey = getServerMapsApiKey();
  if (!apiKey) {
    throw new Error("Clé API Google Maps manquante côté serveur");
  }

  // 1) Try Geocoding API v4 (recommended modern endpoint)
  const encodedAddress = encodeURIComponent(query.trim());
  const v4Params = new URLSearchParams({
    regionCode: "gp",
    languageCode: "fr",
    "locationBias.rectangle.low.latitude": GP_BOUNDS.lowLat,
    "locationBias.rectangle.low.longitude": GP_BOUNDS.lowLng,
    "locationBias.rectangle.high.latitude": GP_BOUNDS.highLat,
    "locationBias.rectangle.high.longitude": GP_BOUNDS.highLng,
  });

  try {
    const v4Res = await fetch(
      `https://geocode.googleapis.com/v4/geocode/address/${encodedAddress}?${v4Params}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "results.placeId,results.location,results.formattedAddress",
          "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
        },
      },
    );

    if (v4Res.status === 429) {
      throw new GeocodeQuotaError();
    }

    if (v4Res.ok) {
      const v4Data = (await v4Res.json()) as {
        error?: { status?: string; message?: string };
        results?: Array<{
          placeId?: string;
          formattedAddress?: string;
          location?: { latitude?: number; longitude?: number };
        }>;
      };

      if (v4Data.error?.status === "RESOURCE_EXHAUSTED") {
        throw new GeocodeQuotaError(v4Data.error.message);
      }

      const hit = v4Data.results?.[0];
      if (
        hit?.location &&
        typeof hit.location.latitude === "number" &&
        typeof hit.location.longitude === "number"
      ) {
        return {
          lat: hit.location.latitude,
          lng: hit.location.longitude,
          displayName: hit.formattedAddress ?? query,
          placeId: hit.placeId,
        };
      }

      if (Array.isArray(v4Data.results) && v4Data.results.length === 0) {
        return null;
      }
    } else {
      const errBody = await v4Res.text();
      if (errBody.includes("RESOURCE_EXHAUSTED")) {
        throw new GeocodeQuotaError();
      }
    }
  } catch (err) {
    if (err instanceof GeocodeQuotaError) throw err;
    // Fall through to Geocoding REST JSON endpoint below
  }

  // 2) Fallback: Geocoding REST JSON endpoint
  const params = new URLSearchParams({
    address: query.trim(),
    components: "country:GP",
    bounds: `${GP_BOUNDS.lowLat},${GP_BOUNDS.lowLng}|${GP_BOUNDS.highLat},${GP_BOUNDS.highLng}`,
    region: "gp",
    language: "fr",
    key: apiKey,
  });

  const res = await fetch(
    `https://maps.googleapis.com/maps/api/geocode/json?${params}`,
    {
      headers: {
        "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
      },
    },
  );

  if (res.status === 429) {
    throw new GeocodeQuotaError();
  }

  if (!res.ok) {
    const body = await res.text();
    if (body.includes("RESOURCE_EXHAUSTED") || body.includes("OVER_QUERY_LIMIT")) {
      throw new GeocodeQuotaError();
    }
    throw new Error(`Géocodage indisponible (${res.status})`);
  }

  const data = (await res.json()) as {
    status?: string;
    error_message?: string;
    results?: Array<{
      place_id?: string;
      formatted_address?: string;
      geometry?: { location?: { lat?: number; lng?: number } };
    }>;
  };

  if (data.status === "OVER_QUERY_LIMIT" || data.status === "OVER_DAILY_LIMIT") {
    throw new GeocodeQuotaError(data.error_message);
  }

  if (data.status === "ZERO_RESULTS" || !data.results?.length) {
    return null;
  }

  if (data.status !== "OK") {
    throw new Error(data.error_message ?? `Géocodage échoué (${data.status ?? "inconnu"})`);
  }

  const hit = data.results?.[0];
  const loc = hit?.geometry?.location;
  if (!hit || typeof loc?.lat !== "number" || typeof loc?.lng !== "number") {
    return null;
  }

  return {
    lat: loc.lat,
    lng: loc.lng,
    displayName: hit.formatted_address ?? query,
    placeId: hit.place_id,
  };
}
