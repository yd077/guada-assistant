// Géocodage via Google Maps Platform (proxy serveur pour éviter le blocage CORS)

import { COMMUNES_LIST, COMMUNE_BY_NAME, type Commune } from "@/data/communes";
import { geocodeQuery } from "@/services/geocoding.functions";
import { notifyGoogleMapsQuotaExceeded } from "@/lib/googleMapsQuota";

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
};

// Cache mémoire simple (session uniquement)
const cache = new Map<string, GeocodeResult | null>();

function normalizeLabel(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-'’]/g, " ")
    .replace(/\s+/g, " ");
}

const COMMUNE_BY_NORMALIZED: Record<string, Commune> = Object.fromEntries(
  COMMUNES_LIST.map((c) => [normalizeLabel(c.name), c]),
);

/**
 * Géocode une adresse libre, biaisée vers la Guadeloupe.
 * Retourne null si introuvable.
 */
export async function geocodeAddress(query: string): Promise<GeocodeResult | null> {
  const trimmed = query.trim();
  const key = normalizeLabel(trimmed);
  if (!key) return null;
  if (cache.has(key)) return cache.get(key) ?? null;

  // 1) Si la requête correspond directement à une commune connue (insensible à la casse/accents)
  const commune = COMMUNE_BY_NAME[trimmed] ?? COMMUNE_BY_NORMALIZED[key];
  if (commune) {
    const result: GeocodeResult = {
      lat: commune.lat,
      lng: commune.lng,
      displayName: `${commune.name}, Guadeloupe`,
    };
    cache.set(key, result);
    return result;
  }

  try {
    const fullQuery = /guadeloupe/i.test(trimmed) ? trimmed : `${trimmed}, Guadeloupe`;
    const res = await geocodeQuery({ data: { query: fullQuery } });
    if (!res.ok) {
      if (res.quotaExceeded) {
        notifyGoogleMapsQuotaExceeded();
      }
      console.error("[geocode]", res.message);
      return null;
    }
    if (res.hit) {
      cache.set(key, res.hit);
    }
    return res.hit;
  } catch (e) {
    console.error("[geocode] erreur:", e);
    return null;
  }
}

/**
 * Géocode une adresse complète avec commune, sinon replie sur le centre de la commune.
 */
export async function geocodeCommuneOrAddress(
  communeName: string,
  addressLine?: string,
): Promise<GeocodeResult | null> {
  if (addressLine && addressLine.trim()) {
    const r = await geocodeAddress(`${addressLine}, ${communeName}`);
    if (r) return r;
  }
  return geocodeAddress(communeName);
}

/**
 * Distance Haversine en km (formule pure JS).
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function communeCenter(name: string): { lat: number; lng: number } | null {
  const c = COMMUNE_BY_NAME[name] ?? COMMUNE_BY_NORMALIZED[normalizeLabel(name)];
  return c ? { lat: c.lat, lng: c.lng } : null;
}

export type { Commune };
