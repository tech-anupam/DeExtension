export interface PermissionDetail {
  name: string;
  risk: "high" | "medium" | "low";
  description: string;
}

export const PERMISSION_DETAILS: Record<string, PermissionDetail> = {
  "<all_urls>": {
    name: "Full Web Access (<all_urls>)",
    risk: "high",
    description: "Can intercept, read, and manipulate network traffic and page content on every visited website.",
  },
  "*://*/*": {
    name: "Universal HTTP/HTTPS Access",
    risk: "high",
    description: "Can access all HTTP and HTTPS websites to inject scripts or inspect network data.",
  },
  "webRequest": {
    name: "Web Request Observer",
    risk: "medium",
    description: "Observes HTTP/HTTPS requests made by the browser. Can monitor headers, URLs, and timing.",
  },
  "webRequestBlocking": {
    name: "Web Request Blocker / Modifier",
    risk: "high",
    description: "Can intercept, block, redirect, or alter network requests and modify HTTP response headers.",
  },
  "declarativeNetRequest": {
    name: "Declarative Net Request",
    risk: "medium",
    description: "Blocks or modifies network requests using declarative privacy-preserving rules.",
  },
  "declarativeNetRequestWithHostAccess": {
    name: "Declarative Net Request with Host Access",
    risk: "high",
    description: "Blocks or modifies network requests and can inspect requests on specified host domains.",
  },
  "cookies": {
    name: "Cookie Management",
    risk: "high",
    description: "Can read, write, and delete session cookies, authentication tokens, and tracking IDs.",
  },
  "storage": {
    name: "Local Storage API",
    risk: "low",
    description: "Can store user preferences and extension data in chrome.storage without direct page access.",
  },
  "unlimitedStorage": {
    name: "Unlimited Storage",
    risk: "low",
    description: "Provides unrestricted client-side storage quota for local database caches.",
  },
  "tabs": {
    name: "Tab Navigation & URL Access",
    risk: "medium",
    description: "Can see the titles, URLs, and favicon icons of all active and background tabs.",
  },
  "activeTab": {
    name: "Active Tab Temporary Access",
    risk: "low",
    description: "Grants temporary access to the active tab only after the user explicitly clicks the extension.",
  },
  "scripting": {
    name: "Arbitrary Script Injection",
    risk: "high",
    description: "Can inject JavaScript code and CSS stylesheets into web pages programmatically at runtime.",
  },
  "nativeMessaging": {
    name: "Native OS Application Bridge",
    risk: "high",
    description: "Communicates directly with native binaries and local software running on the host OS.",
  },
  "management": {
    name: "Extension & App Management",
    risk: "high",
    description: "Can inspect, enable, disable, or uninstall other browser extensions and web apps.",
  },
  "privacy": {
    name: "Browser Privacy Preferences",
    risk: "medium",
    description: "Can view and alter browser privacy controls like WebRTC IP leakage and third-party cookies.",
  },
  "proxy": {
    name: "Network Proxy Configuration",
    risk: "high",
    description: "Can reroute browser web traffic through custom remote or local proxy servers.",
  },
  "history": {
    name: "Browsing History Access",
    risk: "high",
    description: "Can read, search, and delete the user's complete browser navigation history.",
  },
  "bookmarks": {
    name: "Bookmark Management",
    risk: "low",
    description: "Can read, organize, create, and delete browser bookmark links and folders.",
  },
  "downloads": {
    name: "Download Manager Access",
    risk: "medium",
    description: "Can initiate, pause, cancel, and inspect file downloads and open downloaded files.",
  },
  "downloads.open": {
    name: "Open Downloaded Files",
    risk: "high",
    description: "Can automatically launch or execute downloaded files on the host computer.",
  },
  "geolocation": {
    name: "Precise Geographic Location",
    risk: "medium",
    description: "Can access the physical GPS coordinates and approximate location of the user.",
  },
  "notifications": {
    name: "Desktop Notifications",
    risk: "low",
    description: "Can display system desktop alert bubbles and push banners.",
  },
  "alarms": {
    name: "Background Timer Alarms",
    risk: "low",
    description: "Schedules periodic background service worker execution.",
  },
  "contextMenus": {
    name: "Right-Click Context Menu",
    risk: "low",
    description: "Adds custom menu items when the user right-clicks on pages, links, or images.",
  },
  "webNavigation": {
    name: "Web Navigation Observer",
    risk: "medium",
    description: "Receives lifecycle notifications about the status of navigation requests in real-time.",
  },
  "clipboardRead": {
    name: "Read Clipboard Contents",
    risk: "high",
    description: "Can read sensitive passwords, text, and copied data from the system clipboard.",
  },
  "clipboardWrite": {
    name: "Write to Clipboard",
    risk: "low",
    description: "Can write text and data to the system clipboard.",
  },
  "debugger": {
    name: "Chrome DevTools Protocol Access",
    risk: "high",
    description: "Can attach the Chrome DevTools Protocol to inspect and instrument running processes.",
  },
};

export function getPermissionInfo(perm: string): PermissionDetail {
  if (PERMISSION_DETAILS[perm]) return PERMISSION_DETAILS[perm];
  if (perm.includes("://") || perm.startsWith("http")) {
    return {
      name: `Host Permission (${perm})`,
      risk: "high",
      description: `Allows injecting scripts and accessing data on matching websites (${perm}).`,
    };
  }
  return {
    name: perm,
    risk: "low",
    description: `Standard browser extension capability: ${perm}`,
  };
}
