export interface FileIconInfo {
  icon: string;
  color: string;
}

const ICON_MAP: Record<string, FileIconInfo> = {
  js: { icon: "javascript", color: "#F7DF1E" }, mjs: { icon: "javascript", color: "#F7DF1E" }, jsx: { icon: "javascript", color: "#61DAFB" },
  ts: { icon: "code", color: "#3178C6" }, tsx: { icon: "code", color: "#3178C6" },
  json: { icon: "data_object", color: "#5B9A37" }, html: { icon: "html", color: "#E44D26" }, htm: { icon: "html", color: "#E44D26" },
  css: { icon: "css", color: "#264DE4" }, scss: { icon: "css", color: "#CF649A" }, less: { icon: "css", color: "#1D365D" },
  md: { icon: "description", color: "#808080" }, svg: { icon: "image", color: "#FFB300" },
  png: { icon: "image", color: "#AB47BC" }, jpg: { icon: "image", color: "#AB47BC" }, jpeg: { icon: "image", color: "#AB47BC" },
  gif: { icon: "image", color: "#AB47BC" }, webp: { icon: "image", color: "#AB47BC" }, ico: { icon: "image", color: "#AB47BC" },
  woff: { icon: "font_download", color: "#E91E63" }, woff2: { icon: "font_download", color: "#E91E63" }, ttf: { icon: "font_download", color: "#E91E63" },
  xml: { icon: "code", color: "#E65100" }, yaml: { icon: "settings", color: "#CB171E" }, yml: { icon: "settings", color: "#CB171E" },
  txt: { icon: "article", color: "#78909C" }, log: { icon: "article", color: "#78909C" },
  sh: { icon: "terminal", color: "#4EAA25" }, py: { icon: "code", color: "#3776AB" },
  map: { icon: "map", color: "#78909C" }, lock: { icon: "lock", color: "#FF7043" },
  env: { icon: "vpn_key", color: "#FFC107" }, wasm: { icon: "memory", color: "#654FF0" },
};

const FILENAME_MAP: Record<string, FileIconInfo> = {
  "manifest.json": { icon: "extension", color: "#4285F4" },
  "package.json": { icon: "inventory_2", color: "#CB3837" },
  "tsconfig.json": { icon: "settings", color: "#3178C6" },
  "readme.md": { icon: "menu_book", color: "#000000" },
};

export function getFileIcon(filename: string): FileIconInfo {
  const basename = filename.toLowerCase().split("/").pop() || "";
  if (FILENAME_MAP[basename]) return FILENAME_MAP[basename];
  const ext = basename.split(".").pop() || "";
  return ICON_MAP[ext] || { icon: "draft", color: "#78909C" };
}

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp", "avif"]);
const TEXT_EXTS = new Set([
  "js", "mjs", "cjs", "jsx", "ts", "tsx", "mts", "json", "jsonc", "html", "htm", "xhtml",
  "css", "scss", "less", "md", "mdx", "xml", "svg", "yml", "yaml", "toml",
  "txt", "log", "csv", "sh", "bat", "py", "rb", "go", "rs", "java", "c", "cpp", "h",
  "env", "gitignore", "npmignore", "map", "lock",
]);

export function isImageFile(f: string): boolean { return IMAGE_EXTS.has(f.split(".").pop()?.toLowerCase() || ""); }
export function isTextFile(f: string): boolean {
  const ext = f.split(".").pop()?.toLowerCase() || "";
  const base = f.split("/").pop()?.toLowerCase() || "";
  return TEXT_EXTS.has(ext) || TEXT_EXTS.has(base) || ["license", "readme", "dockerfile", "makefile"].includes(base);
}
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0)} ${u[i]}`;
}
export function getMimeType(f: string): string {
  const m: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon" };
  return m[f.split(".").pop()?.toLowerCase() || ""] || "application/octet-stream";
}
