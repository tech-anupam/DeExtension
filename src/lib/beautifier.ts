export function beautifyJS(code: string): string {
  let result = "";
  let indent = 0;
  let inString = false;
  let stringChar = "";
  let inComment = false;
  let inLineComment = false;
  let i = 0;
  const tab = "  ";

  const newline = () => "\n" + tab.repeat(indent);

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1] || "";

    if (inLineComment) {
      result += ch;
      if (ch === "\n") inLineComment = false;
      i++;
      continue;
    }

    if (inComment) {
      result += ch;
      if (ch === "*" && next === "/") {
        result += "/";
        i += 2;
        inComment = false;
      } else {
        i++;
      }
      continue;
    }

    if (inString) {
      result += ch;
      if (ch === "\\" && i + 1 < code.length) {
        result += next;
        i += 2;
        continue;
      }
      if (ch === stringChar) inString = false;
      i++;
      continue;
    }

    if (ch === '"' || ch === "'" || ch === "`") {
      inString = true;
      stringChar = ch;
      result += ch;
      i++;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      result += "//";
      i += 2;
      continue;
    }

    if (ch === "/" && next === "*") {
      inComment = true;
      result += "/*";
      i += 2;
      continue;
    }

    if (ch === "{") {
      result += " {";
      indent++;
      result += newline();
      i++;
      continue;
    }

    if (ch === "}") {
      indent = Math.max(0, indent - 1);
      result += newline() + "}";
      if (next !== "," && next !== ";" && next !== ")" && next !== "}" && next !== "else"[0]) {
        result += newline();
      }
      i++;
      continue;
    }

    if (ch === "[") {
      result += "[";
      const lookAhead = code.slice(i + 1, i + 60);
      if (lookAhead.includes("\n") || lookAhead.length > 50) {
        indent++;
        result += newline();
      }
      i++;
      continue;
    }

    if (ch === "]") {
      indent = Math.max(0, indent - 1);
      result += newline() + "]";
      i++;
      continue;
    }

    if (ch === ";") {
      result += ";";
      if (next !== "}" && next !== "\n") {
        result += newline();
      }
      i++;
      continue;
    }

    if (ch === ",") {
      result += ",";
      if (next !== "\n" && next !== " ") {
        result += " ";
      }
      i++;
      continue;
    }

    if (ch === ":" && next !== ":") {
      result += ": ";
      i++;
      while (i < code.length && code[i] === " ") i++;
      continue;
    }

    if (ch === " " || ch === "\t") {
      if (result.length > 0 && result[result.length - 1] !== " " && result[result.length - 1] !== "\n") {
        result += " ";
      }
      i++;
      continue;
    }

    if (ch === "\n" || ch === "\r") {
      i++;
      continue;
    }

    result += ch;
    i++;
  }

  return result.replace(/\n\s*\n\s*\n/g, "\n\n").trim();
}

export function beautifyCSS(code: string): string {
  let result = "";
  let indent = 0;
  let i = 0;
  const tab = "  ";

  while (i < code.length) {
    const ch = code[i];

    if (ch === "{") {
      result += " {\n";
      indent++;
      result += tab.repeat(indent);
      i++;
      while (i < code.length && (code[i] === " " || code[i] === "\n" || code[i] === "\r")) i++;
      continue;
    }

    if (ch === "}") {
      indent = Math.max(0, indent - 1);
      result = result.trimEnd() + "\n" + tab.repeat(indent) + "}\n";
      if (indent === 0) result += "\n";
      i++;
      while (i < code.length && (code[i] === " " || code[i] === "\n" || code[i] === "\r")) i++;
      continue;
    }

    if (ch === ";") {
      result += ";\n" + tab.repeat(indent);
      i++;
      while (i < code.length && (code[i] === " " || code[i] === "\n" || code[i] === "\r")) i++;
      continue;
    }

    if (ch === ":" && code[i - 1] !== ":" && code[i + 1] !== ":") {
      result += ": ";
      i++;
      while (i < code.length && code[i] === " ") i++;
      continue;
    }

    result += ch;
    i++;
  }

  return result.replace(/\n\s*\n\s*\n/g, "\n\n").trim();
}

export function beautifyJSON(code: string): string {
  try {
    return JSON.stringify(JSON.parse(code), null, 2);
  } catch {
    return code;
  }
}

export function isMinified(code: string): boolean {
  const lines = code.split("\n");
  if (lines.length <= 3 && code.length > 500) return true;
  const avgLen = code.length / Math.max(lines.length, 1);
  if (avgLen > 200 && lines.length < 20) return true;
  return false;
}

export function beautify(code: string, filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (["js", "mjs", "cjs", "jsx", "ts", "tsx"].includes(ext)) return beautifyJS(code);
  if (["css", "scss", "less"].includes(ext)) return beautifyCSS(code);
  if (["json", "jsonc"].includes(ext)) return beautifyJSON(code);
  return code;
}
