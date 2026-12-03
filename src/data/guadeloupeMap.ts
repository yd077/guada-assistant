import { COMMUNES_LIST, COMMUNE_BY_SLUG, type Commune } from "@/data/communes";

export type IslandId =
  | "basse-terre"
  | "grande-terre"
  | "marie-galante"
  | "les-saintes"
  | "la-desirade";

export type IslandInfo = {
  id: IslandId;
  name: string;
  shortName: string;
  communeSlugs: string[];
  /** Polygons in real [lat, lng] coordinates */
  polygons: Array<Array<[number, number]>>;
  /** Island label position in [lat, lng] */
  labelCoord: [number, number];
};

export type LabelPlacement = {
  dx: number;
  dy: number;
  anchor: "start" | "middle" | "end";
  shortLabel?: string;
  /** Optional small pixel nudge for the clickable dot in dense clusters */
  dotDx?: number;
  dotDy?: number;
};

export const MAP_VIEWBOX = {
  width: 800,
  height: 680,
} as const;

const PROJECTION = {
  minLng: -61.85,
  maxLat: 16.54,
  pxPerDegLng: 787.5,
  pxPerDegLat: 820,
  padX: 58,
  padY: 36,
} as const;

/** Projects a WGS84 [lat, lng] coordinate into the SVG 800x680 coordinate space. */
export function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const x = PROJECTION.padX + (lng - PROJECTION.minLng) * PROJECTION.pxPerDegLng;
  const y = PROJECTION.padY + (PROJECTION.maxLat - lat) * PROJECTION.pxPerDegLat;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/** Converts a closed polygon of [lat, lng] points into a smooth SVG path using midpoint quadratic curves. */
export function buildSmoothPolygonPath(coords: Array<[number, number]>): string {
  const pts = coords.map(([lat, lng]) => projectLatLng(lat, lng));
  if (pts.length < 3) return "";

  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: Math.round(((a.x + b.x) / 2) * 10) / 10,
    y: Math.round(((a.y + b.y) / 2) * 10) / 10,
  });

  const firstMid = mid(pts[pts.length - 1], pts[0]);
  const parts: string[] = [`M ${firstMid.x} ${firstMid.y}`];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const m = mid(curr, next);
    parts.push(`Q ${curr.x} ${curr.y} ${m.x} ${m.y}`);
  }
  parts.push("Z");
  return parts.join(" ");
}

