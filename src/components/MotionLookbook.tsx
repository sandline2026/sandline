"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrency } from "@/context/CurrencyContext";
import { createClient } from "@/../utils/supabase/client";

interface LookbookItem {
  id: string;
  name: string;
  edit: string;
  priceUsd: number;
  image: string;
  slug: string;
  poseLocation: string;
  details: string;
}

const LOOKBOOK_REEL: LookbookItem[] = [
  {
    id: "1",
    name: "Beaded Cocktail Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 201.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/beaded-cocktail-dress-1.jpg",
    slug: "beaded-cocktail-dress",
    poseLocation: "Sunset Gala Cocktail Terrace",
    details: "Strapless midnight stretch crepe adorned with hand-placed pearl & crystal beading",
  },
  {
    id: "2",
    name: "Lace Bodycon Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 38.35,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/lace-bodycon-dress-ivory.jpg",
    slug: "lace-bodycon-dress",
    poseLocation: "Champagne Lagoon Pavilion",
    details: "Sheer floral lace corset bodice flowing into a softly draped bodycon maxi skirt",
  },
  {
    id: "3",
    name: "Backless Pencil Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 42.38,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/backless-pencil-dress-2.jpg",
    slug: "backless-pencil-dress",
    poseLocation: "Amalfi Twilight Rooftop",
    details: "Mocha taupe cold-shoulder cape sleeves with beaded back fringe & gold butterfly motif",
  },
  {
    id: "4",
    name: "Sheer Fishtail Dress",
    edit: "The Resort Evening Edit",
    priceUsd: 24.18,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sheer-fishtail-dress-black.jpg",
    slug: "sheer-fishtail-dress",
    poseLocation: "French Riviera Pier",
    details: "Ruched square-neck polka-dot chiffon melting into a breezy sheer fishtail hem",
  },
  {
    id: "5",
    name: "Pocket Co-ord Set",
    edit: "The Beach Party Edit",
    priceUsd: 34.5,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/pocket-co-ord-set-taupe-1.jpg",
    slug: "pocket-co-ord-set",
    poseLocation: "Private Yacht Lounge",
    details: "Plush velour zip-up hoodie with kangaroo pockets and sculpted flared lounge pants",
  },
  {
    id: "6",
    name: "Noir Off-Shoulder Floral Lace Mermaid Gown",
    edit: "The Resort Evening Edit",
    priceUsd: 35.38,
    image: "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/noir-off-shoulder-floral-lace-mermaid-gown-1.jpg",
    slug: "noir-off-shoulder-floral-lace-mermaid-gown",
    poseLocation: "Monaco Harbor Evening",
    details: "Scalloped eyelash-lace ruffled bodice, mermaid silhouette & sheer flutter sleeves",
  },
];

