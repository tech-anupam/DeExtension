"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { type ParsedExtension, type ExtensionFile } from "@/lib/crx-parser";
import { type ToastVariant } from "@/components/Toast";
import { getFileIcon, isImageFile, isTextFile, formatFileSize, getMimeType } from "@/lib/file-icons";
import { highlight, detectLanguage } from "@/lib/highlighter";
import { beautify, isMinified } from "@/lib/beautifier";
import { getPermissionInfo, type PermissionDetail } from "@/lib/permissions-data";
import { generateHexDump } from "@/lib/hex-viewer";
import Icon from "@/components/Icon";

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: TreeNode[];
  file?: ExtensionFile;
}

export type FileCategory = "all" | "images" | "code" | "markup" | "locales" | "misc";

function getFileCategory(path: string): FileCategory {
  const p = path.toLowerCase();
  const ext = p.split(".").pop() || "";
  if (p.includes("_locales/") || p.includes("locales/") || p.endsWith("messages.json")) return "locales";
  if (["js", "mjs", "cjs", "jsx", "ts", "tsx", "wasm"].includes(ext)) return "code";
  if (["html", "htm", "xml"].includes(ext)) return "markup";
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp", "avif"].includes(ext)) return "images";
  return "misc";
}

function buildTree(files: ExtensionFile[]): TreeNode[] {
  const root: TreeNode[] = [];
  const dirMap = new Map<string, TreeNode>();
  for (const file of files) {
    const parts = file.path.split("/");
    let cur = "";
    for (let i = 0; i < parts.length; i++) {
      const parent = cur;
      cur = cur ? `${cur}/${parts[i]}` : parts[i];
      if (i === parts.length - 1 && !file.isDirectory) {
        const node: TreeNode = { name: parts[i], path: file.path, isDirectory: false, children: [], file };
        const p = parent ? dirMap.get(parent) : null;
        p ? p.children.push(node) : root.push(node);
      } else if (!dirMap.has(cur)) {
        const node: TreeNode = { name: parts[i], path: cur, isDirectory: true, children: [] };
        dirMap.set(cur, node);
        const p = parent ? dirMap.get(parent) : null;
        p ? p.children.push(node) : root.push(node);
      }
    }
  }
  const sort = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => (a.isDirectory !== b.isDirectory ? (a.isDirectory ? -1 : 1) : a.name.localeCompare(b.name)));
    nodes.forEach((n) => sort(n.children));
  };
  sort(root);
  return root;
}

