export interface HexRow {
  offset: string;
  hex: string[];
  ascii: string;
}

export function generateHexDump(bytes: Uint8Array, maxBytes = 4096): HexRow[] {
  const rows: HexRow[] = [];
  const len = Math.min(bytes.length, maxBytes);
  const rowSize = 16;

  for (let i = 0; i < len; i += rowSize) {
    const chunk = bytes.slice(i, i + rowSize);
    const offset = i.toString(16).padStart(8, "0");
    const hex: string[] = [];
    let ascii = "";

    for (let j = 0; j < rowSize; j++) {
      if (j < chunk.length) {
        const b = chunk[j];
        hex.push(b.toString(16).padStart(2, "0"));
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";
      } else {
        hex.push("  ");
      }
    }

    rows.push({ offset, hex, ascii });
  }

  return rows;
}
