"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import ProductPrice from "@/components/ProductPrice";
import WishlistButton from "@/components/WishlistButton";
import { createClient } from "@/../utils/supabase/client";

interface NewOutfit {
  id: string;
  name: string;
  slug: string;
  priceUsd: number;
  image: string;
  category: string;
  sizes: string[];
  badge: string;
}

const NEW_OUTFITS: NewOutfit[] = [
  {
    id: "outfit-sheer-fishtail",
    name: "Sheer Fishtail Dress",
    slug: "sheer-fishtail-dress",
    priceUsd: 24.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sheer-fishtail-dress-brown.jpg",
    category: "The Resort Evening Edit",
    sizes: ["S", "M", "L"],
    badge: "✦ 3 POLKA SHADES",
  },
  {
    id: "outfit-backless-pencil",
    name: "Backless Pencil Dress",
    slug: "backless-pencil-dress",
    priceUsd: 42.38,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/backless-pencil-dress-1.jpg",
    category: "The Resort Evening Edit",
    sizes: ["S", "M", "L"],
    badge: "✦ NEW DROP",
  },
  {
    id: "outfit-beaded-cocktail",
    name: "Beaded Cocktail Dress",
    slug: "beaded-cocktail-dress",
    priceUsd: 201.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/beaded-cocktail-dress-1.jpg",
    category: "The Resort Evening Edit",
    sizes: ["XS", "S", "M", "L", "XL"],
    badge: "✦ 10% + ADDL. 5% OFF",
  },
  {
    id: "outfit-lace-bodycon",
    name: "Lace Bodycon Dress",
    slug: "lace-bodycon-dress",
    priceUsd: 38.35,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/lace-bodycon-dress-sage.jpg",
    category: "The Resort Evening Edit",
    sizes: ["S", "M", "L", "XL"],
    badge: "✦ 4 SHADES LIVE",
  },
  {
    id: "outfit-pocket-coord",
    name: "Pocket Co-ord Set",
    slug: "pocket-co-ord-set",
    priceUsd: 34.5,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/pocket-co-ord-set-1.jpg",
    category: "The Beach Party Edit",
    sizes: ["XS", "S", "L", "XL", "XXL"],
    badge: "✦ 2 LUXE VELOURS",
  },
  {
    id: "outfit-sandstone-cape",
    name: "Sandstone Asymmetric Lace Cape Gown",
    slug: "sandstone-asymmetric-lace-cape-gown",
    priceUsd: 35.5,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sandstone-asymmetric-lace-cape-gown-1.jpg",
    category: "The Resort Evening Edit",
    sizes: ["XS", "S", "M"],
    badge: "✦ LACE CAPE",
  },
];

export default function NewArrivalsSection() {
  const [outfits, setOutfits] = useState<NewOutfit[]>(NEW_OUTFITS);

  useEffect(() => {
    async function syncLivePrices() {
      try {
        const supabase = createClient();
        const slugs = NEW_OUTFITS.map((o) => o.slug);
        const { data } = await supabase
          .from("products")
          .select("slug, selling_price_usd")
          .in("slug", slugs);

        if (data && data.length > 0) {
          const priceMap = new Map(data.map((p: any) => [p.slug, Number(p.selling_price_usd)]));
          setOutfits((prev) =>
            prev.map((item) =>
              priceMap.has(item.slug)
                ? { ...item, priceUsd: priceMap.get(item.slug)! }
                : item
            )
          );
        }
      } catch {
        // Fallback gracefully
      }
    }
    syncLivePrices();
  }, []);

  return (
    <section className="new-arrivals-showcase-section">
      <div className="new-arrivals-header reveal">
        <div className="new-arrivals-badge-row">
          <span className="dot" />
          <span className="new-arrivals-eyebrow">
            ✦ JUST LANDED • SEASON II COUTURE &amp; LOUNGE EDIT
          </span>
        </div>
        <h2 className="new-arrivals-title">New In: Sunset &amp; After Dark.</h2>
        <p className="new-arrivals-subtitle">
          Sculpted lace bodycons, pearl-beaded cocktail silhouettes, polka sheer fishtails, and plush velour co-ords — freshly curated for your next getaway.
        </p>
      </div>

      <div className="new-arrivals-grid reveal">
        {outfits.map((item) => (
          <div key={item.id} className="new-arrival-card">
            {/* Image Box */}
            <div className="new-arrival-img-box">
              <span className="new-arrival-badge">{item.badge}</span>
              <ProductPrice priceUsd={item.priceUsd} className="new-arrival-price-pill" />
              <WishlistButton
                id={item.id}
                name={item.name}
                price={item.priceUsd}
                image={item.image}
                variant="icon"
              />
              <Link href={`/product/${item.slug}`} className="new-arrival-img-link">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="new-arrival-img"
                />
              </Link>
            </div>

            {/* Card Body */}
            <div className="new-arrival-body">
              <span className="new-arrival-category">{item.category}</span>
              <Link href={`/product/${item.slug}`} className="new-arrival-name">
                {item.name}
              </Link>
              <div className="new-arrival-sizes">
                <span>Sizes:</span> {item.sizes.join(" • ")}
              </div>
              {item.slug === "beaded-cocktail-dress" && (
                <div style={{ marginBottom: "10px" }}>
                  <span className="card-offer-strip">10% OFF + Additional 5% OFF</span>
                </div>
              )}
              <Link href={`/product/${item.slug}`} className="new-arrival-cta">
                Shop Silhouette →
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="new-arrivals-footer-bar reveal">
        <Link href="/shop" className="new-arrivals-explore-all-btn">
          View All Curated Silhouettes →
        </Link>
      </div>
    </section>
  );
}