export const GUADELOUPE_ISLANDS: IslandInfo[] = [
  {
    id: "basse-terre",
    name: "Basse-Terre",
    shortName: "Basse-Terre",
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
    labelCoord: [16.145, -61.675],
    polygons: [
      [
        [16.382, -61.71],
        [16.355, -61.685],
        [16.322, -61.662],
        [16.292, -61.63],
        [16.286, -61.592],
        [16.272, -61.568],
        [16.246, -61.56],
        [16.224, -61.576],
        [16.192, -61.576],
        [16.152, -61.565],
        [16.126, -61.565],
        [16.082, -61.552],
        [16.04, -61.552],
        [16.0, -61.578],
        [15.972, -61.622],
        [15.962, -61.662],
        [15.944, -61.702],
        [15.968, -61.724],
        [15.998, -61.744],
        [16.032, -61.762],
        [16.068, -61.772],
        [16.11, -61.78],
        [16.155, -61.785],
        [16.205, -61.792],
        [16.25, -61.796],
        [16.295, -61.806],
        [16.332, -61.79],
        [16.365, -61.752],
      ],
    ],
  },
  {
    id: "grande-terre",
    name: "Grande-Terre",
    shortName: "Grande-Terre",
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
    labelCoord: [16.312, -61.435],
    polygons: [
      [
        [16.514, -61.464],
        [16.492, -61.425],
        [16.44, -61.396],
        [16.382, -61.375],
        [16.336, -61.334],
        [16.298, -61.278],
        [16.265, -61.22],
        [16.248, -61.182],
        [16.242, -61.226],
        [16.244, -61.275],
        [16.224, -61.345],
        [16.216, -61.392],
        [16.202, -61.452],
        [16.198, -61.498],
        [16.224, -61.542],
        [16.252, -61.552],
        [16.28, -61.545],
        [16.316, -61.535],
        [16.352, -61.528],
        [16.382, -61.512],
        [16.418, -61.542],
        [16.458, -61.536],
        [16.492, -61.512],
      ],
    ],
  },
  {
    id: "marie-galante",
    name: "Marie-Galante",
    shortName: "Marie-Galante",
    communeSlugs: [
      "capesterre-de-marie-galante",
      "grand-bourg",
      "saint-louis",
    ],
    labelCoord: [16.018, -61.268],
    polygons: [
      [
        [15.996, -61.28],
        [15.984, -61.236],
        [15.948, -61.206],
        [15.904, -61.208],
        [15.876, -61.242],
        [15.868, -61.292],
        [15.892, -61.326],
        [15.932, -61.334],
        [15.968, -61.324],
      ],
    ],
  },
  {
    id: "les-saintes",
    name: "Les Saintes",
    shortName: "Les Saintes",
    communeSlugs: ["terre-de-bas", "terre-de-haut"],
    labelCoord: [15.905, -61.592],
    polygons: [
      [
        [15.856, -61.64],
        [15.852, -61.622],
        [15.83, -61.622],
        [15.824, -61.644],
        [15.84, -61.656],
      ],
      [
        [15.884, -61.576],
        [15.878, -61.564],
        [15.862, -61.57],
        [15.858, -61.596],
        [15.872, -61.6],
      ],
    ],
  },
  {
    id: "la-desirade",
    name: "La Désirade",
    shortName: "La Désirade",
    communeSlugs: ["la-desirade"],
    labelCoord: [16.365, -61.055],
    polygons: [
      [
        [16.304, -61.096],
        [16.322, -61.072],
        [16.335, -61.032],
        [16.334, -61.002],
        [16.318, -61.008],
        [16.302, -61.046],
        [16.294, -61.08],
      ],
    ],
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

/** Non-overlapping label placement for all 32 Guadeloupe communes on the 800x680 canvas. */
export const COMMUNE_LABEL_PLACEMENTS: Record<string, LabelPlacement> = {
  // Basse-Terre — côte Caraïbe (libellés à gauche, sur la mer)
  deshaies: { dx: -12, dy: 4, anchor: "end" },
  "pointe-noire": { dx: -12, dy: 4, anchor: "end" },
  bouillante: { dx: -12, dy: 4, anchor: "end" },
  "vieux-habitants": { dx: -12, dy: 4, anchor: "end" },
  baillif: { dx: -12, dy: 2, anchor: "end", dotDy: -2 },
  "basse-terre": { dx: -12, dy: 5, anchor: "end", dotDy: 2 },
  "vieux-fort": { dx: -12, dy: 5, anchor: "end", dotDy: 2 },

  // Basse-Terre — sud et côte au vent
  "saint-claude": { dx: 12, dy: 2, anchor: "start", dotDy: -5 },
  gourbeyre: { dx: 12, dy: 0, anchor: "start", dotDx: 4, dotDy: -2 },
  "trois-rivieres": { dx: 12, dy: 5, anchor: "start", dotDx: 4, dotDy: 4 },
  "capesterre-belle-eau": { dx: 12, dy: 4, anchor: "start" },
  goyave: { dx: 12, dy: 4, anchor: "start" },
  "petit-bourg": { dx: -12, dy: 4, anchor: "end" },
  "baie-mahault": { dx: 0, dy: -13, anchor: "middle", dotDx: 2, dotDy: -1 },
  lamentin: { dx: -12, dy: 4, anchor: "end", dotDx: -2 },
  "sainte-rose": { dx: 0, dy: -13, anchor: "middle" },

  // Grande-Terre
  "anse-bertrand": { dx: -12, dy: 4, anchor: "end" },
  "port-louis": { dx: -12, dy: 4, anchor: "end" },
  "petit-canal": { dx: 12, dy: 4, anchor: "start", dotDx: 2 },
  "morne-a-l-eau": { dx: -12, dy: 4, anchor: "end" },
  "le-moule": { dx: 12, dy: 4, anchor: "start" },
  "les-abymes": { dx: 12, dy: -3, anchor: "start", dotDx: 5, dotDy: -5 },
  "pointe-a-pitre": { dx: -10, dy: 16, anchor: "end", dotDy: 2 },
  "le-gosier": { dx: 2, dy: 18, anchor: "middle", dotDx: 3, dotDy: 2 },
  "sainte-anne": { dx: 0, dy: 18, anchor: "middle", dotDy: 2 },
  "saint-francois": { dx: 4, dy: 18, anchor: "middle" },

  // La Désirade
  "la-desirade": { dx: 0, dy: 20, anchor: "middle" },

  // Marie-Galante
  "saint-louis": { dx: -12, dy: 4, anchor: "end" },
  "grand-bourg": { dx: -12, dy: 4, anchor: "end" },
  "capesterre-de-marie-galante": {
    dx: 12,
    dy: 4,
    anchor: "start",
    shortLabel: "Capesterre-M.-G.",
  },

  // Les Saintes
  "terre-de-bas": { dx: -12, dy: 4, anchor: "end" },
  "terre-de-haut": { dx: 12, dy: 4, anchor: "start" },
};

export type MapCommuneNode = Commune & {
  islandId: IslandId;
  islandName: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  labelAnchor: "start" | "middle" | "end";
  displayLabel: string;
};

export const MAP_COMMUNE_NODES: MapCommuneNode[] = COMMUNES_LIST.map((commune) => {
  const islandId = COMMUNE_ISLAND_MAP[commune.slug] ?? "grande-terre";
  const island = ISLAND_BY_ID[islandId];
  const projected = projectLatLng(commune.lat, commune.lng);
  const placement = COMMUNE_LABEL_PLACEMENTS[commune.slug] ?? {
    dx: 11,
    dy: 4,
    anchor: "start",
  };
  const x = projected.x + (placement.dotDx ?? 0);
  const y = projected.y + (placement.dotDy ?? 0);
  return {
    ...commune,
    islandId,
    islandName: island.name,
    x,
    y,
    labelX: x + placement.dx,
    labelY: y + placement.dy,
    labelAnchor: placement.anchor,
    displayLabel: placement.shortLabel ?? commune.name,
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

  // Match longest commune name contained in the string (e.g. "Capesterre-de-Marie-Galante" before "Capesterre")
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
 * Supports both our comma-separated commune format and legacy single address/point records.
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
 * Serializes selected commune slugs into backward-compatible Supabase `artisans` fields:
 * - `base_address`: canonical comma-separated list of commune names
 * - `base_lat` / `base_lng`: centroid of the selected communes
 * - `radius_km`: technical encompassing radius (hidden in UI, keeps lead matching working)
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
