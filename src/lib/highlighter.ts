type Lang = "javascript" | "typescript" | "json" | "html" | "css" | "plain";

const EXT_MAP: Record<string, Lang> = {
  js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript",
  ts: "typescript", tsx: "typescript", mts: "typescript",
  json: "json", jsonc: "json",
  html: "html", htm: "html", xhtml: "html", xml: "html", svg: "html",
  css: "css", scss: "css", less: "css",
};

export function detectLanguage(filename: string): Lang {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  return EXT_MAP[ext] || "plain";
}

function esc(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const JS_KW = new Set(["async","await","break","case","catch","class","const","continue","debugger","default","delete","do","else","export","extends","finally","for","from","function","if","import","in","instanceof","let","new","of","return","static","super","switch","this","throw","try","typeof","var","void","while","with","yield","enum","implements","interface","package","private","protected","public","abstract","as","type","namespace","declare","readonly","keyof","infer","is","satisfies","override"]);
const JS_CONST = new Set(["true","false","null","undefined","NaN","Infinity","globalThis","window","document","console","module","exports","require","process"]);

function hlJS(c: string): string {
  let r = "", i = 0;
  const n = c.length;
  while (i < n) {
    if (c[i] === "/" && c[i+1] === "/") { const e = c.indexOf("\n", i); const s = e === -1 ? c.slice(i) : c.slice(i, e); r += `<span class="token-comment">${esc(s)}</span>`; i += s.length; continue; }
    if (c[i] === "/" && c[i+1] === "*") { const e = c.indexOf("*/", i+2); const s = e === -1 ? c.slice(i) : c.slice(i, e+2); r += `<span class="token-comment">${esc(s)}</span>`; i += s.length; continue; }
    if (c[i] === '"' || c[i] === "'" || c[i] === "`") {
      const q = c[i]; let s = q, j = i+1;
      while (j < n) { if (c[j] === "\\" && q !== "`") { s += c[j]+(c[j+1]||""); j += 2; continue; } s += c[j]; if (c[j] === q) { j++; break; } if (q !== "`" && c[j] === "\n") { j++; break; } j++; }
      r += `<span class="token-string">${esc(s)}</span>`; i = j; continue;
    }
    if (/[0-9]/.test(c[i]) || (c[i] === "." && /[0-9]/.test(c[i+1]||""))) {
      let s = "", j = i;
      if (c[j]==="0"&&(c[j+1]==="x"||c[j+1]==="X")) { s="0x"; j+=2; while(j<n&&/[0-9a-fA-F_]/.test(c[j])){s+=c[j];j++;} }
      else { while(j<n&&/[0-9_.]/.test(c[j])){s+=c[j];j++;} if(j<n&&(c[j]==="e"||c[j]==="E")){s+=c[j];j++;if(j<n&&(c[j]==="+"||c[j]==="-")){s+=c[j];j++;}while(j<n&&/[0-9]/.test(c[j])){s+=c[j];j++;}} }
      if(j<n&&c[j]==="n"){s+="n";j++;}
      r += `<span class="token-number">${esc(s)}</span>`; i = j; continue;
    }
    if (/[a-zA-Z_$]/.test(c[i])) {
      let w = "", j = i; while(j<n&&/[a-zA-Z0-9_$]/.test(c[j])){w+=c[j];j++;}
      if (JS_KW.has(w)) r += `<span class="token-keyword">${esc(w)}</span>`;
      else if (JS_CONST.has(w)) r += `<span class="token-constant">${esc(w)}</span>`;
      else if (j<n&&c[j]==="(") r += `<span class="token-function">${esc(w)}</span>`;
      else if (w[0]===w[0].toUpperCase()&&/[a-z]/.test(w.slice(1))) r += `<span class="token-builtin">${esc(w)}</span>`;
      else r += esc(w);
      i = j; continue;
    }
    if ("{}()[];,.?:".includes(c[i])) { r += `<span class="token-punctuation">${esc(c[i])}</span>`; i++; continue; }
    if ("=+-*/<>!&|^~%".includes(c[i])) { let o="",j=i; while(j<n&&"=+-*/<>!&|^~%?".includes(c[j])){o+=c[j];j++;} r += `<span class="token-operator">${esc(o)}</span>`; i=j; continue; }
    r += esc(c[i]); i++;
  }
  return r;
}

function hlHTML(c: string): string {
  let r = "", i = 0;
  const n = c.length;
  while (i < n) {
    if (c.slice(i,i+4) === "<!--") {
      const e = c.indexOf("-->", i+4); const s = e===-1?c.slice(i):c.slice(i,e+3);
      r += `<span class="token-comment">${esc(s)}</span>`; i+=s.length; continue;
    }
    if (c[i] === "<" && /[a-zA-Z\/!]/.test(c[i+1]||"")) {
      let t = "<", j = i+1;
      while(j<n&&c[j]!==">"){t+=c[j];j++;} if(j<n){t+=">";j++;}
      const inner = t.slice(1,-1);
      const m = inner.match(/^(\/?\s*[a-zA-Z0-9-]+)([\s\S]*)/);
      if (m) {
        const attrs = (m[2]||"").replace(/([a-zA-Z0-9_:-]+)(=)("[^"]*"|'[^']*'|[^\s>]*)/g,
          (_,nm,eq,v) => `<span class="token-attr">${esc(nm)}</span><span class="token-operator">=</span><span class="token-value">${esc(v)}</span>`
        );
        r += `<span class="token-punctuation">&lt;</span><span class="token-tag">${esc(m[1])}</span>${attrs}<span class="token-punctuation">&gt;</span>`;
      } else { r += `<span class="token-tag">${esc(t)}</span>`; }
      i = j; continue;
    }
    r += esc(c[i]); i++;
  }
  return r;
}

function hlCSS(c: string): string {
  let r = "", i = 0;
  const n = c.length;
  while (i < n) {
    if (c[i]==="/"&&c[i+1]==="*") { const e=c.indexOf("*/",i+2); const s=e===-1?c.slice(i):c.slice(i,e+2); r+=`<span class="token-comment">${esc(s)}</span>`; i+=s.length; continue; }
    if (c[i]==='"'||c[i]==="'") { const q=c[i]; let s=q,j=i+1; while(j<n&&c[j]!==q&&c[j]!=="\n"){if(c[j]==="\\"){s+=c[j]+(c[j+1]||"");j+=2;continue;}s+=c[j];j++;} if(j<n&&c[j]===q){s+=c[j];j++;} r+=`<span class="token-string">${esc(s)}</span>`; i=j; continue; }
    if (/[a-zA-Z-]/.test(c[i])) {
      let w="",j=i; while(j<n&&/[a-zA-Z0-9_-]/.test(c[j])){w+=c[j];j++;}
      let k=j; while(k<n&&c[k]===" ")k++;
      if(k<n&&c[k]===":") r+=`<span class="token-property">${esc(w)}</span>`;
      else if(j<n&&c[j]==="(") r+=`<span class="token-function">${esc(w)}</span>`;
      else r+=esc(w);
      i=j; continue;
    }
    if (/[#.@]/.test(c[i])&&(i===0||/[\s{};,]/.test(c[i-1]||" "))) { let s="",j=i; while(j<n&&!/[{;]/.test(c[j])){s+=c[j];j++;} r+=`<span class="token-selector">${esc(s)}</span>`; i=j; continue; }
    if (/[0-9]/.test(c[i])) { let s="",j=i; while(j<n&&/[0-9.%a-zA-Z]/.test(c[j])){s+=c[j];j++;} r+=`<span class="token-number">${esc(s)}</span>`; i=j; continue; }
    if ("{}();:,".includes(c[i])) { r+=`<span class="token-punctuation">${esc(c[i])}</span>`; i++; continue; }
    r += esc(c[i]); i++;
  }
  return r;
}

function hlJSON(c: string): string {
  let r = "", i = 0;
  const n = c.length;
  while (i < n) {
    if (c[i] === '"') {
      let s='"',j=i+1; while(j<n&&c[j]!=='"'){if(c[j]==="\\"){s+=c[j]+(c[j+1]||"");j+=2;continue;}s+=c[j];j++;} if(j<n){s+='"';j++;}
      let k=j; while(k<n&&c[k]===" ")k++;
      if(k<n&&c[k]===":") r+=`<span class="token-property">${esc(s)}</span>`;
      else r+=`<span class="token-string">${esc(s)}</span>`;
      i=j; continue;
    }
    if (/[0-9-]/.test(c[i])) { let s="",j=i; if(c[j]==="-"){s+="-";j++;} while(j<n&&/[0-9.eE+-]/.test(c[j])){s+=c[j];j++;} r+=`<span class="token-number">${esc(s)}</span>`; i=j; continue; }
    if (c.slice(i,i+4)==="true") { r+=`<span class="token-constant">true</span>`; i+=4; continue; }
    if (c.slice(i,i+5)==="false") { r+=`<span class="token-constant">false</span>`; i+=5; continue; }
    if (c.slice(i,i+4)==="null") { r+=`<span class="token-constant">null</span>`; i+=4; continue; }
    if ("{}[]:,".includes(c[i])) { r+=`<span class="token-punctuation">${esc(c[i])}</span>`; i++; continue; }
    r += esc(c[i]); i++;
  }
  return r;
}

export function highlight(code: string, language: Lang): string {
  switch (language) {
    case "javascript": case "typescript": return hlJS(code);
    case "html": return hlHTML(code);
    case "css": return hlCSS(code);
    case "json": return hlJSON(code);
    default: return esc(code);
  }
}
