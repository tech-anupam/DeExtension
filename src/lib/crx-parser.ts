export interface ParsedExtension {
  name: string;
  version: string;
  description: string;
  manifest: Record<string, unknown> | null;
  files: ExtensionFile[];
  icon: string | null;
  permissions: string[];
  source: "crx" | "xpi" | "zip";
}

export interface ExtensionFile {
  path: string;
  content: Uint8Array;
  size: number;
  isDirectory: boolean;
}

const CRX_MAGIC = 0x34327243;

function readUint32LE(data: Uint8Array, offset: number): number {
  return (
    data[offset] |
    (data[offset + 1] << 8) |
    (data[offset + 2] << 16) |
    (data[offset + 3] << 24)
  ) >>> 0;
}

function extractZipFromCRX(data: Uint8Array): Uint8Array {
  if (data.byteLength < 16) {
    throw new Error("Corrupted package: File size is smaller than CRX header requirements.");
  }

  const magic = readUint32LE(data, 0);
  if (magic !== CRX_MAGIC) {
    throw new Error("Invalid CRX binary: Missing 'Cr24' magic header identifier.");
  }

  const version = readUint32LE(data, 4);
  if (version === 3) {
    const headerSize = readUint32LE(data, 8);
    const zipOffset = 12 + headerSize;
    if (zipOffset >= data.byteLength) {
      throw new Error("Malformed CRX3 archive: Header size descriptor exceeds total file length.");
    }
    return data.slice(zipOffset);
  }

  if (version === 2) {
    const pubKeyLen = readUint32LE(data, 8);
    const sigLen = readUint32LE(data, 12);
    const zipOffset = 16 + pubKeyLen + sigLen;
    if (zipOffset >= data.byteLength) {
      throw new Error("Malformed CRX2 archive: Cryptographic signature headers exceed file length.");
    }
    return data.slice(zipOffset);
  }

  throw new Error(`Unsupported CRX format version (v${version}). DeExtension supports standard CRX3 and legacy CRX2 packages.`);
}

function detectFormat(data: Uint8Array): "crx" | "xpi" | "zip" {
  if (data.byteLength >= 4) {
    const magic = readUint32LE(data, 0);
    if (magic === CRX_MAGIC) return "crx";
    if (data[0] === 0x50 && data[1] === 0x4b) return "zip";
  }
  return "xpi";
}

export async function parseExtension(data: Uint8Array, fileName?: string): Promise<ParsedExtension> {
  if (!data || data.byteLength < 16) {
    throw new Error("The selected package is empty or contains insufficient data to be a valid extension.");
  }

  const format = detectFormat(data);
  const zipData = format === "crx" ? extractZipFromCRX(data) : data;

  let zip;
  try {
    const JSZip = (await import("jszip")).default;
    zip = await JSZip.loadAsync(zipData);
  } catch (err) {
    throw new Error(
      `Failed to decompress archive: The payload appears damaged, password-protected, or truncated (${
        err instanceof Error ? err.message : "decompression error"
      }).`
    );
  }

  const files: ExtensionFile[] = [];

  for (const [path, zipEntry] of Object.entries(zip.files)) {
    if (zipEntry.dir) {
      files.push({
        path: path.endsWith("/") ? path.slice(0, -1) : path,
        content: new Uint8Array(0),
        size: 0,
        isDirectory: true,
      });
    } else {
      const content = await zipEntry.async("uint8array");
      files.push({
        path,
        content,
        size: content.length,
        isDirectory: false,
      });
    }
  }

  if (files.length === 0) {
    throw new Error("The package was decompressed successfully, but it contains 0 files.");
  }

  files.sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
    return a.path.localeCompare(b.path);
  });

  let manifest: Record<string, unknown> | null = null;
  const manifestFile = files.find(
    (f) => f.path === "manifest.json" || f.path.endsWith("/manifest.json")
  );

  if (manifestFile) {
    try {
      manifest = JSON.parse(new TextDecoder().decode(manifestFile.content));
    } catch {
      manifest = null;
    }
  }

  const name =
    (manifest?.name as string) ||
    fileName?.replace(/\.(crx|xpi|zip|nex)$/i, "") ||
    "Unknown Extension";
  const version = (manifest?.version as string) || "—";
  const description = (manifest?.description as string) || "";
  const permissions: string[] = [
    ...((manifest?.permissions as string[]) || []),
    ...((manifest?.host_permissions as string[]) || []),
  ];

  let icon: string | null = null;
  const icons = manifest?.icons as Record<string, string> | undefined;
  if (icons && typeof icons === "object") {
    const largest = Object.entries(icons).sort((a, b) => parseInt(b[0]) - parseInt(a[0]))[0];
    if (largest) {
      const iconPath = largest[1];
      const iconFile = files.find(
        (f) => f.path === iconPath || f.path.endsWith("/" + iconPath)
      );
      if (iconFile) {
        try {
          icon = URL.createObjectURL(new Blob([iconFile.content as unknown as BlobPart]));
        } catch {}
      }
    }
  }

  return {
    name,
    version,
    description,
    manifest,
    files,
    icon,
    permissions,
    source: format === "xpi" ? "xpi" : format === "crx" ? "crx" : "zip",
  };
}
