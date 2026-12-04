import { COMMUNES_LIST, COMMUNE_BY_SLUG, type Commune } from "@/data/communes";
import { GUADELOUPE_COMMUNE_PATHS } from "@/data/guadeloupePaths";

export type IslandId =
  | "basse-terre"
  | "grande-terre"
  | "marie-galante"
  | "les-saintes"
  | "la-desirade";

export type IslandInfo = {
  id: IslandId;
  name: string;
  communeSlugs: string[];
};

export type MapLabelConfig = {
  /** Label text position in the 880x720 viewBox */
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  /** Multi-line label support for long commune names */
  lines: string[];
  /** Whether the label sits inside the commune polygon (uses white ink when selected) */
  inside: boolean;
  /** Optional subtle leader-line target point inside the commune polygon */
  pointerTo?: [number, number];
};

export const MAP_VIEWBOX = {
  width: 880,
  height: 720,
} as const;

// Projection constants matching src/data/guadeloupePaths.ts (cos 16.17°N, scale 886.9 px/degLat)
const PROJ = {
  minLng: -61.81,
  maxLat: 16.515,
  cosLat: Math.cos((16.17 * Math.PI) / 180),
  scale: 886.885,
  ox: 95,
  oy: 43,
} as const;

export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const x = PROJ.ox + (lng - PROJ.minLng) * PROJ.cosLat * PROJ.scale;
  const y = PROJ.oy + (PROJ.maxLat - lat) * PROJ.scale;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/** Exact pixel length for 10 km on this true-aspect projection (1° lat ≈ 111.1 km). */
export const TEN_KM_IN_PX = Math.round(((10 / 111.1) * PROJ.scale) * 10) / 10;

export const GUADELOUPE_ISLANDS: IslandInfo[] = [
  {
    id: "basse-terre",
    name: "Basse-Terre",
    communeSlugs: [
      "baie-mahault",
      "baillif",
      "basse-terre",
      "bouillante",
      "capesterre-belle-eau",
      "deshaies",
      "gourbeyre",
      "goyave",
      "lamentin",
      "petit-bourg",
      "pointe-noire",
      "saint-claude",
      "sainte-rose",
      "trois-rivieres",
      "vieux-fort",
      "vieux-habitants",
    ],
  },
  {
    id: "grande-terre",
    name: "Grande-Terre",
    communeSlugs: [
      "les-abymes",
      "anse-bertrand",
      "le-gosier",
      "morne-a-l-eau",
      "le-moule",
      "petit-canal",
      "pointe-a-pitre",
      "port-louis",
      "saint-francois",
      "sainte-anne",
    ],
  },
  {
    id: "marie-galante",
    name: "Marie-Galante",
    communeSlugs: [
      "capesterre-de-marie-galante",
      "grand-bourg",
      "saint-louis",
    ],
  },
  {
    id: "les-saintes",
    name: "Les Saintes",
    communeSlugs: ["terre-de-bas", "terre-de-haut"],
  },
  {
    id: "la-desirade",
    name: "La Désirade",
    communeSlugs: ["la-desirade"],
  },
];

export const ISLAND_BY_ID: Record<IslandId, IslandInfo> = Object.fromEntries(
  GUADELOUPE_ISLANDS.map((island) => [island.id, island]),
) as Record<IslandId, IslandInfo>;

export const COMMUNE_ISLAND_MAP: Record<string, IslandId> = Object.fromEntries(
  GUADELOUPE_ISLANDS.flatMap((island) =>
    island.communeSlugs.map((slug) => [slug, island.id]),
  ),
);

