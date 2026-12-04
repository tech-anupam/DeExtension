export interface StoreInfo {
  store: "chrome" | "firefox" | "edge" | "opera" | "unknown";
  id: string;
  downloadUrl: string;
  storeUrl: string;
}

const CHROME_PATTERNS = [
  /chromewebstore\.google\.com\/detail\/[^/]*\/([a-z]{32})/i,
  /chrome\.google\.com\/webstore\/detail\/[^/]*\/([a-z]{32})/i,
  /^([a-z]{32})$/i,
];

const FIREFOX_PATTERNS = [
  /addons\.mozilla\.org\/[^/]*\/firefox\/addon\/([^/?#]+)/i,
  /addons\.mozilla\.org\/firefox\/addon\/([^/?#]+)/i,
];

const EDGE_PATTERNS = [
  /microsoftedge\.microsoft\.com\/addons\/detail\/[^/]*\/([a-z]{32})/i,
];

const OPERA_PATTERNS = [
  /addons\.opera\.com\/extensions\/details\/([^/?#]+)/i,
];

export function parseStoreUrl(
  input: string,
  options?: { os?: string; arch?: string; prodversion?: string }
): StoreInfo | null {
  const trimmed = input.trim();
  const os = options?.os || "win";
  const arch = options?.arch || "x86-64";
  const prodversion = options?.prodversion || "130.0.0.0";

  for (const p of CHROME_PATTERNS) {
    const m = trimmed.match(p);
    if (m) {
      return {
        store: "chrome",
        id: m[1],
        downloadUrl: `/api/fetch-extension?store=chrome&id=${encodeURIComponent(m[1])}&os=${encodeURIComponent(os)}&arch=${encodeURIComponent(arch)}&prodversion=${encodeURIComponent(prodversion)}`,
        storeUrl: `https://chromewebstore.google.com/detail/_/${m[1]}`,
      };
    }
  }

  for (const p of FIREFOX_PATTERNS) {
    const m = trimmed.match(p);
    if (m) {
      return {
        store: "firefox",
        id: m[1],
        downloadUrl: `/api/fetch-extension?store=firefox&id=${encodeURIComponent(m[1])}`,
        storeUrl: `https://addons.mozilla.org/firefox/addon/${m[1]}/`,
      };
    }
  }

  for (const p of EDGE_PATTERNS) {
    const m = trimmed.match(p);
    if (m) {
      return {
        store: "edge",
        id: m[1],
        downloadUrl: `/api/fetch-extension?store=edge&id=${encodeURIComponent(m[1])}`,
        storeUrl: `https://microsoftedge.microsoft.com/addons/detail/_/${m[1]}`,
      };
    }
  }

  for (const p of OPERA_PATTERNS) {
    const m = trimmed.match(p);
    if (m) {
      return {
        store: "opera",
        id: m[1],
        downloadUrl: `/api/fetch-extension?store=opera&id=${encodeURIComponent(m[1])}`,
        storeUrl: `https://addons.opera.com/extensions/details/${m[1]}/`,
      };
    }
  }

  return null;
}
