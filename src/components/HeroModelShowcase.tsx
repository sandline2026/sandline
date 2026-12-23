import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrency } from "@/context/CurrencyContext";
import { createClient } from "@/../utils/supabase/client";

interface HeroLook {
  id: string;
  name: string;
  edit: string;
  priceUsd: number;
  image: string;
  slug: string;
  badge: string;
}

const HERO_LOOKS: HeroLook[] = [
  {
    id: "1",
    name: "Beaded Cocktail Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 201.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/beaded-cocktail-dress-1.jpg",
    slug: "beaded-cocktail-dress",
    badge: "✦ 10% + ADDITIONAL 5% OFF",
  },
  {
    id: "2",
    name: "Lace Bodycon Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 38.35,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/lace-bodycon-dress-sage.jpg",
    slug: "lace-bodycon-dress",
    badge: "✦ 4 SHADES AVAILABLE",
  },
  {
    id: "3",
    name: "Backless Pencil Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 42.38,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/backless-pencil-dress-1.jpg",
    slug: "backless-pencil-dress",
    badge: "✦ STATEMENT BACK",
  },
  {
    id: "4",
    name: "Sheer Fishtail Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 24.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sheer-fishtail-dress-wine.jpg",
    slug: "sheer-fishtail-dress",
    badge: "✦ 3 POLKA SHADES",
  },
];

export default function HeroModelShowcase() {
  const { formatPrice } = useCurrency();
  const [looks, setLooks] = useState<HeroLook[]>(HERO_LOOKS);
  const [selectedId, setSelectedId] = useState<string>(HERO_LOOKS[0].id);

  useEffect(() => {
    async function syncLivePrices() {
      try {
        const supabase = createClient();
        const slugs = HERO_LOOKS.map((l) => l.slug);
        const { data } = await supabase
          .from("products")
          .select("slug, selling_price_usd")
          .in("slug", slugs);

        if (data && data.length > 0) {
          const priceMap = new Map(data.map((p: any) => [p.slug, Number(p.selling_price_usd)]));
          setLooks((prev) =>
            prev.map((look) =>
              priceMap.has(look.slug)
                ? { ...look, priceUsd: priceMap.get(look.slug)! }
                : look
            )
          );
        }
      } catch {
        // Fallback gracefully
      }
    }
    syncLivePrices();
  }, []);

  const selectedLook = looks.find((l) => l.id === selectedId) || looks[0];

  return (
    <div className="hero-model-stage">
      {/* Main Model Editorial Card */}
      <div className="hero-editorial-card">
        <Link href={`/product/${selectedLook.slug}`} style={{ display: "block", textDecoration: "none", color: "inherit" }}>
          <div className="hero-img-wrap">
            <img
              key={selectedLook.id}
              src={selectedLook.image}
              alt={selectedLook.name}
              className="hero-model-img"
            />
            {/* Gradient Vignette */}
            <div className="hero-card-vignette" />
          </div>

          {/* Floating Pill Badges */}
          <div className="hero-floating-pill top-left">
            <span className="live-dot" />
            {selectedLook.badge}
          </div>

          <div className="hero-floating-pill top-right price-badge">
            {formatPrice(selectedLook.priceUsd)}
          </div>

          {/* Bottom Card Details */}
          <div className="hero-card-bottom">
            <span className="hero-card-edit">{selectedLook.edit}</span>
            <h3 className="hero-card-title">{selectedLook.name}</h3>
            <span className="hero-card-cta">Explore Look →</span>
          </div>
        </Link>

        {/* Thumbnail Selector at Bottom */}
        <div className="hero-thumb-strip">
          {looks.map((look) => (
            <button
              key={look.id}
              onClick={(e) => {
                e.preventDefault();
                setSelectedId(look.id);
              }}
              className={`hero-thumb-btn ${selectedLook.id === look.id ? "active" : ""}`}
              aria-label={look.name}
            >
              <img src={look.image} alt={look.name} />
            </button>
          ))}
        </div>
      </div>

      {/* Floating Trust Accent Tag */}
      <div className="hero-trust-tag">
        <span className="star">★</span>
        <div>
          <strong>4.9 / 5 Atelier Rating</strong>
          <span>New Couture Drop • 1,420+ Wardrobes</span>
        </div>
      </div>
    </div>
  );
}
