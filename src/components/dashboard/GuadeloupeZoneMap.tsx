import { useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import {
  GUADELOUPE_ISLANDS,
  MAP_COMMUNE_NODES,
  MAP_VIEWBOX,
  buildSmoothPolygonPath,
  projectLatLng,
  type IslandId,
  type MapCommuneNode,
} from "@/data/guadeloupeMap";

export type LocatedAddressPin = {
  label: string;
  communeSlug: string;
  communeName: string;
  lat: number;
  lng: number;
};

type Props = {
  selectedSlugs: Set<string>;
  highlightedSlug: string | null;
  locatedAddress: LocatedAddressPin | null;
  onToggleCommune: (slug: string) => void;
  onToggleIsland: (islandId: IslandId) => void;
  onClearLocatedAddress?: () => void;
};

export function GuadeloupeZoneMap({
  selectedSlugs,
  highlightedSlug,
  locatedAddress,
  onToggleCommune,
  onToggleIsland,
  onClearLocatedAddress,
}: Props) {
  const [hoveredCommune, setHoveredCommune] = useState<MapCommuneNode | null>(null);
  const [hoveredIsland, setHoveredIsland] = useState<IslandId | null>(null);

  const islandPaths = useMemo(
    () =>
      GUADELOUPE_ISLANDS.map((island) => ({
        ...island,
        paths: island.polygons.map((poly) => buildSmoothPolygonPath(poly)),
        labelPos: projectLatLng(island.labelCoord[0], island.labelCoord[1]),
      })),
    [],
  );

  const addressPoint = useMemo(() => {
    if (!locatedAddress) return null;
    return projectLatLng(locatedAddress.lat, locatedAddress.lng);
  }, [locatedAddress]);

  const hoveredIslandInfo = useMemo(() => {
    if (!hoveredIsland) return null;
    const info = GUADELOUPE_ISLANDS.find((i) => i.id === hoveredIsland);
    if (!info) return null;
    const count = info.communeSlugs.filter((s) => selectedSlugs.has(s)).length;
    return {
      name: info.name,
      count,
      total: info.communeSlugs.length,
    };
  }, [hoveredIsland, selectedSlugs]);

  return (
    <div className="relative select-none overflow-hidden rounded-xl border border-border bg-[#eef5f6]">
      {/* Barre d'information discrète au survol (sans surcharger la carte) */}
      <div className="flex min-h-[38px] flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-background/85 px-3.5 py-1.5 text-xs backdrop-blur-xs">
        <div className="flex items-center gap-2 text-foreground">
          {hoveredCommune ? (
            <>
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  selectedSlugs.has(hoveredCommune.slug)
                    ? "bg-emerald"
                    : "border border-slate-500 bg-white"
                }`}
              />
              <span className="font-semibold">{hoveredCommune.name}</span>
              <span className="text-muted-foreground">
                · {hoveredCommune.islandName} —{" "}
                {selectedSlugs.has(hoveredCommune.slug)
                  ? "Sélectionnée (cliquer pour retirer)"
                  : "Cliquer pour ajouter"}
              </span>
            </>
          ) : hoveredIslandInfo ? (
            <>
              <span className="font-semibold">{hoveredIslandInfo.name}</span>
              <span className="tabular-nums text-muted-foreground">
                · {hoveredIslandInfo.count}/{hoveredIslandInfo.total} communes —{" "}
                {hoveredIslandInfo.count === hoveredIslandInfo.total
                  ? "Cliquer pour désélectionner l'île"
                  : "Cliquer pour sélectionner toute l'île"}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">
              Cliquez sur une commune ou sur une île pour définir vos zones d'intervention.
            </span>
          )}
        </div>

        {/* Légende minimaliste */}
        <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-slate-500 bg-white" />
            Disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald" />
            Sélectionnée
          </span>
        </div>
      </div>

      {/* Carte vectorielle de l'archipel guadeloupéen */}
      <div className="w-full p-2 sm:p-4">
        <svg
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          role="img"
          aria-label="Carte interactive des 32 communes et 5 îles de la Guadeloupe"
          className="mx-auto block h-auto w-full max-w-[780px]"
        >
          {/* Silhouettes des 5 îles */}
          <g>
            {islandPaths.map((island) => {
              const selectedCount = island.communeSlugs.filter((s) =>
                selectedSlugs.has(s),
              ).length;
              const isAllSelected = selectedCount === island.communeSlugs.length;
              const isPartial = selectedCount > 0 && !isAllSelected;
              const isHovered = hoveredIsland === island.id && !hoveredCommune;

              const fill = isAllSelected
                ? "#d4ecdf"
                : isPartial
                  ? "#e7f4ed"
                  : isHovered
                    ? "#f3f8f5"
                    : "#fbfcfa";

              const stroke = isAllSelected
                ? "#1f6f54"
                : isPartial
                  ? "#5da489"
                  : isHovered
                    ? "#4a8b73"
                    : "#b6c5c1";

              return (
                <g
                  key={island.id}
                  onClick={() => onToggleIsland(island.id)}
                  onMouseEnter={() => setHoveredIsland(island.id)}
                  onMouseLeave={() =>
                    setHoveredIsland((prev) => (prev === island.id ? null : prev))
                  }
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${island.name} (${selectedCount} sur ${island.communeSlugs.length} communes sélectionnées)`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleIsland(island.id);
                    }
                  }}
                >
                  {island.paths.map((d, idx) => (
                    <path
                      key={`${island.id}-${idx}`}
                      d={d}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isAllSelected || isHovered ? 2 : 1.35}
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    />
                  ))}

                  {/* Nom discret de l'île */}
                  <text
                    x={island.labelPos.x}
                    y={island.labelPos.y}
                    textAnchor="middle"
                    className="pointer-events-none select-none font-sans uppercase tracking-[0.14em]"
                    fontSize={island.id === "basse-terre" || island.id === "grande-terre" ? 11 : 9.5}
                    fontWeight={700}
                    fill={isAllSelected || isPartial ? "#1f6f54" : "#64748b"}
                    fillOpacity={isAllSelected || isPartial ? 0.72 : 0.58}
                  >
                    {island.shortName}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Repère discret si une adresse précise a été localisée via BAN */}
          {addressPoint && locatedAddress && (
            <g className="pointer-events-none">
              <circle
                cx={addressPoint.x}
                cy={addressPoint.y}
                r={13}
                fill="#d97706"
                fillOpacity={0.18}
              />
              <circle
                cx={addressPoint.x}
                cy={addressPoint.y}
                r={4.5}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth={1.75}
              />
            </g>
          )}

          {/* 32 communes cliquables */}
          <g>
            {MAP_COMMUNE_NODES.map((node) => {
              const isSelected = selectedSlugs.has(node.slug);
              const isHovered = hoveredCommune?.slug === node.slug;
              const isHighlighted = highlightedSlug === node.slug;

              return (
                <g
                  key={node.slug}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCommune(node.slug);
                  }}
                  onMouseEnter={() => setHoveredCommune(node)}
                  onMouseLeave={() =>
                    setHoveredCommune((prev) => (prev?.slug === node.slug ? null : prev))
                  }
                  onFocus={() => setHoveredCommune(node)}
                  onBlur={() =>
                    setHoveredCommune((prev) => (prev?.slug === node.slug ? null : prev))
                  }
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${node.name} (${node.islandName}) — ${isSelected ? "sélectionnée" : "non sélectionnée"}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      onToggleCommune(node.slug);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {/* Zone de clic agrandie (invisible) pour confort souris et tactile */}
                  <circle cx={node.x} cy={node.y} r={15} fill="transparent" />

                  {/* Anneau de mise en évidence après une recherche */}
                  {isHighlighted && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={13}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth={2.5}
                    />
                  )}

                  {/* Anneau de survol */}
                  {isHovered && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={11}
                      fill={isSelected ? "#1d6f54" : "#334155"}
                      fillOpacity={0.14}
                    />
                  )}

                  {/* Marqueur de la commune */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isSelected ? 7.2 : isHovered ? 6.5 : 5.2}
                    fill={isSelected ? "#1d6f54" : "#ffffff"}
                    stroke={
                      isHighlighted
                        ? "#d97706"
                        : isSelected
                          ? "#ffffff"
                          : isHovered
                            ? "#1d6f54"
                            : "#475569"
                    }
                    strokeWidth={isSelected ? 2 : 1.75}
                  />

                  {/* Coche blanche à l'intérieur des communes sélectionnées */}
                  {isSelected && (
                    <path
                      d={`M ${node.x - 2.8} ${node.y + 0.2} L ${node.x - 0.8} ${node.y + 2.3} L ${node.x + 3.1} ${node.y - 2.2}`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={1.7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none"
                    />
                  )}

                  {/* Étiquette de la commune avec halo blanc net */}
                  <text
                    x={node.labelX}
                    y={node.labelY}
                    textAnchor={node.labelAnchor}
                    fontSize={isSelected || isHovered || isHighlighted ? 11.2 : 10.4}
                    fontWeight={isSelected || isHovered || isHighlighted ? 700 : 500}
                    fill={
                      isHighlighted
                        ? "#b45309"
                        : isSelected
                          ? "#14523d"
                          : isHovered
                            ? "#0f172a"
                            : "#334155"
                    }
                    stroke="#eef5f6"
                    strokeWidth={3.6}
                    strokeLinejoin="round"
                    style={{ paintOrder: "stroke" }}
                    className="select-none font-sans"
                  >
                    {node.displayLabel}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Bandeau adresse localisée (si recherche BAN) */}
      {locatedAddress && (
        <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-amber-50/90 px-3.5 py-2 text-xs text-amber-950">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span className="truncate">
              Adresse localisée : <strong>{locatedAddress.label}</strong> (commune de{" "}
              {locatedAddress.communeName})
            </span>
          </span>
          {onClearLocatedAddress && (
            <button
              type="button"
              onClick={onClearLocatedAddress}
              className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-amber-900 hover:bg-amber-100"
              aria-label="Effacer le repère d'adresse"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
