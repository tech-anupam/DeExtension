"use client";

import Link from "next/link";
import { type ParsedExtension } from "@/lib/crx-parser";
import { exportExtensionZip } from "@/lib/zip-export";
import Icon from "@/components/Icon";
import { type ToastVariant } from "./Toast";

interface AppBarProps {
  extension: ParsedExtension | null;
  onBack: () => void;
  activeTab?: "inspect" | "marketplace";
  onTabChange?: (tab: "inspect" | "marketplace") => void;
  onToast?: (
    message: string,
    options?: {
      title?: string;
      variant?: ToastVariant;
      icon?: string;
      duration?: number;
      actionLabel?: string;
      onAction?: () => void;
    }
  ) => void;
}

export default function AppBar({ extension, onBack, activeTab = "inspect", onTabChange, onToast }: AppBarProps) {
  const handleThemeToggle = () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("deext-theme", next);
  };

  const handleDownload = async () => {
    if (!extension) return;
    try {
      const blob = await exportExtensionZip(extension);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${extension.name.replace(/[^a-zA-Z0-9_-]/g, "_")}-${extension.version}-source.zip`;
      a.click();
      URL.revokeObjectURL(url);
      if (onToast) {
        onToast(`Downloaded ${extension.name} source ZIP with DEEXTENSION_README.txt. Loved it? Star us on GitHub!`, {
          title: "ZIP Exported",
          variant: "success",
          icon: "download",
          actionLabel: "Star on GitHub",
          onAction: () => window.open("https://github.com/tech-anupam/DeExtension", "_blank"),
        });
      }
    } catch {
      if (onToast) {
        onToast("Failed to create ZIP package.", {
          title: "Export Error",
          variant: "error",
        });
      }
    }
  };

  return (
    <header className="app-bar">
      {extension ? (
        <button className="icon-btn" onClick={onBack} title="Back to home">
          <Icon name="arrow_back" size={20} />
        </button>
      ) : (
        <Link href="/" className="app-bar-brand">
          <Icon name="extension" size={24} className="logo-icon" />
          <span className="brand-text">DeExtension</span>
        </Link>
      )}

      {!extension && onTabChange && (
        <nav className="header-nav-tabs">
          <button
            className={`nav-tab-btn ${activeTab === "inspect" ? "active" : ""}`}
            onClick={() => onTabChange("inspect")}
          >
            <Icon name="input" size={17} />
            <span>Inspector</span>
          </button>
          <button
            className={`nav-tab-btn ${activeTab === "marketplace" ? "active" : ""}`}
            onClick={() => onTabChange("marketplace")}
          >
            <Icon name="storefront" size={17} />
            <span>Marketplace</span>
          </button>
        </nav>
      )}

      {extension && (
        <div className="app-bar-ext-info">
          <span className="ext-name-bar">{extension.name}</span>
          <span className="ext-version-badge">v{extension.version}</span>
          <span className="ext-source-badge">{extension.source.toUpperCase()}</span>
        </div>
      )}

      <div className="app-bar-actions">
        {extension && (
          <button className="btn-tonal download-action-btn" onClick={handleDownload}>
            <Icon name="download" size={18} />
            <span className="btn-label">Download ZIP</span>
          </button>
        )}

        <a
          href="https://github.com/tech-anupam/DeExtension"
          target="_blank"
          rel="noopener noreferrer"
          className="star-project-btn"
          title="Star DeExtension on GitHub"
        >
          <Icon name="github" size={18} className="github-svg" />
          <span className="star-text">Star this project</span>
          <Icon name="star" size={16} className="star-icon" />
        </a>

        <button className="icon-btn theme-toggle-btn" onClick={handleThemeToggle} title="Toggle theme">
          <Icon name="dark_mode" size={20} />
        </button>
      </div>
    </header>
  );
}
