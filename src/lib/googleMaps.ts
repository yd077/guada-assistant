/**
 * Configuration helpers for Google Maps Platform in the browser.
 * API key is read strictly from environment variables (never hardcoded).
 */

export const GMP_ATTRIBUTION_IDS = ["gmp_mcp_codeassist_v1_aistudio"] as const;

export function getGoogleMapsApiKey(): string | undefined {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  return key && key.trim().length > 0 ? key.trim() : undefined;
}
