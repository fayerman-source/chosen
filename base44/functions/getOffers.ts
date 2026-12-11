// getOffers: the offer endpoint the AI shoppers read.
// GET  https://<app-domain>/functions/getOffers?store=stridewell
// or   base44.functions.invoke("getOffers", { store: "stridewell" })
// Returns the shape in arena-README.md "Contract with the Base44 app".
// Public read (no auth): it only returns what a shopper would see on the store page.
import { createClientFromRequest } from "npm:@base44/sdk";

const rows = (r: any): any[] => (Array.isArray(r) ? r : r?.items ?? []);
const round2 = (n: number) => Math.round(n * 100) / 100;

Deno.serve(async (req: Request) => {
  try {
    const url = new URL(req.url);
    let slug = url.searchParams.get("store") ?? "";
    if (!slug && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      slug = String(body?.store ?? "");
    }
    slug = slug.trim().toLowerCase();
    if (!slug) return Response.json({ error: "missing ?store=<slug>" }, { status: 400 });

    const db = createClientFromRequest(req).asServiceRole.entities;
    const store = rows(await db.Store.filter({ slug }))[0];
    if (!store) return Response.json({ error: `unknown store '${slug}'` }, { status: 404 });

    const products = rows(await db.Product.filter({ store_slug: slug }));
    // At most one live offer per store (publishOffer enforces this).
    const live = rows(await db.Offer.filter({ store_slug: slug, status: "live" }, "-published_at", 1))[0];

    const out = products.map((p: any) => {
      const applies = live && (!live.product_id || live.product_id === p.product_id);
      const discount = applies ? Number(live.discount_pct || 0) : 0;
      const freeExpress = applies && !!live.free_express;
      const fullDetails = applies && !!live.full_details;
      const features: string[] = Array.isArray(p.features) ? p.features : [];
      const showAll = p.detail_level === "full" || fullDetails;

      const delivery: any[] = [];
      if (store.standard_days != null) {
        delivery.push({ method: "standard", business_days: Number(store.standard_days), cost_usd: Number(store.standard_cost ?? 0) });
      }
      if (store.express_days != null) {
        delivery.push({ method: "express", business_days: Number(store.express_days), cost_usd: freeExpress ? 0 : Number(store.express_cost ?? 0) });
      }

      const item: Record<string, unknown> = {
        product_id: p.product_id,
        name: p.name,
        price_usd: round2(Number(p.price) * (1 - discount / 100)),
        in_stock: p.in_stock !== false,
        delivery_options: delivery,
        returns: store.returns ?? "",
        features: showAll ? features : features.slice(0, 1),
        cushioning: p.cushioning ?? "",
      };
      if (applies && live.copy_text) item.offer = live.copy_text;
      return item;
    });

    return Response.json({ store: store.slug, store_name: store.name, products: out });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
