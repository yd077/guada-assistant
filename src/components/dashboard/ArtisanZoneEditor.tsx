import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Reveal } from "@/components/site/Reveal";
import { Check, Loader2, Minus, Save, Trash2, X } from "lucide-react";
import { COMMUNES_LIST, COMMUNE_BY_SLUG } from "@/data/communes";
import {
  GUADELOUPE_ISLANDS,
  ISLAND_BY_ID,
  buildZonePersistencePayload,
  parseSelectedCommunes,
  type IslandId,
} from "@/data/guadeloupeMap";
import { GuadeloupeZoneMap } from "@/components/dashboard/GuadeloupeZoneMap";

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
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedSlugs(parseSelectedCommunes(initialAddress, initialLat, initialLng));
  }, [artisanId, initialAddress, initialLat, initialLng]);

  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);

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
            Sélectionnez directement vos communes sur la carte ou choisissez une île complète.
          </p>
        </div>
        <p className="text-sm font-semibold tabular-nums text-emerald">
          {selectedSlugs.length} / {COMMUNES_LIST.length} communes
        </p>
      </div>

      <div className="mt-4 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        {/* Sélection rapide par île / territoire */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Sélection par île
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

        {/* Carte administrative interactive des 32 communes de Guadeloupe */}
        <GuadeloupeZoneMap
          selectedSlugs={selectedSet}
          onToggleCommune={handleToggleCommune}
        />

        {/* Récapitulatif des communes sélectionnées */}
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
