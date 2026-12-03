import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Reveal } from "@/components/site/Reveal";
import {
  Check,
  Loader2,
  MapPin,
  Minus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { COMMUNES_LIST, COMMUNE_BY_SLUG } from "@/data/communes";
import {
  GUADELOUPE_ISLANDS,
  ISLAND_BY_ID,
  buildZonePersistencePayload,
  parseSelectedCommunes,
  type IslandId,
} from "@/data/guadeloupeMap";
import {
  searchBanAddresses,
  searchLocalCommunes,
  type AddressSuggestion,
} from "@/services/geocoding";
import {
  GuadeloupeZoneMap,
  type LocatedAddressPin,
} from "@/components/dashboard/GuadeloupeZoneMap";

type Props = {
  artisanId: string;
  initialLat: number | null;
  initialLng: number | null;
  initialRadiusKm: number;
  initialAddress: string | null;
  onSaved?: () => void;
};

export function ArtisanZoneEditor({
  artisanId,
  initialLat,
  initialLng,
  initialAddress,
  onSaved,
}: Props) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    parseSelectedCommunes(initialAddress, initialLat, initialLng),
  );
  const [query, setQuery] = useState("");
  const [banResults, setBanResults] = useState<AddressSuggestion[]>([]);
  const [searchingBan, setSearchingBan] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [locatedAddress, setLocatedAddress] = useState<LocatedAddressPin | null>(null);
  const [saving, setSaving] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSelectedSlugs(parseSelectedCommunes(initialAddress, initialLat, initialLng));
  }, [artisanId, initialAddress, initialLat, initialLng]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const localResults = useMemo(() => searchLocalCommunes(query, 6), [query]);

  // Recherche BAN gouvernementale (gratuite) déclenchée après courte pause dès 3 caractères
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setBanResults([]);
      setSearchingBan(false);
      return;
    }

    let cancelled = false;
    setSearchingBan(true);

    const timer = setTimeout(async () => {
      const hits = await searchBanAddresses(trimmed, 5);
      if (!cancelled) {
        setBanResults(hits);
        setSearchingBan(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);

  const flashHighlight = (slug: string) => {
    setHighlightedSlug(slug);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedSlug((prev) => (prev === slug ? null : prev));
    }, 4500);
  };

  const handleToggleCommune = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const handleToggleIsland = (islandId: IslandId) => {
    const island = ISLAND_BY_ID[islandId];
    if (!island) return;
    setSelectedSlugs((prev) => {
      const prevSet = new Set(prev);
      const allSelected = island.communeSlugs.every((s) => prevSet.has(s));
      if (allSelected) {
        return prev.filter((s) => !island.communeSlugs.includes(s));
      }
      const next = new Set(prev);
      for (const s of island.communeSlugs) next.add(s);
      return Array.from(next);
    });
  };

  const handleSelectAll = () => {
    setSelectedSlugs(COMMUNES_LIST.map((c) => c.slug));
  };

  const handleClearAll = () => {
    setSelectedSlugs([]);
    setLocatedAddress(null);
    setHighlightedSlug(null);
  };

  const handlePickSuggestion = (item: AddressSuggestion) => {
    const alreadySelected = selectedSet.has(item.communeSlug);
    if (!alreadySelected) {
      setSelectedSlugs((prev) => [...prev, item.communeSlug]);
    }
    flashHighlight(item.communeSlug);

    if (item.source === "ban") {
      setLocatedAddress({
        label: item.label,
        communeSlug: item.communeSlug,
        communeName: item.communeName,
        lat: item.lat,
        lng: item.lng,
      });
    } else {
      setLocatedAddress(null);
    }

    setQuery("");
    setDropdownOpen(false);
    toast.success(
      alreadySelected
        ? `${item.communeName} localisée sur la carte`
        : `${item.communeName} ajoutée à votre zone`,
    );
  };

  const combinedSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const out: AddressSuggestion[] = [];
    for (const item of localResults) {
      seen.add(item.id);
      out.push(item);
    }
    for (const item of banResults) {
      if (!seen.has(item.id)) {
        out.push(item);
      }
    }
    return out;
  }, [localResults, banResults]);

  const handleSearchSubmit = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    if (combinedSuggestions.length > 0) {
      handlePickSuggestion(combinedSuggestions[0]);
      return;
    }

    setSearchingBan(true);
    const hits = await searchBanAddresses(trimmed, 1);
    setSearchingBan(false);
    if (hits.length > 0) {
      handlePickSuggestion(hits[0]);
    } else {
      toast.error("Aucune commune ou adresse trouvée en Guadeloupe.");
    }
  };

  const groupedSelection = useMemo(() => {
    return GUADELOUPE_ISLANDS.map((island) => ({
      island,
      communes: island.communeSlugs
        .filter((slug) => selectedSet.has(slug))
        .map((slug) => COMMUNE_BY_SLUG[slug])
        .filter(Boolean),
    })).filter((group) => group.communes.length > 0);
  }, [selectedSet]);

  const handleSave = async () => {
    const payload = buildZonePersistencePayload(selectedSlugs);
    if (!payload) {
      toast.error("Sélectionnez au moins une commune ou une île d'intervention");
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("artisans")
      .update(payload)
      .eq("id", artisanId);
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(
      `Zone enregistrée (${selectedSlugs.length} commune${selectedSlugs.length > 1 ? "s" : ""})`,
    );
    onSaved?.();
  };

  const allSelected = selectedSlugs.length === COMMUNES_LIST.length;

  return (
    <Reveal>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl">Ma zone d'intervention</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Localisez et sélectionnez directement vos communes ou vos îles sur la carte de Guadeloupe.
          </p>
        </div>
        <p className="text-sm font-semibold tabular-nums text-emerald">
          {selectedSlugs.length} / {COMMUNES_LIST.length} communes
        </p>
      </div>

      <div className="mt-4 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        {/* Barre de recherche : 32 communes locales + API BAN 971 */}
        <div ref={searchContainerRef} className="relative">
          <label
            htmlFor="zone-search-input"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            Rechercher une commune ou une adresse en Guadeloupe
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="zone-search-input"
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearchSubmit();
                  } else if (e.key === "Escape") {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="ex. Le Gosier, Deshaies, 12 rue Schœlcher Pointe-à-Pitre…"
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-9 text-sm outline-none transition focus:border-emerald"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setBanResults([]);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label="Effacer la recherche"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleSearchSubmit}
              disabled={searchingBan || !query.trim()}
              className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50"
            >
              {searchingBan ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
              Localiser
            </button>
          </div>

          {/* Liste de suggestions (communes locales + adresses BAN) */}
          {dropdownOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 z-20 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover shadow-lg">
              {combinedSuggestions.length === 0 && !searchingBan ? (
                <div className="px-4 py-3 text-xs text-muted-foreground">
                  Aucun résultat en Guadeloupe pour « {query.trim()} ».
                </div>
              ) : (
                <ul className="divide-y divide-border/60 py-1">
                  {combinedSuggestions.map((item) => {
                    const isSelected = selectedSet.has(item.communeSlug);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handlePickSuggestion(item)}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition hover:bg-muted/70"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {item.label}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.subtitle}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-xs font-medium ${
                              isSelected ? "text-emerald" : "text-muted-foreground"
                            }`}
                          >
                            {isSelected ? "Sélectionnée" : "+ Ajouter"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {searchingBan && (
                    <li className="flex items-center gap-2 px-3.5 py-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald" />
                      Recherche d'adresses BAN (971)…
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Sélection directe par île / territoire */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Sélection rapide par île
            </span>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={handleSelectAll}
                disabled={allSelected}
                className="font-medium text-emerald hover:underline disabled:cursor-default disabled:opacity-40"
              >
                Toute la Guadeloupe
              </button>
              {selectedSlugs.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                  Tout effacer
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {GUADELOUPE_ISLANDS.map((island) => {
              const count = island.communeSlugs.filter((s) => selectedSet.has(s)).length;
              const total = island.communeSlugs.length;
              const isAll = count === total;
              const isPartial = count > 0 && !isAll;

              return (
                <button
                  key={island.id}
                  type="button"
                  onClick={() => handleToggleIsland(island.id)}
                  aria-pressed={isAll}
                  className={`flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                    isAll
                      ? "border-emerald bg-emerald/10 text-emerald"
                      : isPartial
                        ? "border-emerald/50 bg-emerald/5 text-foreground"
                        : "border-border bg-background text-foreground hover:border-emerald/50 hover:bg-muted/40"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isAll
                          ? "border-emerald bg-emerald text-white"
                          : isPartial
                            ? "border-emerald bg-emerald/15 text-emerald"
                            : "border-muted-foreground/40 bg-background"
                      }`}
                    >
                      {isAll ? (
                        <Check className="h-3 w-3" />
                      ) : isPartial ? (
                        <Minus className="h-3 w-3" />
                      ) : null}
                    </span>
                    <span className="truncate">{island.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">
                    {count}/{total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Carte vectorielle interactive de la Guadeloupe */}
        <GuadeloupeZoneMap
          selectedSlugs={selectedSet}
          highlightedSlug={highlightedSlug}
          locatedAddress={locatedAddress}
          onToggleCommune={handleToggleCommune}
          onToggleIsland={handleToggleIsland}
          onClearLocatedAddress={() => setLocatedAddress(null)}
        />

        {/* Récapitulatif structuré des communes sélectionnées */}
        <div className="border-t border-border pt-4">
          {groupedSelection.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-4 text-center text-sm text-muted-foreground">
              Aucune zone sélectionnée. Cliquez sur une ou plusieurs communes sur la carte ou choisissez une île ci-dessus.
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Zones sélectionnées
              </p>
              <div className="space-y-2.5">
                {groupedSelection.map(({ island, communes }) => (
                  <div
                    key={island.id}
                    className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3"
                  >
                    <span className="w-32 shrink-0 text-xs font-semibold text-foreground">
                      {island.name}{" "}
                      <span className="font-normal tabular-nums text-muted-foreground">
                        ({communes.length})
                      </span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {communes.map((commune) => (
                        <button
                          key={commune.slug}
                          type="button"
                          onClick={() => handleToggleCommune(commune.slug)}
                          title={`Retirer ${commune.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald/25 bg-emerald/5 px-2 py-1 text-xs font-medium text-foreground transition hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                        >
                          <span>{commune.name}</span>
                          <X className="h-3 w-3 opacity-70" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action de sauvegarde */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-muted-foreground">
            Les demandes de chantier seront filtrées selon vos zones enregistrées.
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || selectedSlugs.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald px-6 py-3 text-sm font-medium text-emerald-foreground transition hover:bg-emerald/90 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Enregistrement…" : "Enregistrer ma zone"}
          </button>
        </div>
      </div>
    </Reveal>
  );
}
