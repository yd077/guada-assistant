import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const searchBanAddressesFn = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        query: z.string().trim().min(2).max(200),
        limit: z.number().int().min(1).max(10).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { searchBanGuadeloupe } = await import("@/services/geocoding.server");
    try {
      const hits = await searchBanGuadeloupe(data.query, data.limit ?? 6);
      return { ok: true as const, hits };
    } catch (e) {
      return {
        ok: false as const,
        hits: [],
        message: e instanceof Error ? e.message : "Recherche BAN indisponible",
      };
    }
  });