/** Carefully positioned cartographic labels for all 32 official communes (zero overlap). */
const COMMUNE_LABELS: Record<string, MapLabelConfig> = {
  // Grande-Terre
  "anse-bertrand": { x: 392, y: 86, anchor: "middle", lines: ["Anse-Bertrand"], inside: true },
  "port-louis": { x: 360, y: 124, anchor: "middle", lines: ["Port-Louis"], inside: true },
  "petit-canal": { x: 404, y: 158, anchor: "middle", lines: ["Petit-Canal"], inside: true },
  "morne-a-l-eau": { x: 382, y: 212, anchor: "middle", lines: ["Morne-à-l'Eau"], inside: true },
  "le-moule": { x: 472, y: 218, anchor: "middle", lines: ["Le Moule"], inside: true },
  "les-abymes": { x: 360, y: 258, anchor: "middle", lines: ["Les Abymes"], inside: true },
  "pointe-a-pitre": {
    x: 332,
    y: 342,
    anchor: "middle",
    lines: ["Pointe-à-Pitre"],
    inside: false,
    pointerTo: [328, 294],
  },
  "le-gosier": { x: 389, y: 304, anchor: "middle", lines: ["Le Gosier"], inside: true },
  "sainte-anne": { x: 458, y: 274, anchor: "middle", lines: ["Sainte-Anne"], inside: true },
  "saint-francois": { x: 542, y: 260, anchor: "middle", lines: ["Saint-François"], inside: true },

  // Basse-Terre (intérieur & côte au vent)
  "sainte-rose": { x: 178, y: 238, anchor: "middle", lines: ["Sainte-Rose"], inside: true },
  lamentin: { x: 215, y: 288, anchor: "middle", lines: ["Lamentin"], inside: true },
  "baie-mahault": {
    x: 278,
    y: 274,
    anchor: "middle",
    lines: ["Baie-", "Mahault"],
    inside: true,
  },
  "petit-bourg": { x: 224, y: 348, anchor: "middle", lines: ["Petit-Bourg"], inside: true },
  goyave: { x: 262, y: 394, anchor: "middle", lines: ["Goyave"], inside: true },
  "capesterre-belle-eau": {
    x: 264,
    y: 448,
    anchor: "middle",
    lines: ["Capesterre-", "Belle-Eau"],
    inside: true,
  },
  "saint-claude": {
    x: 199,
    y: 468,
    anchor: "middle",
    lines: ["Saint-", "Claude"],
    inside: true,
  },
  gourbeyre: { x: 202, y: 507, anchor: "middle", lines: ["Gourbeyre"], inside: true },
  "trois-rivieres": {
    x: 294,
    y: 522,
    anchor: "start",
    lines: ["Trois-Rivières"],
    inside: false,
    pointerTo: [244, 513],
  },

  // Basse-Terre (côte Caraïbe — étiquettes extérieures nettes sur la mer)
  deshaies: {
    x: 84,
    y: 228,
    anchor: "end",
    lines: ["Deshaies"],
    inside: false,
    pointerTo: [118, 231],
  },
  "pointe-noire": {
    x: 84,
    y: 298,
    anchor: "end",
    lines: ["Pointe-Noire"],
    inside: false,
    pointerTo: [128, 298],
  },
  bouillante: {
    x: 88,
    y: 373,
    anchor: "end",
    lines: ["Bouillante"],
    inside: false,
    pointerTo: [136, 373],
  },
  "vieux-habitants": {
    x: 100,
    y: 426,
    anchor: "end",
    lines: ["Vieux-Habitants"],
    inside: false,
    pointerTo: [152, 424],
  },
  baillif: {
    x: 112,
    y: 464,
    anchor: "end",
    lines: ["Baillif"],
    inside: false,
    pointerTo: [164, 460],
  },
  "basse-terre": {
    x: 118,
    y: 504,
    anchor: "end",
    lines: ["Basse-Terre"],
    inside: false,
    pointerTo: [160, 500],
  },
  "vieux-fort": {
    x: 146,
    y: 544,
    anchor: "end",
    lines: ["Vieux-Fort"],
    inside: false,
    pointerTo: [188, 536],
  },

  // La Désirade
  "la-desirade": {
    x: 744,
    y: 184,
    anchor: "middle",
    lines: ["La Désirade"],
    inside: false,
    pointerTo: [744, 210],
  },

  // Marie-Galante
  "saint-louis": { x: 550, y: 530, anchor: "middle", lines: ["Saint-Louis"], inside: true },
  "grand-bourg": { x: 530, y: 586, anchor: "middle", lines: ["Grand-Bourg"], inside: true },
  "capesterre-de-marie-galante": {
    x: 642,
    y: 570,
    anchor: "start",
    lines: ["Capesterre-de-", "Marie-Galante"],
    inside: false,
    pointerTo: [598, 571],
  },

  // Les Saintes
  "terre-de-bas": {
    x: 210,
    y: 636,
    anchor: "end",
    lines: ["Terre-de-Bas"],
    inside: false,
    pointerTo: [239, 630],
  },
  "terre-de-haut": {
    x: 326,
    y: 622,
    anchor: "start",
    lines: ["Terre-de-Haut"],
    inside: false,
    pointerTo: [293, 620],
  },
};

