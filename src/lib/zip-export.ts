import JSZip from "jszip";
import type { ParsedExtension } from "./crx-parser";

export function generateDeExtensionReadme(ext: ParsedExtension): string {
  const line = "========================================================================";
  const subline = "------------------------------------------------------------------------";
  return [
    line,
    "                          DEEXTENSION",
    "           Universal Browser Extension Inspector & Decompiler",
    line,
    "",
    "Thank you for using DeExtension to inspect and decompile this extension!",
    "",
    subline,
    "EXTENSION SUMMARY",
    subline,
    `Name:        ${ext.name}`,
    `Version:     ${ext.version}`,
    `Source:      ${ext.source.toUpperCase()}`,
    `Total Files: ${ext.files.length}`,
    `Exported At: ${new Date().toUTCString()}`,
    "",
    subline,
    "RATE & HYPE THIS PROJECT",
    subline,
    "Loved what we created? Help us grow and hype up the project!",
    "",
    "Star the official repository on GitHub:",
    "  -> https://github.com/tech-anupam/DeExtension",
    "",
    "Giving us a star helps other developers, security researchers, and",
    "reverse engineers discover this project.",
    "",
    subline,
    "SUPPORT THE CREATOR",
    subline,
    "DeExtension is 100% free, open-source, and privacy-first (runs directly",
    "in your browser with zero remote telemetry).",
    "",
    "If this tool saved you time or aided your work, you can buy me a coffee",
    "or support further development via UPI:",
    "",
    "  UPI ID: anupambuilds@fam",
    "",
    subline,
    "HOW TO LOAD THIS UNPACKED EXTENSION",
    subline,
    "Chrome / Chromium / Edge / Brave / Opera:",
    "  1. Open chrome://extensions (or edge://extensions)",
    "  2. Toggle on 'Developer mode' in the top-right corner",
    "  3. Click 'Load unpacked' and select this extracted directory",
    "",
    "Firefox:",
    "  1. Open about:debugging#/runtime/this-firefox",
    "  2. Click 'Load Temporary Add-on...'",
    "  3. Select manifest.json from this extracted directory",
    "",
    subline,
    "Created by tech-anupam: https://github.com/tech-anupam",
    line,
    "",
  ].join("\r\n");
}

export async function exportExtensionZip(
  ext: ParsedExtension,
  modifiedContents?: Record<string, string>
): Promise<Blob> {
  const zip = new JSZip();
  for (const file of ext.files) {
    if (file.isDirectory) continue;
    if (modifiedContents && modifiedContents[file.path] !== undefined) {
      zip.file(file.path, modifiedContents[file.path]);
    } else {
      zip.file(file.path, file.content);
    }
  }
  const readmeContent = generateDeExtensionReadme(ext);
  zip.file("DEEXTENSION_README.txt", readmeContent);
  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
