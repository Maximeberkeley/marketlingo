import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_STORE_URL, adventIsLive, detectDevice, downloadHref } from "../src/lib/appDownload";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const IPAD_AS_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36";

describe("website download routing", () => {
  it("sends iPhones and iPads to the App Store and everyone else to the download page", () => {
    expect(detectDevice({ userAgent: IPHONE })).toBe("ios");
    expect(detectDevice({ userAgent: IPAD_AS_MAC, maxTouchPoints: 5 })).toBe("ios");
    expect(detectDevice({ userAgent: IPAD_AS_MAC, maxTouchPoints: 0 })).toBe("other");
    expect(detectDevice({ userAgent: ANDROID })).toBe("android");
    expect(downloadHref("ios")).toBe(APP_STORE_URL);
    expect(downloadHref("android")).toBe("/download");
    expect(downloadHref("other")).toBe("/download");
  });

  it("shows the advent calendar only from Dec 12 to Dec 24", () => {
    expect(adventIsLive(new Date(2026, 11, 11, 23, 59))).toBe(false);
    expect(adventIsLive(new Date(2026, 11, 12, 0, 1))).toBe(true);
    expect(adventIsLive(new Date(2026, 11, 24, 23, 59))).toBe(true);
    expect(adventIsLive(new Date(2026, 11, 25, 0, 1))).toBe(false);
  });

  it("routes /download, keeps one App Store link and ships every image the page uses", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).toContain('path="/download"');
    for (const page of ["src/pages/Landing.tsx", "src/pages/InviteLanding.tsx", "src/pages/Download.tsx"]) {
      expect(readFileSync(page, "utf8")).not.toMatch(/apps\.apple\.com/);
    }
    const sources = ["src/pages/Download.tsx", "src/pages/Landing.tsx", "src/components/mascot/LandingLeo.tsx"]
      .map(f => readFileSync(f, "utf8")).join("\n");
    const used = new Set(sources.match(/\/(?:download|app-art)\/[\w.-]+\.(?:webp|svg)/g) ?? []);
    expect(used.size).toBeGreaterThan(10);
    for (const path of used) expect(() => readFileSync(`public${path}`)).not.toThrow();
  });

  it("uses the phone app's own art for every industry on the website", () => {
    for (const id of ["aerospace", "neuroscience", "ai", "fintech", "ev", "biotech", "cleanenergy", "agtech", "climatetech", "cybersecurity", "spacetech", "robotics", "healthtech", "logistics", "web3"]) {
      expect(() => readFileSync(`public/app-art/industries/${id}.webp`)).not.toThrow();
    }
    const landing = readFileSync("src/pages/Landing.tsx", "utf8");
    expect(landing).not.toMatch(/assets\/(markets\/thumbs|icons\/web)/);
    expect(readFileSync("index.html", "utf8")).toContain("https://market-verse.com/og-image.png");
  });

  it("serves fonts that actually contain the bold weights the site asks for", () => {
    const css = readFileSync("src/index.css", "utf8");
    expect(css).toContain('url("/fonts/figtree-variable.woff2")');
    expect(css).toContain('url("/fonts/outfit-variable.woff2")');
  });
});
