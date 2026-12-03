import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const geocodeQuery = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ query: z.string().trim().min(2).max(200) }).parse(data))
  .handler(async ({ data }) => {
    const { googleGeocode, GeocodeQuotaError } = await import("@/services/geocoding.server");
    try {
      const hit = await googleGeocode(data.query);
      return { ok: true as const, hit, quotaExceeded: false as const };
    } catch (e) {
      if (e instanceof GeocodeQuotaError) {
        return {
          ok: false as const,
          hit: null,
          quotaExceeded: true as const,
          message: e.message,
        };
      }
      return {
        ok: false as const,
        hit: null,
        quotaExceeded: false as const,
        message: e instanceof Error ? e.message : "Géocodage indisponible",
      };
    }
  });