export default function MotionLookbook() {
  const { formatPrice } = useCurrency();
  const [reel, setReel] = useState<LookbookItem[]>(LOOKBOOK_REEL);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    async function syncLivePrices() {
      try {
        const supabase = createClient();
        const slugs = LOOKBOOK_REEL.map((item) => item.slug);
        const { data } = await supabase
          .from("products")
          .select("slug, selling_price_usd")
          .in("slug", slugs);

        if (data && data.length > 0) {
          const priceMap = new Map(data.map((p: any) => [p.slug, Number(p.selling_price_usd)]));
          setReel((prev) =>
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

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % reel.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPlaying, reel.length]);

  const current = reel[activeIndex] || reel[0];

  return (
    <section className="motion-lookbook-section" style={{ padding: "80px clamp(20px, 5vw, 64px)", background: "#141C19", color: "#FAF8F5", borderRadius: "32px", margin: "40px clamp(12px, 3vw, 36px)", overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "20px", marginBottom: "40px" }}>
        <div>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: "11px", letterSpacing: "2px", color: "#D4A373", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>
            ✦ RUNWAY IN MOTION • RESORT EDITORIAL
          </span>
          <h2 style={{ fontFamily: "Fraunces, serif", fontSize: "clamp(30px, 4.5vw, 52px)", fontWeight: "400", margin: 0 }}>
            Models in Motion.
          </h2>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            style={{
              background: isPlaying ? "rgba(212,163,115,0.2)" : "rgba(255,255,255,0.1)",
              border: "1px solid rgba(212,163,115,0.4)",
              color: "#D4A373",
              padding: "6px 14px",
              borderRadius: "20px",
              fontSize: "12px",
              fontFamily: "'Space Mono', monospace",
              cursor: "pointer",
            }}
          >
            {isPlaying ? "❚❚ Auto-Play" : "▶ Play"}
          </button>
          <div style={{ display: "flex", gap: "6px" }}>
            {reel.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                style={{
                  width: activeIndex === i ? "28px" : "8px",
                  height: "8px",
                  borderRadius: "4px",
                  background: activeIndex === i ? "#D4A373" : "rgba(255,255,255,0.25)",
                  border: "none",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                }}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Motion Stage */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "36px", alignItems: "center" }}>
        
        {/* Left: Cinematic Animated Model Visual Card */}
        <div style={{ position: "relative", borderRadius: "24px", overflow: "hidden", aspectRatio: "3/4", maxHeight: "580px", border: "1px solid rgba(255,255,255,0.12)", background: "#0E1412" }}>
          <img
            key={current.id}
            src={current.image}
            alt={current.name}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top center",
              transformOrigin: "top center",
              animation: "kenburns 4.5s ease-out infinite alternate",
            }}
          />

          {/* Vignette Overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(0deg, rgba(14,20,18,0.9) 0%, rgba(14,20,18,0.2) 50%, transparent 100%)",
              pointerEvents: "none",
            }}
          />

          {/* Live Tag Pill */}
          <div
            style={{
              position: "absolute",
              top: "20px",
              left: "20px",
              background: "rgba(20,28,25,0.75)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(212,163,115,0.4)",
              color: "#FAF8F5",
              padding: "6px 14px",
              borderRadius: "20px",
              fontSize: "11px",
              fontFamily: "'Space Mono', monospace",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#25D366" }} />
            {current.poseLocation}
          </div>

          <div style={{ position: "absolute", top: "20px", right: "20px", background: "rgba(255,255,255,0.92)", color: "#1A1A1A", padding: "6px 14px", borderRadius: "20px", fontSize: "12px", fontFamily: "'Space Mono', monospace", fontWeight: "700" }}>
            {formatPrice(current.priceUsd)}
          </div>

          <div style={{ position: "absolute", bottom: "24px", left: "24px", right: "24px" }}>
            <span style={{ fontSize: "12px", color: "#D4A373", fontFamily: "'Space Mono', monospace", letterSpacing: "1px", textTransform: "uppercase" }}>
              {current.edit}
            </span>
            <h3 style={{ fontFamily: "Fraunces, serif", fontSize: "24px", margin: "4px 0 8px", color: "#FAF8F5" }}>
              {current.name}
            </h3>
            <p style={{ fontSize: "13.5px", color: "rgba(250,248,245,0.75)", margin: "0 0 16px", lineHeight: "1.5" }}>
              {current.details}
            </p>
            <Link
              href={`/product/${current.slug}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "#D4A373",
                color: "#141C19",
                padding: "10px 22px",
                borderRadius: "24px",
                fontSize: "13px",
                fontWeight: "700",
                textDecoration: "none",
                transition: "transform 0.2s ease",
              }}
            >
              Shop This Silhouette →
            </Link>
          </div>
        </div>

        {/* Right: Thumbnails Reel & Collection Quick Selector */}
        <div>
          <div style={{ marginBottom: "24px" }}>
            <span style={{ fontFamily: "'Space Mono', monospace", fontSize: "11px", color: "#8C6D58", textTransform: "uppercase", letterSpacing: "1.5px" }}>
              SELECT SILHOUETTE
            </span>
            <h3 style={{ fontFamily: "Fraunces, serif", fontSize: "28px", margin: "8px 0 16px" }}>
              Featured Runway Poses
            </h3>
            <p style={{ color: "rgba(250,248,245,0.7)", fontSize: "14.5px", lineHeight: "1.7" }}>
              Click any look below to view how our fluid mulberry silks, embroidered poplins, and breezy linens move under natural sunlight.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "28px" }}>
            {reel.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => {
                  setActiveIndex(idx);
                  setIsPlaying(false);
                }}
                style={{
                  position: "relative",
                  borderRadius: "14px",
                  overflow: "hidden",
                  aspectRatio: "3/4",
                  cursor: "pointer",
                  border: activeIndex === idx ? "2px solid #D4A373" : "1px solid rgba(255,255,255,0.1)",
                  transform: activeIndex === idx ? "scale(1.03)" : "scale(1)",
                  transition: "all 0.3s ease",
                  boxShadow: activeIndex === idx ? "0 8px 24px rgba(212,163,115,0.25)" : "none",
                }}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                />
                <div style={{ position: "absolute", inset: 0, background: activeIndex === idx ? "transparent" : "rgba(0,0,0,0.35)" }} />
                <div style={{ position: "absolute", bottom: "6px", left: "8px", right: "8px", fontSize: "10px", color: "white", fontFamily: "'Space Mono', monospace", fontWeight: "600", textShadow: "0 1px 4px rgba(0,0,0,0.8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {item.name.split(" ")[0]}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
            <Link
              href="/shop"
              style={{
                background: "#FAF8F5",
                color: "#141C19",
                padding: "12px 28px",
                borderRadius: "30px",
                fontSize: "14px",
                fontWeight: "700",
                textDecoration: "none",
              }}
            >
              Explore All Silhouettes →
            </Link>
            <Link
              href="/collections/honeymoon"
              style={{
                background: "rgba(255,255,255,0.1)",
                color: "#FAF8F5",
                padding: "12px 24px",
                borderRadius: "30px",
                fontSize: "14px",
                fontWeight: "600",
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              Wedding Night Edit
            </Link>
          </div>
        </div>

      </div>

      <style jsx>{`
        @keyframes kenburns {
          0% {
            transform: scale(1) translate(0, 0);
          }
          100% {
            transform: scale(1.08) translate(-1%, -1%);
          }
        }
      `}</style>
    </section>
  );
}
