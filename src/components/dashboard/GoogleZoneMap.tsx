import { useEffect, useRef, useState, type ComponentProps } from "react";
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Circle,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { AlertTriangle, Loader2 } from "lucide-react";
import { GMP_ATTRIBUTION_IDS, getGoogleMapsApiKey } from "@/lib/googleMaps";
import { notifyGoogleMapsQuotaExceeded } from "@/lib/googleMapsQuota";

type LatLngLiteral = { lat: number; lng: number };
type MarkerDragEvent = Parameters<
  NonNullable<ComponentProps<typeof AdvancedMarker>["onDragEnd"]>
>[0];

type Props = {
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  onPick?: (lat: number, lng: number) => void;
};

const GUADELOUPE_CENTER: LatLngLiteral = { lat: 16.25, lng: -61.55 };

/**
 * Adjusts the Google Map viewport smoothly to encompass the intervention circle
 * whenever the artisan's base position or radius changes.
 */
function ZoneCameraController({
  lat,
  lng,
  radiusKm,
}: {
  lat: number | null;
  lng: number | null;
  radiusKm: number;
}) {
  const map = useMap();
  const hasFittedOnce = useRef(false);

  useEffect(() => {
    if (!map) return;

    if (lat == null || lng == null) {
      if (!hasFittedOnce.current) {
        map.setCenter(GUADELOUPE_CENTER);
        map.setZoom(10);
      }
      return;
    }

    hasFittedOnce.current = true;
    const clampedRadius = Math.max(1, radiusKm);
    const latDelta = clampedRadius / 111.32;
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const lngDelta = clampedRadius / (111.32 * cosLat);

    map.fitBounds(
      {
        north: lat + latDelta,
        south: lat - latDelta,
        east: lng + lngDelta,
        west: lng - lngDelta,
      },
      28,
    );
  }, [map, lat, lng, radiusKm]);

  return null;
}

function MapStatusOverlay() {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      notifyGoogleMapsQuotaExceeded();
    }
  }, [status]);

  if (status === APILoadingStatus.LOADED) return null;

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-soft/95 p-6 text-center">
        <AlertTriangle className="h-6 w-6 text-amber-600" />
        <p className="text-sm font-medium text-foreground">
          Impossible de charger la carte Google Maps
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Vérifiez votre connexion réseau, les restrictions de domaine ou le quota Google Maps Platform.
        </p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-soft">
      <Loader2 className="h-5 w-5 animate-spin text-emerald" />
    </div>
  );
}

export function GoogleZoneMap({ lat, lng, radiusKm, onPick }: Props) {
  const [mounted, setMounted] = useState(false);
  const apiKey = getGoogleMapsApiKey();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="relative flex h-72 w-full items-center justify-center bg-soft sm:h-80">
        <Loader2 className="h-5 w-5 animate-spin text-emerald" />
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div className="relative flex h-72 w-full flex-col items-center justify-center gap-2 bg-soft p-6 text-center sm:h-80">
        <AlertTriangle className="h-6 w-6 text-amber-600" />
        <p className="text-sm font-medium text-foreground">
          Clé Google Maps non configurée
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Configurez la variable d'environnement <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> pour afficher la carte interactive.
        </p>
      </div>
    );
  }

  const position: LatLngLiteral | null =
    lat != null && lng != null ? { lat, lng } : null;

  const handleMapClick = (event: MapMouseEvent) => {
    const clicked = event.detail.latLng;
    if (clicked && onPick) {
      onPick(clicked.lat, clicked.lng);
    }
  };

  const handleMarkerDragEnd = (event: MarkerDragEvent) => {
    const dragged = event.latLng;
    if (dragged && onPick) {
      onPick(dragged.lat(), dragged.lng());
    }
  };

  return (
    <div className="relative h-72 w-full sm:h-80">
      <APIProvider
        apiKey={apiKey}
        libraries={["marker"]}
        language="fr"
        region="GP"
        onError={(err) => {
          console.error("[GoogleZoneMap] APIProvider error:", err);
        }}
      >
        <GoogleMap
          style={{ width: "100%", height: "100%" }}
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={[...GMP_ATTRIBUTION_IDS]}
          defaultCenter={position ?? GUADELOUPE_CENTER}
          defaultZoom={position ? 11 : 10}
          gestureHandling="greedy"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
          onClick={handleMapClick}
        >
          <ZoneCameraController lat={lat} lng={lng} radiusKm={radiusKm} />

          {position && (
            <>
              <Circle
                center={position}
                radius={Math.max(1, radiusKm) * 1000}
                strokeColor="#0f5132"
                strokeOpacity={0.85}
                strokeWeight={2}
                fillColor="#10b981"
                fillOpacity={0.18}
                clickable={false}
              />
              <AdvancedMarker
                position={position}
                draggable={Boolean(onPick)}
                onDragEnd={handleMarkerDragEnd}
                title="Point de départ de votre zone d'intervention"
              >
                <Pin
                  background="#0f5132"
                  borderColor="#064e3b"
                  glyphColor="#ffffff"
                />
              </AdvancedMarker>
            </>
          )}
        </GoogleMap>
        <MapStatusOverlay />
      </APIProvider>
    </div>
  );
}
