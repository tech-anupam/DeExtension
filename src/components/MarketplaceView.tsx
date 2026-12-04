"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { type MarketplaceItem, MARKETPLACE_ITEMS } from "@/lib/marketplace-data";
import Icon from "@/components/Icon";

interface Props {
  onInspect: (url: string) => void;
}

type StoreFilter = "all" | "chrome" | "firefox" | "edge";
type CategoryFilter = "all" | "devtools" | "security" | "productivity" | "utilities" | "ai";

export default function MarketplaceView({ onInspect }: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [storeFilter, setStoreFilter] = useState<StoreFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [items, setItems] = useState<MarketplaceItem[]>(MARKETPLACE_ITEMS);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  const fetchResults = useCallback(async (q: string, st: StoreFilter, cat: CategoryFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (st !== "all") params.set("store", st);
      if (cat !== "all") params.set("category", cat);
      const res = await fetch(`/api/search-extensions?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.results || []);
        setLoading(false);
        return;
      }
    } catch {
    } finally {
      setLoading(false);
    }

    let localFiltered = MARKETPLACE_ITEMS;
    if (st !== "all") localFiltered = localFiltered.filter((i) => i.store === st);
    if (cat !== "all") localFiltered = localFiltered.filter((i) => i.category === cat);
    if (q) {
      const qLower = q.toLowerCase();
      localFiltered = localFiltered.filter(
        (i) =>
          i.name.toLowerCase().includes(qLower) ||
          i.description.toLowerCase().includes(qLower) ||
          i.author.toLowerCase().includes(qLower)
      );
    }
    setItems(localFiltered);
  }, []);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchResults(val, storeFilter, categoryFilter);
    }, 280);
  };

  const handleStoreChange = (st: StoreFilter) => {
    setStoreFilter(st);
    fetchResults(searchQuery, st, categoryFilter);
  };

  const handleCategoryChange = (cat: CategoryFilter) => {
    setCategoryFilter(cat);
    fetchResults(searchQuery, storeFilter, cat);
  };

  const getStoreUrl = (item: MarketplaceItem) => {
    if (item.store === "firefox") {
      return `https://addons.mozilla.org/firefox/addon/${item.slugOrId}/`;
    }
    if (item.store === "edge") {
      return `https://microsoftedge.microsoft.com/addons/detail/_/${item.slugOrId}`;
    }
    return `https://chromewebstore.google.com/detail/_/${item.slugOrId}`;
  };

  const getStoreIcon = (st: string) => {
    if (st === "firefox") return "local_fire_department";
    if (st === "edge") return "public";
    return "language";
  };

  const getCategoryIcon = (cat: string) => {
    if (cat === "devtools") return "terminal";
    if (cat === "security") return "shield";
    if (cat === "productivity") return "auto_fix_high";
    if (cat === "ai") return "settings_suggest";
    return "tune";
  };

  return (
    <div className="marketplace-page">
      <div className="marketplace-container">
        <div className="marketplace-header">
          <div className="marketplace-badge">
            <Icon name="travel_explore" size={16} />
            <span>Universal Extension Marketplace</span>
          </div>
          <h2 className="marketplace-title">Browse &amp; Inspect Any Extension</h2>
          <p className="marketplace-subtitle">
            Search through popular Chrome, Firefox, and Edge extensions or query Mozilla AMO in real-time.
            Click any card to decompile and view its source code instantly.
          </p>

          <div className="marketplace-search-box">
            <Icon name="search" size={20} className="search-icon" />
            <input
              type="text"
              className="marketplace-search-input"
              placeholder="Search by name, description, author, or extension ID…"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                className="icon-btn sm"
                onClick={() => {
                  setSearchQuery("");
                  fetchResults("", storeFilter, categoryFilter);
                }}
              >
                <Icon name="close" size={18} />
              </button>
            )}
          </div>

          <div className="filter-controls-row">
            <div className="store-filters-group">
              <span className="filter-label">Store:</span>
              {(
                [
                  { key: "all", label: "All Stores", icon: "extension" },
                  { key: "chrome", label: "Chrome Web Store", icon: "language" },
                  { key: "firefox", label: "Firefox Add-ons", icon: "local_fire_department" },
                  { key: "edge", label: "Edge Add-ons", icon: "public" },
                ] as const
              ).map((s) => (
                <button
                  key={s.key}
                  className={`filter-pill ${storeFilter === s.key ? "active" : ""}`}
                  onClick={() => handleStoreChange(s.key)}
                >
                  <Icon name={s.icon} size={15} />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>

            <div className="category-filters-group">
              <span className="filter-label">Category:</span>
              {(
                [
                  { key: "all", label: "All" },
                  { key: "devtools", label: "Developer Tools" },
                  { key: "security", label: "Security & Privacy" },
                  { key: "productivity", label: "Productivity" },
                  { key: "utilities", label: "Utilities" },
                  { key: "ai", label: "AI & Automation" },
                ] as const
              ).map((c) => (
                <button
                  key={c.key}
                  className={`category-pill ${categoryFilter === c.key ? "active" : ""}`}
                  onClick={() => handleCategoryChange(c.key)}
                >
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="marketplace-stats-bar">
          <span className="stats-text">
            {loading ? "Searching..." : `${items.length} extension${items.length === 1 ? "" : "s"} found`}
          </span>
          {searchQuery && (
            <span className="search-query-tag">for &ldquo;{searchQuery}&rdquo;</span>
          )}
        </div>

        {items.length === 0 && !loading && (
          <div className="empty-marketplace">
            <Icon name="search_off" size={48} />
            <h3>No matching extensions found</h3>
            <p>Try a different keyword or paste the direct extension store URL in the Inspector tab.</p>
          </div>
        )}

        <div className="marketplace-grid">
          {items.map((item) => {
            const storeUrl = getStoreUrl(item);
            return (
              <div key={item.id} className="marketplace-card">
                <div className="card-top-row">
                  <div className="card-icon-container">
                    {item.icon ? (
                      <img src={item.icon} alt="" className="ext-logo-img" />
                    ) : (
                      <span className="category-symbol">
                        <Icon name={getCategoryIcon(item.category)} size={22} />
                      </span>
                    )}
                  </div>
                  <div className="card-title-group">
                    <h3 className="card-name" title={item.name}>
                      {item.name}
                    </h3>
                    <span className="card-author">{item.author}</span>
                  </div>
                </div>

                <p className="card-description">{item.description}</p>

                <div className="card-meta-row">
                  <span className="meta-pill store-pill" title={item.store}>
                    <Icon name={getStoreIcon(item.store)} size={13} />
                    <span>{item.store.toUpperCase()}</span>
                  </span>
                  <span className="meta-pill category-pill-tag">
                    {item.category}
                  </span>
                  <span className="meta-pill users-pill">
                    <Icon name="group" size={13} />
                    <span>{item.users}</span>
                  </span>
                  {item.rating > 0 && (
                    <span className="meta-pill rating-pill">
                      <Icon name="star" size={13} className="star-tiny" />
                      <span>{item.rating}</span>
                    </span>
                  )}
                </div>

                <div className="card-actions-row">
                  <button
                    className="btn-filled inspect-card-btn"
                    onClick={() => onInspect(storeUrl)}
                  >
                    <Icon name="code" size={15} />
                    <span>View Source</span>
                  </button>
                  <a
                    href={`/api/fetch-extension?store=${item.store}&id=${encodeURIComponent(item.slugOrId)}`}
                    download
                    className="icon-btn download-card-btn"
                    title="Download raw extension package"
                  >
                    <Icon name="download" size={18} />
                  </a>
                  <a
                    href={storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="icon-btn store-link-btn"
                    title="View in official store"
                  >
                    <Icon name="open_in_new" size={18} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
