"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { parseExtension, type ParsedExtension } from "@/lib/crx-parser";
import { parseStoreUrl } from "@/lib/store-urls";
import AppBar from "@/components/AppBar";
import LandingView from "@/components/LandingView";
import ViewerView from "@/components/ViewerView";
import MarketplaceView from "@/components/MarketplaceView";
import Toast, { type ToastItem, type ToastVariant } from "@/components/Toast";
import LoadingOverlay from "@/components/LoadingOverlay";
import Footer from "@/components/Footer";

export interface RecentEntry {
  name: string;
  version: string;
  source: string;
  timestamp: number;
  url?: string;
}

export default function HomePage() {
  const [extension, setExtension] = useState<ParsedExtension | null>(null);
  const [activeTab, setActiveTab] = useState<"inspect" | "marketplace">("inspect");
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Unpacking extension…");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [recents, setRecents] = useState<RecentEntry[]>([]);
  const initializedUrlParam = useRef(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem("deext-recents");
      if (s) setRecents(JSON.parse(s));
    } catch {}
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?:
        | {
            title?: string;
            variant?: ToastVariant;
            icon?: string;
            duration?: number;
            actionLabel?: string;
            onAction?: () => void;
          }
        | ToastVariant
        | string
    ) => {
      const id = Math.random().toString(36).slice(2, 9);
      let variant: ToastVariant = "info";
      let title: string | undefined;
      let icon: string | undefined;
      let duration = 4500;
      let actionLabel: string | undefined;
      let onAction: (() => void) | undefined;

      if (typeof options === "string") {
        if (options === "error" || options === "success" || options === "warning" || options === "info") {
          variant = options as ToastVariant;
        } else {
          icon = options;
        }
      } else if (typeof options === "object") {
        variant = options.variant || "info";
        title = options.title;
        icon = options.icon;
        duration = options.duration || 4500;
        actionLabel = options.actionLabel;
        onAction = options.onAction;
      }

      setToasts((prev) => [
        ...prev.slice(-3),
        { id, message, variant, title, icon, duration, actionLabel, onAction },
      ]);
    },
    []
  );

  const addRecent = useCallback((ext: ParsedExtension, url?: string) => {
    const entry: RecentEntry = {
      name: ext.name,
      version: ext.version,
      source: ext.source,
      timestamp: Date.now(),
      url,
    };
    setRecents((prev) => {
      const updated = [entry, ...prev.filter((r) => r.name !== entry.name)].slice(0, 12);
      try {
        localStorage.setItem("deext-recents", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file) return;

      if (file.size === 0) {
        showToast("The selected file is empty (0 bytes). Please upload a valid package.", {
          title: "Empty File",
          variant: "error",
        });
        return;
      }

      if (file.size > 250 * 1024 * 1024) {
        showToast("File size exceeds 250 MB browser memory limit.", {
          title: "File Too Large",
          variant: "error",
        });
        return;
      }

      const validExts = [".crx", ".xpi", ".zip", ".nex"];
      const hasValidExt = validExts.some((ext) => file.name.toLowerCase().endsWith(ext));
      if (!hasValidExt) {
        showToast(`'${file.name}' has an unrecognized extension. Expected .crx, .xpi, or .zip.`, {
          title: "Unsupported Format",
          variant: "warning",
        });
      }

      setLoading(true);
      setLoadingText("Reading local package…");
      try {
        const buffer = await file.arrayBuffer();
        setLoadingText("Decompressing archive structure…");
        const ext = await parseExtension(new Uint8Array(buffer), file.name);
        setExtension(ext);
        addRecent(ext);
        showToast(`Loaded ${ext.name} (v${ext.version}) with ${ext.files.length} files.`, {
          title: "Package Unpacked",
          variant: "success",
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to parse extension archive.", {
          title: "Extraction Error",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [addRecent, showToast]
  );

  const handleUrl = useCallback(
    async (url: string, options?: { os?: string; arch?: string; prodversion?: string }) => {
      const trimmed = url.trim();
      if (!trimmed) {
        showToast("Please enter an extension store URL or a 32-character Chrome extension ID.", {
          title: "Input Required",
          variant: "warning",
        });
        return;
      }

      const info = parseStoreUrl(trimmed, options);
      if (!info) {
        showToast("Unrecognized extension URL format. Supported stores: Chrome Web Store, Firefox AMO, Edge, and Opera.", {
          title: "Unrecognized Format",
          variant: "error",
        });
        return;
      }

      const storeNames: Record<string, string> = {
        chrome: "Chrome Web Store",
        firefox: "Firefox Add-ons (AMO)",
        edge: "Microsoft Edge Add-ons",
        opera: "Opera Add-ons",
      };

      setLoading(true);
      setLoadingText(`Contacting ${storeNames[info.store] || "Store"} proxy…`);

      try {
        const res = await fetch(info.downloadUrl);
        if (!res.ok) {
          const errPayload = await res.json().catch(() => null);
          throw new Error(errPayload?.error || `HTTP ${res.status}: Failed to retrieve package.`);
        }

        const buffer = await res.arrayBuffer();
        setLoadingText("Decompressing CRX/ZIP container…");
        const ext = await parseExtension(new Uint8Array(buffer));
        setExtension(ext);
        addRecent(ext, info.storeUrl);
        showToast(`Successfully unpacked ${ext.name} (v${ext.version}) with ${ext.files.length} files.`, {
          title: "Ready to Inspect",
          variant: "success",
        });
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Network error while downloading extension.", {
          title: "Download Failed",
          variant: "error",
        });
      } finally {
        setLoading(false);
      }
    },
    [addRecent, showToast]
  );

  useEffect(() => {
    if (initializedUrlParam.current) return;
    initializedUrlParam.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const targetUrl = params.get("url") || params.get("id");
      if (targetUrl) {
        handleUrl(targetUrl);
      }
    } catch {}
  }, [handleUrl]);

  const handleBack = useCallback(() => {
    setExtension(null);
  }, []);

  const clearRecents = useCallback(() => {
    setRecents([]);
    try {
      localStorage.removeItem("deext-recents");
    } catch {}
    showToast("Inspection history cleared.", {
      title: "History Cleared",
      variant: "info",
    });
  }, [showToast]);

  return (
    <div className="app-root">
      <LoadingOverlay visible={loading} text={loadingText} />
      <Toast toasts={toasts} onDismiss={dismissToast} />
      <AppBar
        extension={extension}
        onBack={handleBack}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setExtension(null);
          setActiveTab(tab);
        }}
        onToast={showToast}
      />
      <div className="app-body">
        {extension ? (
          <ViewerView extension={extension} onToast={showToast} />
        ) : activeTab === "marketplace" ? (
          <MarketplaceView onInspect={(u) => handleUrl(u)} />
        ) : (
          <LandingView
            onFile={handleFile}
            onUrl={handleUrl}
            recents={recents}
            onClearRecents={clearRecents}
            onRecentClick={(u) => handleUrl(u)}
            onOpenMarketplace={() => setActiveTab("marketplace")}
          />
        )}
      </div>
      {!extension && <Footer />}
    </div>
  );
}
