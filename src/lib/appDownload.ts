/** One place for the App Store link and for deciding where a "Download" tap should go. */
export const APP_STORE_URL = "https://apps.apple.com/app/marketlingo/id6758534066";
export const DOWNLOAD_PATH = "/download";

export type VisitorDevice = "ios" | "android" | "other";

type DeviceHints = { userAgent?: string; maxTouchPoints?: number; platform?: string };

/** iPhones and iPads get the App Store, Android gets an honest "not yet", everything else gets the QR code. */
export function detectDevice(hints: DeviceHints = readHints()): VisitorDevice {
  const ua = hints.userAgent ?? "";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  // iPadOS reports itself as a Mac; a Mac with a touch screen is an iPad.
  if (/macintosh/i.test(ua) && (hints.maxTouchPoints ?? 0) > 1) return "ios";
  return "other";
}

function readHints(): DeviceHints {
  if (typeof navigator === "undefined") return {};
  return { userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, platform: navigator.platform };
}

/** iPhone visitors go straight to the App Store; others land on the download page with its QR code. */
export function downloadHref(device: VisitorDevice = detectDevice()): string {
  return device === "ios" ? APP_STORE_URL : DOWNLOAD_PATH;
}

/** The advent calendar card is shown on the website only while the in-app calendar runs (Dec 12-24). */
export function adventIsLive(now: Date = new Date()): boolean {
  const start = new Date(2026, 11, 12);
  const end = new Date(2026, 11, 25);
  return now >= start && now < end;
}