function TreeItem({
  node,
  depth,
  activeFile,
  onSelect,
  searchTerm,
  category,
  expandedPaths,
  onToggle,
}: {
  node: TreeNode;
  depth: number;
  activeFile: string | null;
  onSelect: (f: ExtensionFile) => void;
  searchTerm: string;
  category: FileCategory;
  expandedPaths: Set<string>;
  onToggle: (p: string) => void;
}) {
  const expanded = expandedPaths.has(node.path);
  const fi = node.isDirectory ? null : getFileIcon(node.name);

  const fileCategoryMatch = (p: string) => {
    if (category === "all") return true;
    return getFileCategory(p) === category;
  };

  const nameMatches = (n: TreeNode): boolean => {
    if (!searchTerm) return true;
    try {
      const regex = new RegExp(searchTerm, "i");
      return regex.test(n.path);
    } catch {
      return n.path.toLowerCase().includes(searchTerm.toLowerCase());
    }
  };

  const hasMatchingDescendant = (n: TreeNode): boolean => {
    if (!n.isDirectory) {
      return fileCategoryMatch(n.path) && nameMatches(n);
    }
    return n.children.some(hasMatchingDescendant);
  };

  if (!node.isDirectory && (!fileCategoryMatch(node.path) || !nameMatches(node))) {
    return null;
  }

  if (node.isDirectory && !hasMatchingDescendant(node)) {
    return null;
  }

  return (
    <>
      <button
        className={`tree-item depth-${Math.min(depth, 5)} ${!node.isDirectory && activeFile === node.path ? "active" : ""} ${node.isDirectory && expanded ? "folder-open" : ""}`}
        onClick={() => (node.isDirectory ? onToggle(node.path) : node.file && onSelect(node.file))}
        title={node.path}
      >
        {node.isDirectory && (
          <Icon
            name="chevron_right"
            size={14}
            className={`expand-icon ${expanded ? "expanded" : ""}`}
          />
        )}
        {node.isDirectory ? (
          <Icon
            name={expanded ? "folder_open" : "folder"}
            size={17}
            style={{ color: "var(--md-primary)" }}
          />
        ) : (
          <Icon
            name={fi?.icon || "draft"}
            size={16}
            className="file-icon"
            style={{ color: fi?.color }}
          />
        )}
        <span className="tree-item-name">{node.name}</span>
        {!node.isDirectory && node.file && (
          <span className="tree-item-size">{formatFileSize(node.file.size)}</span>
        )}
      </button>
      {node.isDirectory && (
        <div className={`tree-children ${expanded ? "expanded" : ""}`}>
          {node.children.map((c) => (
            <TreeItem
              key={c.path}
              node={c}
              depth={depth + 1}
              activeFile={activeFile}
              onSelect={onSelect}
              searchTerm={searchTerm}
              category={category}
              expandedPaths={expandedPaths}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </>
  );
}

interface ContentMatch {
  file: ExtensionFile;
  matches: { line: number; text: string }[];
}

export default function ViewerView({
  extension,
  onToast,
}: {
  extension: ParsedExtension;
  onToast: (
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
  ) => void;
}) {
  const [activeFile, setActiveFile] = useState<ExtensionFile | null>(() => {
    return (
      extension.files.find((f) => f.path === "manifest.json" || f.path.endsWith("/manifest.json")) ||
      extension.files.find((f) => !f.isDirectory) ||
      null
    );
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [searchMode, setSearchMode] = useState<"files" | "content">("files");
  const [category, setCategory] = useState<FileCategory>("all");
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const [showMobile, setShowMobile] = useState(false);
  const [wordWrap, setWordWrap] = useState(false);
  const [beautified, setBeautified] = useState(false);
  const [binaryViewMode, setBinaryViewMode] = useState<"card" | "hex">("card");
  const [selectedPermission, setSelectedPermission] = useState<PermissionDetail | null>(null);

  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [isRegex, setIsRegex] = useState(false);
  const [isCaseSensitive, setIsCaseSensitive] = useState(false);

  const [modifiedContents, setModifiedContents] = useState<Record<string, string>>({});

  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => {
    const s = new Set<string>();
    extension.files.filter((f) => f.isDirectory && !f.path.includes("/")).forEach((f) => s.add(f.path));
    return s;
  });

  const resizeRef = useRef<{ startX: number; startW: number } | null>(null);
  const tree = useMemo(() => buildTree(extension.files), [extension.files]);
  const fileCount = extension.files.filter((f) => !f.isDirectory).length;
  const totalSize = extension.files.reduce((a, f) => a + f.size, 0);

  const onToggle = useCallback((p: string) => {
    setExpandedPaths((prev) => {
      const n = new Set(prev);
      n.has(p) ? n.delete(p) : n.add(p);
      return n;
    });
  }, []);

  const onSelect = useCallback((f: ExtensionFile) => {
    setActiveFile(f);
    setShowMobile(false);
    setBeautified(false);
    setBinaryViewMode("card");
  }, []);

  const getActiveText = useCallback(() => {
    if (!activeFile) return "";
    if (modifiedContents[activeFile.path] !== undefined) {
      return modifiedContents[activeFile.path];
    }
    const raw = new TextDecoder().decode(activeFile.content);
    return beautified ? beautify(raw, activeFile.path) : raw;
  }, [activeFile, modifiedContents, beautified]);

  const onCopy = useCallback(async () => {
    if (!activeFile) return;
    try {
      const text = getActiveText();
      await navigator.clipboard.writeText(text);
      onToast("Code copied to clipboard", { title: "Copied", variant: "success", icon: "content_copy" });
    } catch {
      onToast("Failed to write to clipboard. Browser permissions may be restricted.", { title: "Copy Failed", variant: "error" });
    }
  }, [activeFile, getActiveText, onToast]);

  const onCopyPath = useCallback(async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.path);
      onToast(`Path copied: ${activeFile.path}`, { title: "Path Copied", variant: "info", icon: "link" });
    } catch {
      onToast("Failed to copy path to clipboard.", { title: "Error", variant: "error" });
    }
  }, [activeFile, onToast]);

  const onRawDl = useCallback(() => {
    if (!activeFile) return;
    try {
      const text = getActiveText();
      const blob = new Blob([new TextEncoder().encode(text) as unknown as BlobPart]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const filename = activeFile.path.split("/").pop() || "file";
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      onToast(`Saved '${filename}' to downloads`, { title: "File Downloaded", variant: "info", icon: "download" });
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Download failed.", { title: "Download Error", variant: "error" });
    }
  }, [activeFile, getActiveText, onToast]);

  const onResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      resizeRef.current = { startX: e.clientX, startW: sidebarWidth };
      const move = (ev: MouseEvent) => {
        if (!resizeRef.current) return;
        setSidebarWidth(Math.max(220, Math.min(650, resizeRef.current.startW + ev.clientX - resizeRef.current.startX)));
      };
      const up = () => {
        resizeRef.current = null;
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      };
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    },
    [sidebarWidth]
  );

  const onExpandAll = useCallback(() => {
    const all = new Set<string>();
    extension.files.filter((f) => f.isDirectory).forEach((f) => all.add(f.path));
    setExpandedPaths(all);
  }, [extension.files]);

  const onCollapseAll = useCallback(() => {
    setExpandedPaths(new Set());
  }, []);

  const handleReplace = useCallback(() => {
    if (!activeFile || !findQuery) return;
    const current = getActiveText();
    let updated = current;
    try {
      if (isRegex) {
        const flags = isCaseSensitive ? "" : "i";
        const re = new RegExp(findQuery, flags);
        if (!re.test(current)) {
          onToast(`Pattern /${findQuery}/ not found in active file.`, { title: "No Match", variant: "warning" });
          return;
        }
        updated = current.replace(re, replaceQuery);
      } else {
        const idx = isCaseSensitive
          ? current.indexOf(findQuery)
          : current.toLowerCase().indexOf(findQuery.toLowerCase());
        if (idx === -1) {
          onToast(`'${findQuery}' was not found in active file.`, { title: "No Match", variant: "warning" });
          return;
        }
        updated = current.slice(0, idx) + replaceQuery + current.slice(idx + findQuery.length);
      }
      setModifiedContents((prev) => ({ ...prev, [activeFile.path]: updated }));
      onToast("Replaced 1 occurrence in active file.", { title: "Replaced", variant: "success", icon: "find_replace" });
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Replace operation failed.", { title: "Regex Error", variant: "error" });
    }
  }, [activeFile, findQuery, replaceQuery, isRegex, isCaseSensitive, getActiveText, onToast]);

  const handleReplaceAll = useCallback(() => {
    if (!activeFile || !findQuery) return;
    const current = getActiveText();
    let updated = current;
    let count = 0;
    try {
      if (isRegex) {
        const flags = isCaseSensitive ? "g" : "gi";
        const re = new RegExp(findQuery, flags);
        const matches = current.match(re);
        count = matches ? matches.length : 0;
        if (count === 0) {
          onToast(`Pattern /${findQuery}/ not found in active file.`, { title: "No Matches", variant: "warning" });
          return;
        }
        updated = current.replace(re, replaceQuery);
      } else {
        const flags = isCaseSensitive ? "g" : "gi";
        const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(escaped, flags);
        const matches = current.match(re);
        count = matches ? matches.length : 0;
        if (count === 0) {
          onToast(`'${findQuery}' not found in active file.`, { title: "No Matches", variant: "warning" });
          return;
        }
        updated = current.replace(re, replaceQuery);
      }
      setModifiedContents((prev) => ({ ...prev, [activeFile.path]: updated }));
      onToast(`Replaced all ${count} occurrence(s) in active file.`, { title: "Replaced All", variant: "success", icon: "find_replace" });
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Replace all operation failed.", { title: "Regex Error", variant: "error" });
    }
  }, [activeFile, findQuery, replaceQuery, isRegex, isCaseSensitive, getActiveText, onToast]);

  const matchStats = useMemo(() => {
    if (!findQuery || !activeFile) return { total: 0 };
    const current = getActiveText();
    try {
      const flags = isCaseSensitive ? "g" : "gi";
      const re = isRegex
        ? new RegExp(findQuery, flags)
        : new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags);
      const matches = current.match(re);
      return { total: matches ? matches.length : 0 };
    } catch {
      return { total: 0 };
    }
  }, [findQuery, activeFile, getActiveText, isRegex, isCaseSensitive]);

  const contentSearchResults = useMemo(() => {
    if (searchMode !== "content" || !searchTerm.trim()) return [];
    const query = searchTerm.trim();
    const results: ContentMatch[] = [];

    let matcher: (line: string) => boolean;
    try {
      const re = new RegExp(query, "i");
      matcher = (l: string) => re.test(l);
    } catch {
      const qLower = query.toLowerCase();
      matcher = (l: string) => l.toLowerCase().includes(qLower);
    }

    for (const file of extension.files) {
      if (file.isDirectory) continue;
      const fn = file.path.split("/").pop() || "";
      if (!isTextFile(fn)) continue;

      const text = new TextDecoder().decode(file.content);
      const lines = text.split("\n");
      const matches: { line: number; text: string }[] = [];

      for (let i = 0; i < lines.length; i++) {
        if (matcher(lines[i])) {
          matches.push({ line: i + 1, text: lines[i].trim() });
          if (matches.length >= 25) break;
        }
      }

      if (matches.length > 0) {
        results.push({ file, matches });
      }
      if (results.length >= 30) break;
    }

    return results;
  }, [searchMode, searchTerm, extension.files]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        e.preventDefault();
        setShowFindReplace((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "F" || e.key === "f")) {
        e.preventDefault();
        setSearchMode("content");
      } else if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setBeautified((prev) => !prev);
      } else if (e.key === "Escape") {
        setShowFindReplace(false);
        setSelectedPermission(null);
        setShowMobile(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const renderContent = () => {
    if (!activeFile) {
      return (
        <div className="no-file-selected">
          <Icon name="code" size={48} />
          <p>Select a file from the tree to view its source</p>
        </div>
      );
    }
    const fn = activeFile.path.split("/").pop() || "";
    if (isImageFile(fn)) {
      const blob = new Blob([activeFile.content as unknown as BlobPart], { type: getMimeType(fn) });
      return (
        <div className="image-preview">
          <img src={URL.createObjectURL(blob)} alt={fn} />
        </div>
      );
    }
    if (!isTextFile(fn) && activeFile.size > 0) {
      const maybeText = activeFile.content
        .slice(0, 512)
        .every((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || b >= 128);
      if (!maybeText) {
        const hexRows = generateHexDump(activeFile.content, 2048);
        return (
          <div className="binary-notice">
            {binaryViewMode === "card" ? (
              <div className="binary-card">
                <Icon name="description" size={40} />
                <h3>Binary Package Asset</h3>
                <p>{formatFileSize(activeFile.size)} &mdash; cannot be displayed as plain text</p>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button className="btn-tonal sm-btn" onClick={() => setBinaryViewMode("hex")}>
                    <Icon name="visibility" size={16} />
                    <span>View Hex Dump</span>
                  </button>
                  <button className="btn-filled sm-btn" onClick={onRawDl}>
                    <Icon name="download" size={16} />
                    <span>Download Asset</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="hex-dump-panel">
                <div className="hex-dump-header">
                  <strong>Hex Dump (First 2048 bytes)</strong>
                  <button className="btn-tonal sm-btn" onClick={() => setBinaryViewMode("card")}>
                    <Icon name="close" size={14} />
                    <span>Exit Hex View</span>
                  </button>
                </div>
                <div className="hex-dump-table">
                  {hexRows.map((row) => (
                    <div key={row.offset} className="hex-dump-row">
                      <span className="hex-offset">{row.offset}</span>
                      <div className="hex-bytes">
                        <span className="hex-byte-chunk">{row.hex.slice(0, 8).join(" ")}</span>
                        <span>  </span>
                        <span className="hex-byte-chunk">{row.hex.slice(8).join(" ")}</span>
                      </div>
                      <span className="hex-ascii">{row.ascii}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }
    }

    const text = getActiveText();
    const minified = isMinified(text);
    const lang = detectLanguage(fn);
    const hl = highlight(text, lang);
    const lines = hl.split("\n");

    return (
      <>
        {minified && !beautified && (
          <div className="minified-banner">
            <Icon name="compress" size={18} />
            <span>This script file is minified. Run decompiler beautifier to un-minify.</span>
            <button className="btn-tonal sm-btn" onClick={() => setBeautified(true)}>
              <Icon name="auto_fix_high" size={16} />
              <span>Decompile / Format</span>
            </button>
          </div>
        )}
        <div className="code-container">
          <div className="line-numbers">
            {lines.map((_, i) => (
              <span key={i} className="line-num">
                {i + 1}
              </span>
            ))}
          </div>
          <pre className={`code-content ${wordWrap ? "wrap" : ""}`}>
            {lines.map((l, i) => (
              <span key={i} className="code-line" dangerouslySetInnerHTML={{ __html: l || " " }} />
            ))}
          </pre>
        </div>
      </>
    );
  };

  const filePath = activeFile?.path.split("/") || [];
  const treeEl = tree.map((n) => (
    <TreeItem
      key={n.path}
      node={n}
      depth={0}
      activeFile={activeFile?.path || null}
      onSelect={onSelect}
      searchTerm={searchTerm}
      category={category}
      expandedPaths={expandedPaths}
      onToggle={onToggle}
    />
  ));

  return (
    <section className="viewer-view">
      <div className="ext-info-bar">
        {extension.icon && <img className="ext-icon" src={extension.icon} alt="" />}
        <div className="ext-details">
          <span className="ext-description">{extension.description || "No description provided in manifest"}</span>
          <span className="ext-stats">
            {fileCount} files &bull; {formatFileSize(totalSize)} total
          </span>
        </div>
        <div className="ext-permissions">
          {extension.permissions.slice(0, 5).map((p) => (
            <button
              key={p}
              className="chip perm-chip"
              onClick={() => setSelectedPermission(getPermissionInfo(p))}
              title={`Click to inspect permission '${p}'`}
            >
              {p}
            </button>
          ))}
          {extension.permissions.length > 5 && (
            <span className="chip perm-chip">+{extension.permissions.length - 5}</span>
          )}
        </div>
      </div>

      <div className="viewer-split">
        <aside className="sidebar" style={{ width: sidebarWidth }}>
          <div className="sidebar-header">
            <div className="sidebar-header-title">
              <span className="file-count">{fileCount} files</span>
            </div>
            <div className="sidebar-actions">
              <button className="icon-btn sm" onClick={onExpandAll} title="Expand all folders">
                <Icon name="unfold_more" size={18} />
              </button>
              <button className="icon-btn sm" onClick={onCollapseAll} title="Collapse all folders">
                <Icon name="unfold_less" size={18} />
              </button>
            </div>
          </div>

          <div className="sidebar-filter-box">
            <div className="search-mode-tabs">
              <button
                className={`search-mode-btn ${searchMode === "files" ? "active" : ""}`}
                onClick={() => setSearchMode("files")}
              >
                <Icon name="description" size={13} />
                <span>Files</span>
              </button>
              <button
                className={`search-mode-btn ${searchMode === "content" ? "active" : ""}`}
                onClick={() => setSearchMode("content")}
              >
                <Icon name="find_in_page" size={13} />
                <span>Content (Grep)</span>
              </button>
            </div>

            <div className="filter-input-wrapper">
              <Icon name="search" size={16} className="search-prefix-icon" />
              <input
                type="text"
                className="filter-input"
                placeholder={searchMode === "files" ? "filter (regex) | file search" : "search text in all files…"}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button className="icon-btn sm filter-clear-btn" onClick={() => setSearchTerm("")}>
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>

            {searchMode === "files" && (
              <div className="category-chips-row">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "images", label: "Images" },
                    { key: "code", label: "Code" },
                    { key: "markup", label: "Markup" },
                    { key: "locales", label: "Locales" },
                    { key: "misc", label: "Misc" },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.key}
                    className={`category-chip ${category === cat.key ? "active" : ""}`}
                    onClick={() => setCategory(cat.key)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {searchMode === "files" ? (
            <div className="file-tree">{treeEl}</div>
          ) : (
            <div className="content-search-results">
              {!searchTerm.trim() ? (
                <div className="content-search-empty">
                  <Icon name="find_in_page" size={32} />
                  <span>Type a term to search inside all code and manifest files.</span>
                </div>
              ) : contentSearchResults.length === 0 ? (
                <div className="content-search-empty">
                  <Icon name="search_off" size={32} />
                  <span>No matches found across extension text files.</span>
                </div>
              ) : (
                contentSearchResults.map(({ file, matches }) => (
                  <div key={file.path} className="content-file-group">
                    <div
                      className="content-file-header"
                      onClick={() => onSelect(file)}
                      title={`Open ${file.path}`}
                    >
                      <Icon name="description" size={14} />
                      <span className="content-file-name">{file.path}</span>
                      <span className="content-file-count">{matches.length}</span>
                    </div>
                    <div className="content-match-list">
                      {matches.map((m, idx) => (
                        <button
                          key={idx}
                          className="content-match-item"
                          onClick={() => onSelect(file)}
                        >
                          <span className="content-match-line">{m.line}:</span>
                          <span className="content-match-snippet">{m.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>

        <div className="resize-handle" onMouseDown={onResizeStart} />

        <div className="code-panel">
          {activeFile && (
            <div className="code-header">
              <div className="file-path" onClick={onCopyPath} title="Click to copy path">
                {filePath.map((p, i) => (
                  <span key={i}>
                    {i > 0 && <span className="separator">/</span>}
                    <span className={i === filePath.length - 1 ? "current-file" : ""}>{p}</span>
                  </span>
                ))}
              </div>
              <span className="file-size-badge">{formatFileSize(activeFile.size)}</span>
              {modifiedContents[activeFile.path] && (
                <span className="modified-badge">Edited</span>
              )}
              <div className="code-actions">
                <button
                  className={`icon-btn sm ${showFindReplace ? "active" : ""}`}
                  onClick={() => setShowFindReplace(!showFindReplace)}
                  title="Find & Replace in file (Ctrl+F)"
                >
                  <Icon name="find_replace" size={18} />
                </button>
                <button
                  className={`icon-btn sm ${wordWrap ? "active" : ""}`}
                  onClick={() => setWordWrap(!wordWrap)}
                  title="Toggle word wrap"
                >
                  <Icon name="wrap_text" size={18} />
                </button>
                <button
                  className={`icon-btn sm ${beautified ? "active" : ""}`}
                  onClick={() => {
                    const next = !beautified;
                    setBeautified(next);
                    if (next) {
                      onToast("Formatted and beautified code syntax.", { title: "Beautifier Active", variant: "info", icon: "auto_fix_high" });
                    } else {
                      onToast("Restored original file formatting.", { title: "Original Source", variant: "info", icon: "refresh" });
                    }
                  }}
                  title="Decompile & Format (Ctrl+B)"
                >
                  <Icon name="auto_fix_high" size={18} />
                </button>
                <button className="icon-btn sm" onClick={onCopy} title="Copy code to clipboard">
                  <Icon name="content_copy" size={18} />
                </button>
                <button className="icon-btn sm" onClick={onRawDl} title="Download this file">
                  <Icon name="download" size={18} />
                </button>
              </div>
            </div>
          )}

          {showFindReplace && activeFile && (
            <div className="find-replace-bar">
              <div className="find-row">
                <div className="fr-input-group">
                  <Icon name="search" size={16} className="fr-icon" />
                  <input
                    type="text"
                    className="fr-input"
                    placeholder="Find in file…"
                    value={findQuery}
                    onChange={(e) => setFindQuery(e.target.value)}
                  />
                  <span className="fr-count">
                    {findQuery ? `${matchStats.total} match${matchStats.total === 1 ? "" : "es"}` : ""}
                  </span>
                </div>
                <button
                  className={`fr-option-btn ${isCaseSensitive ? "active" : ""}`}
                  onClick={() => setIsCaseSensitive(!isCaseSensitive)}
                  title="Match case"
                >
                  Aa
                </button>
                <button
                  className={`fr-option-btn ${isRegex ? "active" : ""}`}
                  onClick={() => setIsRegex(!isRegex)}
                  title="Use regular expression"
                >
                  .*
                </button>
              </div>

              <div className="replace-row">
                <div className="fr-input-group">
                  <Icon name="edit" size={16} className="fr-icon" />
                  <input
                    type="text"
                    className="fr-input"
                    placeholder="Replace with…"
                    value={replaceQuery}
                    onChange={(e) => setReplaceQuery(e.target.value)}
                  />
                </div>
                <button className="btn-tonal sm-btn" onClick={handleReplace} disabled={!findQuery}>
                  <span>Replace</span>
                </button>
                <button className="btn-tonal sm-btn" onClick={handleReplaceAll} disabled={!findQuery}>
                  <span>Replace all</span>
                </button>
                <button className="icon-btn sm" onClick={() => setShowFindReplace(false)}>
                  <Icon name="close" size={16} />
                </button>
              </div>
            </div>
          )}

          <div className="code-panel-body">{renderContent()}</div>
        </div>
      </div>

      {selectedPermission && (
        <div className="perm-modal-overlay" onClick={() => setSelectedPermission(null)}>
          <div className="perm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="perm-modal-header">
              <div className="perm-modal-title-group">
                <span className={`perm-risk-tag risk-${selectedPermission.risk}`}>
                  <Icon name="security" size={12} />
                  <span>{selectedPermission.risk} Risk</span>
                </span>
                <h3 className="perm-modal-title">{selectedPermission.name}</h3>
              </div>
              <button className="icon-btn sm" onClick={() => setSelectedPermission(null)}>
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="perm-modal-desc">{selectedPermission.description}</div>
            <button className="btn-filled" onClick={() => setSelectedPermission(null)}>
              <span>Close</span>
            </button>
          </div>
        </div>
      )}

      <div className={`mobile-backdrop ${showMobile ? "visible" : ""}`} onClick={() => setShowMobile(false)} />
      <div className={`mobile-sidebar ${showMobile ? "visible" : ""}`}>
        <div className="mobile-sidebar-handle" />
        <div className="mobile-sidebar-search">
          <Icon name="search" size={18} />
          <input
            type="text"
            placeholder="Search files…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="mobile-sidebar-content">{treeEl}</div>
      </div>
      <button className="mobile-fab" onClick={() => setShowMobile(!showMobile)}>
        <Icon name={showMobile ? "close" : "folder_open"} size={22} />
      </button>
    </section>
  );
}
