// Géocodage et recherche d'adresses en Guadeloupe :
// 32 communes locales instantanées + API gouvernementale gratuite BAN (api-adresse.data.gouv.fr)

import { COMMUNES_LIST, COMMUNE_BY_NAME, type Commune } from "@/data/communes";
import {
  COMMUNE_ISLAND_MAP,
  ISLAND_BY_ID,
  normalizeGuadeloupeText,
} from "@/data/guadeloupeMap";
import { searchBanAddressesFn } from "@/services/geocoding.functions";

export type GeocodeResult = {
  lat: number;
  lng: number;
  displayName: string;
  communeSlug?: string;
  communeName?: string;
};

export type AddressSuggestion = {
  id: string;
  label: string;
  subtitle: string;
  communeSlug: string;
  communeName: string;
  lat: number;
  lng: number;
  source: "commune" | "ban";
};

const geocodeCache = new Map<string, GeocodeResult | null>();
const banSearchCache = new Map<string, AddressSuggestion[]>();

const COMMUNE_BY_NORMALIZED: Record<string, Commune> = Object.fromEntries(
  COMMUNES_LIST.map((c) => [normalizeGuadeloupeText(c.name), c]),
);

/**
 * Recherche instantanée locale parmi les 32 communes de Guadeloupe.
 */
export function searchLocalCommunes(query: string, limit = 6): AddressSuggestion[] {
  const norm = normalizeGuadeloupeText(query);
  if (!norm) return [];

  const startsWithMatches: Commune[] = [];
  const containsMatches: Commune[] = [];

  for (const c of COMMUNES_LIST) {
    const cn = normalizeGuadeloupeText(c.name);
    if (cn.startsWith(norm)) {
      startsWithMatches.push(c);
    } else if (cn.includes(norm)) {
      containsMatches.push(c);
    }
  }

  return [...startsWithMatches, ...containsMatches].slice(0, limit).map((c) => {
    const islandId = COMMUNE_ISLAND_MAP[c.slug] ?? "grande-terre";
    const island = ISLAND_BY_ID[islandId];
    return {
      id: `commune:${c.slug}`,
      label: c.name,
      subtitle: `${island.name} · Commune`,
      communeSlug: c.slug,
      communeName: c.name,
      lat: c.lat,
      lng: c.lng,
      source: "commune" as const,
    };
  });
}

/**
 * Recherche d'adresses via l'API gouvernementale BAN (971 / Guadeloupe).
 */
export async function searchBanAddresses(
  query: string,
  limit = 5,
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim();
  const key = normalizeGuadeloupeText(trimmed);
  if (key.length < 3) return [];

  const cached = banSearchCache.get(key);
  if (cached) return cached;

  try {
    const res = await searchBanAddressesFn({ data: { query: trimmed, limit } });
    if (!res.ok) return [];

    const suggestions: AddressSuggestion[] = res.hits.map((hit) => ({
      id: `ban:${hit.id}`,
      label: hit.label,
      subtitle: `Commune : ${hit.communeName}`,
      communeSlug: hit.communeSlug,
      communeName: hit.communeName,
      lat: hit.lat,
      lng: hit.lng,
      source: "ban",
    }));

    banSearchCache.set(key, suggestions);
    return suggestions;
  } catch (e) {
    console.error("[ban-geocode] erreur:", e);
    return [];
  }
}

/**
 * Géocode une commune ou une adresse libre en Guadeloupe (local puis BAN).
 */
export async function geocodeAddress(query: string): Promise<GeocodeResult | null> {
  const trimmed = query.trim();
  const key = normalizeGuadeloupeText(trimmed);
  if (!key) return null;
  if (geocodeCache.has(key)) return geocodeCache.get(key) ?? null;

  // 1) Correspondance exacte sur une des 32 communes locales
  const commune = COMMUNE_BY_NAME[trimmed] ?? COMMUNE_BY_NORMALIZED[key];
  if (commune) {
    const result: GeocodeResult = {
      lat: commune.lat,
      lng: commune.lng,
      displayName: `${commune.name}, Guadeloupe`,
      communeSlug: commune.slug,
      communeName: commune.name,
    };
    geocodeCache.set(key, result);
    return result;
  }

  // 2) Recherche via l'API gouvernementale BAN (filtrée Guadeloupe 971)
  const banHits = await searchBanAddresses(trimmed, 1);
  const first = banHits[0];
  if (first) {
    const result: GeocodeResult = {
      lat: first.lat,
      lng: first.lng,
      displayName: first.label,
      communeSlug: first.communeSlug,
      communeName: first.communeName,
    };
    geocodeCache.set(key, result);
    return result;
  }

  // 3) Repli sur une commune locale contenant le terme
  const local = searchLocalCommunes(trimmed, 1)[0];
  if (local) {
    const result: GeocodeResult = {
      lat: local.lat,
      lng: local.lng,
      displayName: `${local.communeName}, Guadeloupe`,
      communeSlug: local.communeSlug,
      communeName: local.communeName,
    };
    geocodeCache.set(key, result);
    return result;
  }

  geocodeCache.set(key, null);
  return null;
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
  const c = COMMUNE_BY_NAME[name] ?? COMMUNE_BY_NORMALIZED[normalizeGuadeloupeText(name)];
  return c ? { lat: c.lat, lng: c.lng } : null;
}

export type { Commune };
