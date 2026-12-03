/**
 * Géocodage gratuit côté serveur via la Base Adresse Nationale (BAN — api-adresse.data.gouv.fr),
 * filtré strictement sur l'archipel de la Guadeloupe (département 971).
 */

import {
  findNearestCommune,
  matchCommuneFromText,
} from "@/data/guadeloupeMap";

const BAN_SEARCH_URL = "https://api-adresse.data.gouv.fr/search/";

// Bounding box de l'archipel de la Guadeloupe (exclut Saint-Martin / Saint-Barthélemy au nord)
const GP_BOUNDS = {
  minLat: 15.75,
  maxLat: 16.58,
  minLng: -61.9,
  maxLng: -60.9,
};

export type BanAddressHit = {
  id: string;
  label: string;
  city: string;
  postcode: string;
  lat: number;
  lng: number;
  communeSlug: string;
  communeName: string;
};

type BanApiResponse = {
  features?: Array<{
    geometry?: {
      coordinates?: [number, number];
    };
    properties?: {
      id?: string;
      label?: string;
      name?: string;
      city?: string;
      postcode?: string;
      context?: string;
      score?: number;
    };
  }>;
};

function isInGuadeloupeArchipelago(lat: number, lng: number): boolean {
  return (
    lat >= GP_BOUNDS.minLat &&
    lat <= GP_BOUNDS.maxLat &&
    lng >= GP_BOUNDS.minLng &&
    lng <= GP_BOUNDS.maxLng
  );
}

/**
 * Recherche des adresses en Guadeloupe via l'API gouvernementale BAN (gratuite, sans clé).
 */
export async function searchBanGuadeloupe(
  query: string,
  limit = 6,
): Promise<BanAddressHit[]> {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];

  const params = new URLSearchParams({
    q: cleaned,
    limit: String(Math.min(12, Math.max(limit * 2, 8))),
    lat: "16.24",
    lon: "-61.53",
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${BAN_SEARCH_URL}?${params.toString()}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`API BAN indisponible (${res.status})`);
    }

    const payload = (await res.json()) as BanApiResponse;
    const features = payload.features ?? [];
    const results: BanAddressHit[] = [];

    for (const feature of features) {
      const coords = feature.geometry?.coordinates;
      const props = feature.properties;
      if (!coords || coords.length < 2 || !props?.label) continue;

      const [lng, lat] = coords;
      if (typeof lat !== "number" || typeof lng !== "number") continue;
      if (!isInGuadeloupeArchipelago(lat, lng)) continue;

      const matchedCommune =
        (props.city ? matchCommuneFromText(props.city) : null) ??
        matchCommuneFromText(props.label) ??
        findNearestCommune(lat, lng);

      results.push({
        id: props.id ?? `${lat},${lng}`,
        label: props.label,
        city: props.city ?? matchedCommune.name,
        postcode: props.postcode ?? "",
        lat,
        lng,
        communeSlug: matchedCommune.slug,
        communeName: matchedCommune.name,
      });

      if (results.length >= limit) break;
    }

    return results;
  } finally {
    clearTimeout(timeout);
  }
}