export type MapCommuneFeature = Commune & {
  code: string;
  islandId: IslandId;
  islandName: string;
  path: string;
  cx: number;
  cy: number;
  area: number;
  label: MapLabelConfig;
};

export const MAP_COMMUNE_FEATURES: MapCommuneFeature[] = COMMUNES_LIST.map((commune) => {
  const islandId = COMMUNE_ISLAND_MAP[commune.slug] ?? "grande-terre";
  const island = ISLAND_BY_ID[islandId];
  const geom = GUADELOUPE_COMMUNE_PATHS[commune.slug];
  const label = COMMUNE_LABELS[commune.slug] ?? {
    x: geom?.cx ?? 440,
    y: geom?.cy ?? 360,
    anchor: "middle",
    lines: [commune.name],
    inside: true,
  };

  return {
    ...commune,
    code: geom?.code ?? "",
    islandId,
    islandName: island.name,
    path: geom?.d ?? "",
    cx: geom?.cx ?? 440,
    cy: geom?.cy ?? 360,
    area: geom?.area ?? 1000,
    label,
  };
});

export function normalizeGuadeloupeText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-'’]/g, " ")
    .replace(/\s+/g, " ");
}

const COMMUNE_BY_NORMALIZED_NAME: Record<string, Commune> = Object.fromEntries(
  COMMUNES_LIST.map((c) => [normalizeGuadeloupeText(c.name), c]),
);

/** Finds the closest Guadeloupe commune to a given [lat, lng] point. */
export function findNearestCommune(lat: number, lng: number): Commune {
  let best = COMMUNES_LIST[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const c of COMMUNES_LIST) {
    const dLat = c.lat - lat;
    const dLng = (c.lng - lng) * 0.96;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDist) {
      bestDist = distSq;
      best = c;
    }
  }
  return best;
}

/** Matches a city name or free text to an official Guadeloupe commune. */
export function matchCommuneFromText(text: string): Commune | null {
  const norm = normalizeGuadeloupeText(text);
  if (!norm) return null;

  const exact = COMMUNE_BY_NORMALIZED_NAME[norm];
  if (exact) return exact;

  const sorted = [...COMMUNES_LIST].sort((a, b) => b.name.length - a.name.length);
  for (const c of sorted) {
    const cn = normalizeGuadeloupeText(c.name);
    if (norm === cn || norm.includes(cn)) {
      return c;
    }
  }
  return null;
}

/**
 * Parses saved `base_address` + optional `base_lat`/`base_lng` back into selected commune slugs.
 */
export function parseSelectedCommunes(
  baseAddress: string | null,
  baseLat: number | null,
  baseLng: number | null,
): string[] {
  const found = new Set<string>();

  if (baseAddress && baseAddress.trim()) {
    const tokens = baseAddress
      .split(/[,;•|]+/)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const token of tokens) {
      const matched = matchCommuneFromText(token);
      if (matched) {
        found.add(matched.slug);
      }
    }

    if (found.size === 0) {
      const wholeMatch = matchCommuneFromText(baseAddress);
      if (wholeMatch) {
        found.add(wholeMatch.slug);
      }
    }
  }

  if (found.size === 0 && baseLat != null && baseLng != null) {
    const nearest = findNearestCommune(baseLat, baseLng);
    found.add(nearest.slug);
  }

  return Array.from(found);
}

function haversineKmInternal(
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

/**
 * Serializes selected commune slugs into backward-compatible Supabase `artisans` fields.
 */
export function buildZonePersistencePayload(selectedSlugs: string[]): {
  base_address: string;
  base_lat: number;
  base_lng: number;
  radius_km: number;
} | null {
  const communes = selectedSlugs
    .map((slug) => COMMUNE_BY_SLUG[slug])
    .filter((c): c is Commune => Boolean(c));

  if (communes.length === 0) return null;

  const avgLat = communes.reduce((sum, c) => sum + c.lat, 0) / communes.length;
  const avgLng = communes.reduce((sum, c) => sum + c.lng, 0) / communes.length;

  let maxDist = 0;
  for (const c of communes) {
    const d = haversineKmInternal(avgLat, avgLng, c.lat, c.lng);
    if (d > maxDist) maxDist = d;
  }

  const radiusKm = Math.min(100, Math.max(8, Math.ceil(maxDist + 6)));

  return {
    base_address: communes.map((c) => c.name).join(", "),
    base_lat: Math.round(avgLat * 100000) / 100000,
    base_lng: Math.round(avgLng * 100000) / 100000,
    radius_km: radiusKm,
  };
}
