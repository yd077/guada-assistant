import { useMemo, useState } from "react";
import {
  MAP_COMMUNE_FEATURES,
  MAP_VIEWBOX,
  TEN_KM_IN_PX,
  projectLatLng,
  type MapCommuneFeature,
} from "@/data/guadeloupeMap";

type Props = {
  selectedSlugs: Set<string>;
  onToggleCommune: (slug: string) => void;
};

const LAT_GRID = [
  { lat: 16.5, label: "16°30′N" },
  { lat: 16.25, label: "16°15′N" },
  { lat: 16.0, label: "16°00′N" },
];

const LNG_GRID = [
  { lng: -61.75, label: "61°45′O" },
  { lng: -61.5, label: "61°30′O" },
  { lng: -61.25, label: "61°15′O" },
  { lng: -61.0, label: "61°00′O" },
];

export function GuadeloupeZoneMap({ selectedSlugs, onToggleCommune }: Props) {
  const [hovered, setHovered] = useState<MapCommuneFeature | null>(null);

  const graticule = useMemo(() => {
    const horizontals = LAT_GRID.map((item) => ({
      ...item,
      y: projectLatLng(item.lat, -61.5).y,
    }));
    const verticals = LNG_GRID.map((item) => ({
      ...item,
      x: projectLatLng(16.2, item.lng).x,
    }));
    return { horizontals, verticals };
  }, []);

  // Affiche le polygone survolé au-dessus des autres pour un contour parfaitement net
  const orderedFeatures = useMemo(() => {
    if (!hovered) return MAP_COMMUNE_FEATURES;
    return [
      ...MAP_COMMUNE_FEATURES.filter((f) => f.slug !== hovered.slug),
      hovered,
    ];
  }, [hovered]);

  return (
    <div className="select-none overflow-hidden rounded-xl border border-border bg-[#dfedf2]">
      {/* Barre cartographique supérieure (info commune survolée + légende sobre) */}
      <div className="flex min-h-[40px] flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-4 py-2 text-xs">
        <div className="flex items-center gap-2 text-foreground">
          {hovered ? (
            <>
              <span
                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs border ${
                  selectedSlugs.has(hovered.slug)
                    ? "border-emerald bg-emerald"
                    : "border-slate-400 bg-[#f6f6ef]"
                }`}
              />
              <span className="font-semibold">{hovered.name}</span>
              <span className="text-muted-foreground">
                · {hovered.islandName} —{" "}
                {selectedSlugs.has(hovered.slug)
                  ? "Sélectionnée (cliquer pour retirer)"
                  : "Cliquer pour sélectionner"}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">
              Cliquez directement sur chaque commune de la carte pour définir votre zone d'intervention.
            </span>
          )}
        </div>

        <div className="hidden items-center gap-4 text-[11px] text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[3px] border border-[#8da39b] bg-[#f7f7f1]" />
            Commune disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-[3px] border border-[#14523d] bg-[#1d6f54]" />
            Zone sélectionnée
          </span>
        </div>
      </div>

      {/* Canevas SVG cartographique officiel (32 communes IGN 971) */}
      <div className="w-full p-2 sm:p-3">
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          role="img"
          aria-label="Carte administrative interactive des 32 communes de la Guadeloupe"
          className="mx-auto block h-auto w-full max-w-[860px]"
        >
          <defs>
            {/* Dégradé maritime réaliste (mer des Caraïbes / océan Atlantique) */}
            <radialGradient id="gpSeaGradient" cx="44%" cy="46%" r="65%">
              <stop offset="0%" stopColor="#e8f4f7" />
              <stop offset="55%" stopColor="#d9ebf1" />
              <stop offset="100%" stopColor="#c8dfe8" />
            </radialGradient>

            {/* Ombre douce sous l'archipel pour détacher les terres de l'océan */}
            <filter id="gpLandShadow" x="-6%" y="-6%" width="114%" height="114%">
              <feDropShadow
                dx="0"
                dy="2.5"
                stdDeviation="3"
                floodColor="#1e3a4c"
                floodOpacity="0.16"
              />
            </filter>
          </defs>

          {/* Fond océanique */}
          <rect
            x="0"
            y="0"
            width={MAP_VIEWBOX.width}
            height={MAP_VIEWBOX.height}
            rx="8"
            fill="url(#gpSeaGradient)"
          />

          {/* Quadrillage géographique discret (latitude / longitude) */}
          <g className="pointer-events-none" stroke="#8db1c2" strokeOpacity="0.28" strokeWidth="0.75">
            {graticule.horizontals.map((h) => (
              <g key={h.label}>
                <line x1="0" y1={h.y} x2={MAP_VIEWBOX.width} y2={h.y} strokeDasharray="3 4" />
                <text
                  x="10"
                  y={h.y - 4}
                  fontSize="8.5"
                  fill="#5a7d8f"
                  fillOpacity="0.75"
                  stroke="none"
                  className="font-mono"
                >
                  {h.label}
                </text>
              </g>
            ))}
            {graticule.verticals.map((v) => (
              <g key={v.label}>
                <line x1={v.x} y1="0" x2={v.x} y2={MAP_VIEWBOX.height} strokeDasharray="3 4" />
                <text
                  x={v.x + 4}
                  y="15"
                  fontSize="8.5"
                  fill="#5a7d8f"
                  fillOpacity="0.75"
                  stroke="none"
                  className="font-mono"
                >
                  {v.label}
                </text>
              </g>
            ))}
          </g>

          {/* Repères maritimes discrets */}
          <g
            className="pointer-events-none select-none font-serif italic"
            fill="#4c7488"
            fillOpacity="0.52"
          >
            <text x="64" y="646" fontSize="13" letterSpacing="0.08em">
              Mer des Caraïbes
            </text>
            <text x="618" y="88" fontSize="13" letterSpacing="0.08em">
              Océan Atlantique
            </text>
            <text x="314" y="576" fontSize="9.5" letterSpacing="0.05em" fillOpacity="0.45">
              Canal des Saintes
            </text>
          </g>

          {/* Halo bathymétrique côtier très subtil autour de l'archipel */}
          <g className="pointer-events-none">
            {MAP_COMMUNE_FEATURES.map((f) => (
              <path
                key={`shelf-${f.slug}`}
                d={f.path}
                fill="#b8d9e3"
                stroke="#b8d9e3"
                strokeWidth="9"
                strokeLinejoin="round"
                opacity="0.5"
              />
            ))}
          </g>

          {/* 32 territoires communaux officiels (cliquables) */}
          <g filter="url(#gpLandShadow)">
            {orderedFeatures.map((feature) => {
              const isSelected = selectedSlugs.has(feature.slug);
              const isHovered = hovered?.slug === feature.slug;

              const fill = isSelected
                ? isHovered
                  ? "#175e46"
                  : "#1d6f54"
                : isHovered
                  ? "#dfefe6"
                  : "#f7f7f1";

              const stroke = isSelected
                ? "#ffffff"
                : isHovered
                  ? "#1d6f54"
                  : "#8fa39b";

              const strokeWidth = isHovered ? 1.8 : isSelected ? 1.3 : 1.05;

              return (
                <path
                  key={feature.slug}
                  d={feature.path}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  onClick={() => onToggleCommune(feature.slug)}
                  onMouseEnter={() => setHovered(feature)}
                  onMouseLeave={() =>
                    setHovered((prev) => (prev?.slug === feature.slug ? null : prev))
                  }
                  onFocus={() => setHovered(feature)}
                  onBlur={() =>
                    setHovered((prev) => (prev?.slug === feature.slug ? null : prev))
                  }
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${feature.name} (${feature.islandName}) — ${
                    isSelected ? "sélectionnée" : "non sélectionnée"
                  }`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleCommune(feature.slug);
                    }
                  }}
                  className="cursor-pointer outline-none transition-colors duration-150"
                />
              );
            })}
          </g>

          {/* Zones de clic élargies invisibles sur les petites communes pour confort tactile */}
          <g>
            {MAP_COMMUNE_FEATURES.filter((f) => f.area < 650).map((feature) => (
              <circle
                key={`hit-${feature.slug}`}
                cx={feature.cx}
                cy={feature.cy}
                r={15}
                fill="transparent"
                onClick={() => onToggleCommune(feature.slug)}
                onMouseEnter={() => setHovered(feature)}
                onMouseLeave={() =>
                  setHovered((prev) => (prev?.slug === feature.slug ? null : prev))
                }
                className="cursor-pointer"
              />
            ))}
          </g>

          {/* Étiquettes cartographiques et filets de rappel pour les 32 communes */}
          <g>
            {MAP_COMMUNE_FEATURES.map((feature) => {
              const isSelected = selectedSlugs.has(feature.slug);
              const isHovered = hovered?.slug === feature.slug;
              const { label } = feature;

              const textFill = label.inside
                ? isSelected
                  ? "#ffffff"
                  : isHovered
                    ? "#0f3d2e"
                    : "#243732"
                : isSelected
                  ? "#14523d"
                  : isHovered
                    ? "#0f172a"
                    : "#27404d";

              const haloStroke = label.inside
                ? isSelected
                  ? "#1d6f54"
                  : "#f7f7f1"
                : "#dcebf1";

              const lineHeight = 10.5;
              const startY =
                label.lines.length > 1
                  ? label.y - ((label.lines.length - 1) * lineHeight) / 2
                  : label.y;

              return (
                <g
                  key={`label-${feature.slug}`}
                  onClick={() => onToggleCommune(feature.slug)}
                  onMouseEnter={() => setHovered(feature)}
                  onMouseLeave={() =>
                    setHovered((prev) => (prev?.slug === feature.slug ? null : prev))
                  }
                  className="cursor-pointer"
                >
                  {/* Filet de rappel fin pour les communes côtières/compactes */}
                  {label.pointerTo && (
                    <>
                      <line
                        x1={
                          label.anchor === "end"
                            ? label.x + 4
                            : label.anchor === "start"
                              ? label.x - 4
                              : label.x
                        }
                        y1={
                          label.anchor === "middle"
                            ? label.y > label.pointerTo[1]
                              ? label.y - 10
                              : label.y + 4
                            : label.y - 3
                        }
                        x2={label.pointerTo[0]}
                        y2={label.pointerTo[1]}
                        stroke={isSelected ? "#1d6f54" : "#5e7d8c"}
                        strokeWidth={isSelected || isHovered ? 1.15 : 0.85}
                        strokeOpacity={isSelected || isHovered ? 0.9 : 0.65}
                      />
                      <circle
                        cx={label.pointerTo[0]}
                        cy={label.pointerTo[1]}
                        r={isSelected ? 2.6 : 2}
                        fill={isSelected ? "#ffffff" : "#4b6978"}
                        stroke={isSelected ? "#14523d" : "none"}
                        strokeWidth={isSelected ? 1 : 0}
                      />
                    </>
                  )}

                  {/* Nom de la commune */}
                  <text
                    x={label.x}
                    y={startY}
                    textAnchor={label.anchor}
                    fontSize={isHovered ? 10.2 : 9.4}
                    fontWeight={isSelected || isHovered ? 700 : 600}
                    fill={textFill}
                    stroke={haloStroke}
                    strokeWidth={label.inside ? 2.6 : 3.2}
                    strokeLinejoin="round"
                    style={{ paintOrder: "stroke" }}
                    className="select-none font-sans tracking-[-0.01em]"
                  >
                    {label.lines.map((line, i) => (
                      <tspan
                        key={`${feature.slug}-l${i}`}
                        x={label.x}
                        dy={i === 0 ? 0 : lineHeight}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Rose des vents minimaliste (Nord) */}
          <g className="pointer-events-none select-none" transform="translate(834, 62)">
            <circle cx="0" cy="0" r="17" fill="#ffffff" fillOpacity="0.6" stroke="#8db1c2" strokeWidth="0.9" />
            <polygon points="0,-11 3.5,2 0,-1 -3.5,2" fill="#1e3a4c" />
            <polygon points="0,11 3.5,2 0,-1 -3.5,2" fill="#90aebe" />
            <text
              x="0"
              y="-19.5"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#335568"
              className="font-sans"
            >
              N
            </text>
          </g>

          {/* Échelle kilométrique exacte (0 — 10 — 20 km) */}
          <g
            className="pointer-events-none select-none"
            transform={`translate(${MAP_VIEWBOX.width - TEN_KM_IN_PX * 2 - 28}, ${MAP_VIEWBOX.height - 28})`}
          >
            <rect
              x="0"
              y="0"
              width={TEN_KM_IN_PX}
              height="4.5"
              fill="#2c4b5c"
              stroke="#2c4b5c"
              strokeWidth="0.7"
            />
            <rect
              x={TEN_KM_IN_PX}
              y="0"
              width={TEN_KM_IN_PX}
              height="4.5"
              fill="#ffffff"
              fillOpacity="0.85"
              stroke="#2c4b5c"
              strokeWidth="0.7"
            />
            <text x="0" y="-4" fontSize="8.5" fill="#335568" className="font-mono">
              0
            </text>
            <text
              x={TEN_KM_IN_PX}
              y="-4"
              textAnchor="middle"
              fontSize="8.5"
              fill="#335568"
              className="font-mono"
            >
              10
            </text>
            <text
              x={TEN_KM_IN_PX * 2}
              y="-4"
              textAnchor="end"
              fontSize="8.5"
              fill="#335568"
              className="font-mono"
            >
              20 km
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
