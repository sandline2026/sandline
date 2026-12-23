"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import ProductPrice from "@/components/ProductPrice";
import { createClient } from "@/../utils/supabase/client";

interface LookItem {
  id: string;
  image: string;
  location: string;
  caption: string;
  productName: string;
  productSlug: string;
  priceUsd: number;
  collection: string;
}

const INSTAGRAM_LOOKS: LookItem[] = [
  {
    id: "look-1",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/beaded-cocktail-dress-1.jpg",
    location: "Dubai Marina, UAE",
    caption: "Pearl-crusted sweetheart bodice and a statement slit made for skyline cocktails ✨🖤",
    productName: "Beaded Cocktail Dress",
    productSlug: "beaded-cocktail-dress",
    priceUsd: 201.18,
    collection: "The Resort Evening Edit",
  },
  {
    id: "look-2",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/lace-bodycon-dress-sage.jpg",
    location: "Uluwatu, Bali",
    caption: "Soft sage floral lace meeting liquid-smooth hip draping under golden hour 🌿✨",
    productName: "Lace Bodycon Dress",
    productSlug: "lace-bodycon-dress",
    priceUsd: 38.35,
    collection: "The Resort Evening Edit",
  },
  {
    id: "look-3",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/backless-pencil-dress-2.jpg",
    location: "Goa Coastline, India",
    caption: "Crystal spine fringe & sequined butterfly back stealing every sunset frame 🦋✨",
    productName: "Backless Pencil Dress",
    productSlug: "backless-pencil-dress",
    priceUsd: 42.38,
    collection: "The Resort Evening Edit",
  },
  {
    id: "look-4",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sheer-fishtail-dress-wine.jpg",
    location: "Positano, Italy",
    caption: "Wine burgundy polka chiffon ruching into a breezy sheer fishtail hem 🍷🌙",
    productName: "Sheer Fishtail Dress",
    productSlug: "sheer-fishtail-dress",
    priceUsd: 24.18,
    collection: "The Resort Evening Edit",
  },
  {
    id: "look-5",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/cape-co-ord-set-1.jpg",
    location: "Lake Como, Italy",
    caption: "Effortless two-piece drape built for warm twilight terraces and late dinners 🥂",
    productName: "Cape Co-ord Set",
    productSlug: "cape-co-ord-set",
    priceUsd: 32.8,
    collection: "The Beach Party Edit",
  },
  {
    id: "look-6",
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/ruffle-slip-dress-1.jpg",
    location: "Mumbai, India",
    caption: "Asymmetric ivory lace trim & layered ruffle hem tailored for after-hours soirees 🤍",
    productName: "Ruffle Slip Dress",
    productSlug: "ruffle-slip-dress",
    priceUsd: 30.65,
    collection: "The Resort Evening Edit",
  },
];

export default function InstagramFeed() {
  const [looks, setLooks] = useState<LookItem[]>(INSTAGRAM_LOOKS);
  const [selectedLook, setSelectedLook] = useState<LookItem | null>(null);

  useEffect(() => {
    async function syncLivePrices() {
      try {
        const supabase = createClient();
        const slugs = INSTAGRAM_LOOKS.map((l) => l.productSlug);
        const { data } = await supabase
          .from("products")
          .select("slug, selling_price_usd")
          .in("slug", slugs);

        if (data && data.length > 0) {
          const priceMap = new Map(data.map((p: any) => [p.slug, Number(p.selling_price_usd)]));
          setLooks((prev) =>
            prev.map((item) =>
              priceMap.has(item.productSlug)
                ? { ...item, priceUsd: priceMap.get(item.productSlug)! }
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
    <section className="instagram-feed-section">
      {/* Section Header */}
      <div className="instagram-feed-header">
        <div className="insta-header-copy">
          <div className="insta-eyebrow">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
            </svg>
            <span>@SANDLINE.STORE ON INSTAGRAM</span>
          </div>
          <h2 className="insta-title">Moments from every horizon.</h2>
          <p className="insta-subtitle">
            From golden hour in Santorini to beachfront sunsets in Bali. Tag <strong>#SandlineEscape</strong> to be featured in our resort edit.
          </p>
        </div>

        <a
          href="https://www.instagram.com/sandline.store"
          target="_blank"
          rel="noopener noreferrer"
          className="insta-follow-btn"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
          </svg>
          <span>Follow @sandline.store</span>
        </a>
      </div>

      {/* 6-Grid Instagram Gallery */}
      <div className="instagram-grid">
        {looks.map((look) => (
          <div
            key={look.id}
            className="insta-grid-item"
            onClick={() => setSelectedLook(look)}
          >
            <div className="insta-img-wrap">
              <img src={look.image} alt={look.productName} loading="lazy" />
              
              {/* Instagram Hover / Tap Overlay */}
              <div className="insta-overlay">
                <div className="insta-location-tag">
                  <span>📍</span>
                  <span>{look.location}</span>
                </div>
                <div className="insta-shop-pill">
                  <span>Shop This Look →</span>
                </div>
              </div>

              {/* Instagram Floating Icon Badge */}
              <div className="insta-icon-badge">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* "Shop The Look" Modal Drawer */}
      {selectedLook && (
        <div
          className="shop-look-modal-backdrop"
          onClick={() => setSelectedLook(null)}
        >
          <div
            className="shop-look-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="shop-look-header">
              <div className="shop-look-user-row">
                <div className="shop-look-avatar">
                  <img src="/images/logo-emblem-transparent.png" alt="Sandline" />
                </div>
                <div>
                  <div className="shop-look-username">sandline.store ✦</div>
                  <div className="shop-look-loc">📍 {selectedLook.location}</div>
                </div>
              </div>
              <button
                type="button"
                className="shop-look-close-btn"
                onClick={() => setSelectedLook(null)}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="shop-look-body">
              <div className="shop-look-photo-side">
                <img src={selectedLook.image} alt={selectedLook.productName} />
              </div>

              <div className="shop-look-info-side">
                <div className="shop-look-tagline">{selectedLook.collection}</div>
                <h3 className="shop-look-prod-title">{selectedLook.productName}</h3>
                <p className="shop-look-caption">&ldquo;{selectedLook.caption}&rdquo;</p>

                <div className="shop-look-price-row">
                  <span className="price-label">Price:</span>
                  <ProductPrice priceUsd={selectedLook.priceUsd} className="shop-look-price-tag" />
                </div>

                <div className="shop-look-actions">
                  <Link
                    href={`/product/${selectedLook.productSlug}`}
                    className="shop-look-cta-btn"
                    onClick={() => setSelectedLook(null)}
                  >
                    SHOP THIS SILHOUETTE →
                  </Link>

                  <a
                    href="https://www.instagram.com/sandline.store"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shop-look-insta-link"
                  >
                    View on Instagram @sandline.store ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
