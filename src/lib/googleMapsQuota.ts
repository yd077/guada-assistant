/**
 * Tier 1 & Tier 2 Google Maps Platform quota defense helpers.
 */

export const GMP_QUOTA_EXCEEDED_EVENT = "gmp-quota-exceeded";

let installed = false;

export function notifyGoogleMapsQuotaExceeded(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
}

export function installGoogleMapsQuotaListeners(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  const win = window as Window & { gm_authFailure?: () => void };
  const prevAuthFailure = win.gm_authFailure;
  win.gm_authFailure = () => {
    prevAuthFailure?.();
    notifyGoogleMapsQuotaExceeded();
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(" ");
    if (msg.includes("OverQuotaMapError") || msg.includes("QuotaExceededError")) {
      notifyGoogleMapsQuotaExceeded();
    }
  };
}
