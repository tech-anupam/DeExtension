import { NextRequest, NextResponse } from "next/server";

function getChromeUrl(id: string, os = "win", arch = "x86-64", prodversion = "130.0.0.0"): string {
  const osParam = encodeURIComponent(os);
  const archParam = encodeURIComponent(arch);
  const prodParam = encodeURIComponent(prodversion);
  return `https://clients2.google.com/service/update2/crx?response=redirect&prod=${osParam}&prodarch=${archParam}&prodversion=${prodParam}&acceptformat=crx3&x=id%3D${id}%26installsource%3Dondemand%26uc`;
}

async function getFirefoxUrl(slug: string): Promise<string | null> {
  try {
    const res = await fetch(`https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(slug)}/`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.current_version?.file?.url || null;
  } catch {
    return null;
  }
}

function getEdgeUrl(id: string): string {
  return `https://edge.microsoft.com/extensionwebstorebase/v1/crx?response=redirect&x=id%3D${id}%26installsource%3Dondemand%26uc`;
}

function getOperaUrl(id: string): string {
  return `https://addons.opera.com/extensions/download/${encodeURIComponent(id)}/`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const store = searchParams.get("store")?.toLowerCase();
  const id = searchParams.get("id")?.trim();
  const os = searchParams.get("os") || "win";
  const arch = searchParams.get("arch") || "x86-64";
  const prodversion = searchParams.get("prodversion") || "130.0.0.0";

  if (!store || !id) {
    return NextResponse.json(
      { error: "Missing required 'store' or 'id' parameter.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  let url: string | null = null;
  let extSuffix = "crx";
  const storeLabel = store === "chrome" ? "Chrome Web Store" : store === "firefox" ? "Firefox Add-ons (AMO)" : store === "edge" ? "Microsoft Edge Add-ons" : "Opera Add-ons";

  if (store === "chrome") {
    url = getChromeUrl(id, os, arch, prodversion);
    extSuffix = "crx";
  } else if (store === "firefox") {
    url = await getFirefoxUrl(id);
    extSuffix = "xpi";
    if (!url) {
      return NextResponse.json(
        {
          error: `Add-on '${id}' was not found on Mozilla Add-ons (AMO). Please verify the slug or ID.`,
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }
  } else if (store === "edge") {
    url = getEdgeUrl(id);
    extSuffix = "crx";
  } else if (store === "opera") {
    url = getOperaUrl(id);
    extSuffix = "crx";
  } else {
    return NextResponse.json(
      { error: `Unsupported store identifier: '${store}'.`, code: "UNSUPPORTED_STORE" },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(20000),
    });

    if (res.status === 204 || res.status === 404) {
      return NextResponse.json(
        {
          error: `Extension '${id}' was not found on ${storeLabel}. It may be private, unlisted, or removed by the author.`,
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `${storeLabel} responded with HTTP ${res.status}: ${res.statusText}`,
          code: "UPSTREAM_ERROR",
        },
        { status: res.status }
      );
    }

    const buffer = await res.arrayBuffer();

    if (buffer.byteLength < 16) {
      return NextResponse.json(
        {
          error: `Empty package returned by ${storeLabel}. The extension may not be compatible with target platform (${os}/${arch}).`,
          code: "EMPTY_PACKAGE",
        },
        { status: 422 }
      );
    }

    const firstFourBytes = new Uint8Array(buffer.slice(0, 4));
    const magic = String.fromCharCode(...firstFourBytes);
    const isCrx = magic === "Cr24";
    const isZip = firstFourBytes[0] === 0x50 && firstFourBytes[1] === 0x4b;

    if (!isCrx && !isZip) {
      const textPreview = new TextDecoder().decode(buffer.slice(0, 100));
      if (textPreview.includes("<html") || textPreview.includes("<!DOCTYPE")) {
        return NextResponse.json(
          {
            error: `${storeLabel} returned an HTML error page instead of a package binary. The extension may require authentication or is restricted.`,
            code: "UPSTREAM_HTML_ERROR",
          },
          { status: 403 }
        );
      }
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": res.headers.get("content-type") || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${id}.${extSuffix}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return NextResponse.json(
      {
        error: isTimeout
          ? `Connection to ${storeLabel} timed out after 20 seconds. Please check your network and try again.`
          : `Failed to download package: ${err instanceof Error ? err.message : "Network error"}`,
        code: isTimeout ? "TIMEOUT" : "FETCH_FAILED",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
