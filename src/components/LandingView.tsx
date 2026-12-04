"use client";

import { useState, useRef, type DragEvent, type ChangeEvent, type KeyboardEvent } from "react";
import type { RecentEntry } from "./HomePage";
import Icon from "@/components/Icon";

interface Props {
  onFile: (file: File) => void;
  onUrl: (url: string, options?: { os?: string; arch?: string; prodversion?: string }) => void;
  recents: RecentEntry[];
  onClearRecents: () => void;
  onRecentClick: (url: string) => void;
  onOpenMarketplace?: () => void;
}

export default function LandingView({
  onFile,
  onUrl,
  recents,
  onClearRecents,
  onRecentClick,
  onOpenMarketplace,
}: Props) {
  const [urlValue, setUrlValue] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chromeId, setChromeId] = useState("");
  const [firefoxSlug, setFirefoxSlug] = useState("");
  const [os, setOs] = useState("win");
  const [arch, setArch] = useState("x86-64");
  const [chromeVersion, setChromeVersion] = useState("130.0.0.0");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFetch = () => {
    onUrl(urlValue.trim(), { os, arch, prodversion: chromeVersion });
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleFetch();
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) onFile(f);
  };

  const handleChromeGeneratorInspect = () => {
    const id = chromeId.trim();
    if (!id) {
      onUrl("");
      return;
    }
    const url = `https://chromewebstore.google.com/detail/_/${id}`;
    setUrlValue(url);
    onUrl(url, { os, arch, prodversion: chromeVersion });
  };

  const handleFirefoxAmoInspect = () => {
    const slug = firefoxSlug.trim();
    if (!slug) {
      onUrl("");
      return;
    }
    const url = `https://addons.mozilla.org/firefox/addon/${slug}/`;
    setUrlValue(url);
    onUrl(url);
  };

  const srcIcon = (s: string) => {
    if (s === "crx") return "language";
    if (s === "xpi") return "local_fire_department";
    return "extension";
  };

  const presetExamples = [
    { label: "uBlock Origin", url: "https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm" },
    { label: "Bitwarden", url: "https://chromewebstore.google.com/detail/bitwarden-password-manage/nngceckbapebfimnlniiiahkandclblb" },
    { label: "React DevTools", url: "https://chromewebstore.google.com/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi" },
    { label: "Dark Reader", url: "https://addons.mozilla.org/firefox/addon/darkreader/" },
  ];

  const showcaseExtensions = [
    {
      name: "uBlock Origin",
      store: "Chrome",
      category: "Security",
      users: "30M+",
      url: "https://chromewebstore.google.com/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm",
      icon: "shield",
    },
    {
      name: "React Developer Tools",
      store: "Chrome",
      category: "Developer Tools",
      users: "4M+",
      url: "https://chromewebstore.google.com/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi",
      icon: "terminal",
    },
    {
      name: "Bitwarden Password Manager",
      store: "Chrome",
      category: "Security",
      users: "6M+",
      url: "https://chromewebstore.google.com/detail/bitwarden-password-manage/nngceckbapebfimnlniiiahkandclblb",
      icon: "lock",
    },
    {
      name: "Dark Reader",
      store: "Firefox",
      category: "Productivity",
      users: "1.2M+",
      url: "https://addons.mozilla.org/firefox/addon/darkreader/",
      icon: "dark_mode",
    },
    {
      name: "Tampermonkey",
      store: "Chrome",
      category: "Utilities",
      users: "10M+",
      url: "https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo",
      icon: "javascript",
    },
    {
      name: "Redux DevTools",
      store: "Chrome",
      category: "Developer Tools",
      users: "1M+",
      url: "https://chromewebstore.google.com/detail/redux-devtools/lmhkpmbekcpmknklioeibfkpmmfibljd",
      icon: "settings_suggest",
    },
  ];

  const osList = [
    { id: "win", label: "Windows" },
    { id: "linux", label: "Linux" },
    { id: "mac", label: "macOS" },
    { id: "cros", label: "Chrome OS" },
    { id: "bsd", label: "BSD" },
    { id: "android", label: "Android" },
  ];

  const archList = [
    { id: "ARM", label: "ARM" },
    { id: "arm64", label: "ARM64" },
    { id: "x86-64", label: "x86-64" },
    { id: "x86-32", label: "x86-32" },
    { id: "mips", label: "MIPS" },
    { id: "mips64", label: "MIPS64" },
    { id: "riscv64", label: "riscv64" },
  ];

  return (
    <div className="landing-page-wrapper">
      <main className="landing-view">
        <div className="landing-container">
          <div className="hero">
            <div className="hero-badge">
              <Icon name="code_blocks" size={16} />
              <span>Universal Extension Inspector</span>
            </div>
            <h1 className="hero-title">DeExtension</h1>
            <p className="hero-subtitle">
              Universal source code viewer, decompiler and downloader for any browser extension.
              Inspect Chrome, Firefox, Edge, and Opera extensions directly in your browser.
            </p>
            <div className="hero-chips">
              <span className="chip"><Icon name="language" size={15} /> Chrome Web Store</span>
              <span className="chip"><Icon name="local_fire_department" size={15} /> Firefox Add-ons</span>
              <span className="chip"><Icon name="public" size={15} /> Edge Add-ons</span>
              <span className="chip"><Icon name="theaters" size={15} /> Opera Add-ons</span>
              <span className="chip"><Icon name="folder_zip" size={15} /> Local .CRX / .XPI / .ZIP</span>
            </div>
          </div>

          <div className="input-card">
            <div className="input-group">
              <div className="input-prefix">
                <Icon name="link" size={18} />
              </div>
              <input
                type="text"
                className="url-input"
                placeholder="Paste extension store URL or 32-character Chrome extension ID…"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button className="btn-filled fetch-btn" onClick={handleFetch}>
                <Icon name="download" size={18} />
                <span>Inspect Source</span>
              </button>
            </div>

            <div className="presets-row">
              <span className="presets-label">Try example:</span>
              <div className="presets-list">
                {presetExamples.map((p) => (
                  <button
                    key={p.label}
                    className="preset-pill"
                    onClick={() => {
                      setUrlValue(p.url);
                      onUrl(p.url, { os, arch, prodversion: chromeVersion });
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {onOpenMarketplace && (
              <div className="marketplace-banner-callout">
                <div className="callout-left">
                  <Icon name="storefront" size={22} />
                  <div className="callout-text">
                    <strong>Want to discover and inspect popular extensions?</strong>
                    <span>Search our integrated marketplace across Chrome, Firefox, and Edge stores.</span>
                  </div>
                </div>
                <button className="btn-tonal sm-btn" onClick={onOpenMarketplace}>
                  <span>Explore Marketplace</span>
                  <Icon name="arrow_forward" size={16} />
                </button>
              </div>
            )}

            <div className="advanced-toggle-row">
              <button
                className="advanced-toggle-btn"
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                <Icon name={showAdvanced ? "expand_less" : "tune"} size={16} />
                <span>{showAdvanced ? "Hide advanced query builders" : "Advanced query builder (Chrome Web Store & Firefox AMO)"}</span>
              </button>
            </div>

            {showAdvanced && (
              <div className="advanced-panel">
                <div className="advanced-two-col">
                  <div className="advanced-col-card">
                    <div className="advanced-col-header">
                      <Icon name="language" size={18} />
                      <h4>Generate or modify URL of Chrome Web Store item</h4>
                    </div>

                    <div className="advanced-field">
                      <label className="field-label">Extension ID</label>
                      <input
                        type="text"
                        className="advanced-text-input"
                        placeholder="32-characters, a-p (e.g. cjpalhdlnbpafiamejdnhcphjbkeiagm)"
                        value={chromeId}
                        onChange={(e) => setChromeId(e.target.value)}
                      />
                    </div>

                    <div className="advanced-field">
                      <label className="field-label">Operating System</label>
                      <div className="radio-group">
                        {osList.map((item) => (
                          <button
                            key={item.id}
                            className={`radio-pill ${os === item.id ? "active" : ""}`}
                            onClick={() => setOs(item.id)}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="advanced-field">
                      <label className="field-label">Architecture</label>
                      <div className="radio-group">
                        {archList.map((item) => (
                          <button
                            key={item.id}
                            className={`radio-pill ${arch === item.id ? "active" : ""}`}
                            onClick={() => setArch(item.id)}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="advanced-field">
                      <label className="field-label">Chrome Version</label>
                      <input
                        type="text"
                        className="advanced-text-input"
                        placeholder="130.0.0.0"
                        value={chromeVersion}
                        onChange={(e) => setChromeVersion(e.target.value)}
                      />
                    </div>

                    <button
                      className="btn-tonal sm-btn advanced-action-btn"
                      onClick={handleChromeGeneratorInspect}
                      disabled={!chromeId.trim()}
                    >
                      <Icon name="download" size={16} />
                      <span>Generate &amp; Inspect CRX</span>
                    </button>
                  </div>

                  <div className="advanced-col-card">
                    <div className="advanced-col-header">
                      <Icon name="local_fire_department" size={18} />
                      <h4>Find XPI files of Firefox add-ons at AMO</h4>
                    </div>

                    <div className="advanced-field">
                      <label className="field-label">Add-on slug or ID</label>
                      <div className="amo-search-row">
                        <input
                          type="text"
                          className="advanced-text-input amo-text-input"
                          placeholder="slug from AMO URL or ID (e.g. ublock-origin, darkreader)"
                          value={firefoxSlug}
                          onChange={(e) => setFirefoxSlug(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleFirefoxAmoInspect();
                          }}
                        />
                        <button
                          className="btn-tonal sm-btn"
                          onClick={handleFirefoxAmoInspect}
                          disabled={!firefoxSlug.trim()}
                        >
                          <Icon name="search" size={16} />
                          <span>Search on AMO</span>
                        </button>
                      </div>
                    </div>

                    <div className="amo-info-box">
                      <p>
                        Inspect any extension listed on Mozilla Add-ons directly.
                        Enter the add-on slug from its AMO URL (such as <code>darkreader</code> or <code>bitwarden-password-manager</code>)
                        to fetch and decompile the signed <code>.xpi</code> package.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="divider-line">OR</div>

          <div
            className={`drop-zone ${dragOver ? "drag-over" : ""}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={() => setDragOver(false)}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
          >
            <div className="drop-zone-icon-circle">
              <Icon name="upload_file" size={28} />
            </div>
            <div className="drop-zone-text-group">
              <div className="drop-text">Drop your .crx, .xpi, or .zip package here</div>
              <div className="drop-hint">Browse your local drive or drag and drop directly</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".crx,.xpi,.zip,.nex"
              onChange={handleFileChange}
              style={{ display: "none" }}
            />
          </div>

          <section className="showcase-section">
            <div className="showcase-header">
              <div className="showcase-header-left">
                <Icon name="travel_explore" size={20} />
                <h3 className="showcase-title">Popular Extensions across Stores</h3>
              </div>
              {onOpenMarketplace && (
                <button className="btn-tonal sm-btn" onClick={onOpenMarketplace}>
                  <span>Explore All in Marketplace</span>
                  <Icon name="arrow_forward" size={16} />
                </button>
              )}
            </div>

            <div className="showcase-grid">
              {showcaseExtensions.map((item) => (
                <div key={item.name} className="showcase-card">
                  <div className="showcase-card-top">
                    <div className="showcase-card-icon">
                      <Icon name={item.icon} size={20} />
                    </div>
                    <div className="showcase-card-title-group">
                      <div className="showcase-card-name" title={item.name}>
                        {item.name}
                      </div>
                      <div className="showcase-card-meta">
                        <span className="source-pill">{item.store.toUpperCase()}</span>
                        <span className="meta-sep">&bull;</span>
                        <span className="version-pill">{item.users}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-tonal sm-btn showcase-inspect-btn"
                    onClick={() => {
                      setUrlValue(item.url);
                      onUrl(item.url, { os, arch, prodversion: chromeVersion });
                    }}
                  >
                    <Icon name="code" size={15} />
                    <span>View Source</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {recents.length > 0 && (
            <section className="recent-section">
              <div className="recent-header">
                <div className="recent-header-left">
                  <Icon name="history" size={20} />
                  <h3 className="recent-title">Recently Inspected</h3>
                  <span className="recent-count-tag">{recents.length}</span>
                </div>
                <button className="btn-outlined clear-btn" onClick={onClearRecents}>
                  <Icon name="delete_sweep" size={16} />
                  <span>Clear history</span>
                </button>
              </div>
              <div className="recent-list">
                {recents.map((r) => (
                  <button
                    key={r.timestamp}
                    className="recent-card"
                    onClick={() => r.url && onRecentClick(r.url)}
                    disabled={!r.url}
                  >
                    <div className="recent-card-icon">
                      <Icon name={srcIcon(r.source)} size={20} />
                    </div>
                    <div className="recent-card-body">
                      <div className="recent-card-name" title={r.name}>{r.name}</div>
                      <div className="recent-card-meta">
                        <span className="version-pill">v{r.version}</span>
                        <span className="meta-sep">&bull;</span>
                        <span className="source-pill">{r.source.toUpperCase()}</span>
                      </div>
                    </div>
                    <Icon name="arrow_forward" size={16} className="recent-card-arrow" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
