import { NextRequest, NextResponse } from "next/server";
import { MARKETPLACE_ITEMS, type MarketplaceItem } from "@/lib/marketplace-data";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase() || "";
  const store = searchParams.get("store")?.toLowerCase() || "all";
  const category = searchParams.get("category")?.toLowerCase() || "all";

  let filtered: MarketplaceItem[] = MARKETPLACE_ITEMS;

  if (store !== "all") {
    filtered = filtered.filter((item) => item.store === store);
  }

  if (category !== "all") {
    filtered = filtered.filter((item) => item.category === category);
  }

  if (q) {
    filtered = filtered.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.slugOrId.toLowerCase().includes(q)
    );
  }

  const liveAmoResults: MarketplaceItem[] = [];

  if (q && q.length >= 2 && (store === "all" || store === "firefox")) {
    try {
      const amoRes = await fetch(
        `https://addons.mozilla.org/api/v5/addons/search/?q=${encodeURIComponent(q)}&page_size=6`,
        { headers: { Accept: "application/json" } }
      );
      if (amoRes.ok) {
        const data = await amoRes.json();
        if (data.results && Array.isArray(data.results)) {
          for (const item of data.results) {
            const exists = filtered.some((f) => f.slugOrId.toLowerCase() === item.slug.toLowerCase());
            if (!exists) {
              liveAmoResults.push({
                id: `amo-${item.id}`,
                name: typeof item.name === "object" ? Object.values(item.name)[0] as string : String(item.name),
                slugOrId: item.slug,
                store: "firefox",
                category: "utilities",
                description:
                  typeof item.summary === "object"
                    ? (Object.values(item.summary)[0] as string)
                    : String(item.summary || ""),
                author: item.authors?.[0]?.name || "Mozilla Developer",
                users: item.average_daily_users ? `${Math.round(item.average_daily_users / 1000)}K+` : "1K+",
                rating: item.ratings?.average ? Number(item.ratings.average.toFixed(1)) : 4.5,
                icon: item.icon_url || undefined,
                version: item.current_version?.version || undefined,
              });
            }
          }
        }
      }
    } catch {}
  }

  const combined = [...filtered, ...liveAmoResults];

  return NextResponse.json({
    total: combined.length,
    results: combined,
  });
}
