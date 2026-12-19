"use client";

import { useState } from "react";
import Link from "next/link";

interface ReviewItem {
  id: string;
  reviewer: string;
  initials: string;
  city: string;
  rating: number;
  headline: string;
  quote: string;
  sizeBought: string;
  shadeBought: string;
  category: "evening" | "coords" | "cocktail";
  dateLabel: string;
  productName: string;
  productSlug: string;
  productImage: string;
}

const REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    reviewer: "Ananya Kapoor",
    initials: "AK",
    city: "Mumbai · Worn in Bali",
    rating: 5,
    headline: "Zero gaps, pure red-carpet drape.",
    quote:
      "Ordered the Beaded Cocktail Dress for a sangeet welcome dinner and the pearl detailing around the sweetheart bodice caught every light. Stretch crepe holds shape comfortably all night.",
    sizeBought: "Size S",
    shadeBought: "Midnight Black",
    category: "evening",
    dateLabel: "Dec 2026",
    productName: "Beaded Cocktail Dress",
    productSlug: "beaded-cocktail-dress",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/beaded-cocktail-dress-1.jpg",
  },
  {
    id: "rev-2",
    reviewer: "Meera Nair",
    initials: "MN",
    city: "Dubai · Worn at Palm Jumeirah",
    rating: 5,
    headline: "Sage lace looks even softer in daylight.",
    quote:
      "The hip draping on the Lace Bodycon Dress is insanely flattering without feeling tight. Unpacked straight from my suitcase with barely a crease and got nonstop compliments.",
    sizeBought: "Size M",
    shadeBought: "Sage Green",
    category: "evening",
    dateLabel: "Dec 2026",
    productName: "Lace Bodycon Dress",
    productSlug: "lace-bodycon-dress",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/lace-bodycon-dress-sage.jpg",
  },
  {
    id: "rev-3",
    reviewer: "Riya Sharma",
    initials: "RS",
    city: "Bengaluru · Airport & Brunch",
    rating: 5,
    headline: "Finally a velour set that actually flares.",
    quote:
      "Took the Deep Burgundy Pocket Co-ord Set for a flight and beach weekend. Plush fabric with deep kangaroo pockets, clean zip finish, and the flared pants elongate your legs effortlessly.",
    sizeBought: "Size S",
    shadeBought: "Deep Burgundy Wine",
    category: "coords",
    dateLabel: "Dec 2026",
    productName: "Pocket Co-ord Set",
    productSlug: "pocket-co-ord-set",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/pocket-co-ord-set-1.jpg",
  },
  {
    id: "rev-4",
    reviewer: "Zoya Khan",
    initials: "ZK",
    city: "New Delhi · Worn in Goa",
    rating: 5,
    headline: "The butterfly back stopped the whole room.",
    quote:
      "From the front it looks effortlessly draped, and then you turn around to crystal fringe and the gold butterfly detail. Fits true to size in M with zero slipping on the halter neck.",
    sizeBought: "Size M",
    shadeBought: "Mocha Taupe",
    category: "cocktail",
    dateLabel: "Dec 2026",
    productName: "Backless Pencil Dress",
    productSlug: "backless-pencil-dress",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/backless-pencil-dress-2.jpg",
  },
  {
    id: "rev-5",
    reviewer: "Naina Mehta",
    initials: "NM",
    city: "London · Worn in Amalfi",
    rating: 5,
    headline: "Light as air with just the right sheer hem.",
    quote:
      "Picked the Wine Burgundy Polka shade in the Sheer Fishtail Dress. The centre ruching smoothes everything around the waist while the sheer lower flare moves like a dream in sea breeze.",
    sizeBought: "Size S",
    shadeBought: "Wine Burgundy Polka",
    category: "cocktail",
    dateLabel: "Dec 2026",
    productName: "Sheer Fishtail Dress",
    productSlug: "sheer-fishtail-dress",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sheer-fishtail-dress-wine.jpg",
  },
  {
    id: "rev-6",
    reviewer: "Tara Verma",
    initials: "TV",
    city: "Gurugram · Sunset Reception",
    rating: 5,
    headline: "Asymmetric cape feels like custom couture.",
    quote:
      "Wore the Sandstone Lace Cape Gown for an outdoor sunset cocktail. The champagne tone looks warm on camera and the lace cape overlay drapes cleanly without needing constant pinning.",
    sizeBought: "Size M",
    shadeBought: "Warm Sandstone",
    category: "evening",
    dateLabel: "Nov 2026",
    productName: "Sandstone Asymmetric Lace Cape Gown",
    productSlug: "sandstone-asymmetric-lace-cape-gown",
    productImage:
      "https://cdn.jsdelivr.net/gh/sandline2026/sandline@main/public/images/products/sandstone-asymmetric-lace-cape-gown-1.jpg",
  },
];

type FilterTab = "all" | "evening" | "cocktail" | "coords";

export default function CustomerReviewsSection() {
  const [filter, setFilter] = useState<FilterTab>("all");

  const visibleReviews =
    filter === "all" ? REVIEWS : REVIEWS.filter((r) => r.category === filter);

  return (
    <section id="reviews" className="client-reviews-section">
      <div className="client-reviews-inner">
        <div className="client-reviews-top reveal">
          <div className="client-reviews-heading">
            <span className="eyebrow">✦ CLIENT DIARIES • VERIFIED SILHOUETTE NOTES</span>
            <h2>Worn, photographed &amp; loved worldwide.</h2>
            <p>
              Real fit notes and fabric impressions from Sandline wardrobes across Mumbai, Dubai, London, and Goa.
            </p>
          </div>

          <div className="reviews-rating-summary-card">
            <div className="rating-score-big">4.9</div>
            <div className="rating-meta-col">
              <div className="rating-stars-gold" aria-label="4.9 out of 5 stars">
                ★★★★★
              </div>
              <div className="rating-count-label">1,420+ Verified Wardrobes</div>
              <div className="rating-fit-note">96% report true-to-size drape</div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="reviews-filter-row reveal">
          {[
            { key: "all", label: "All Looks (6)" },
            { key: "evening", label: "Evening Gowns" },
            { key: "cocktail", label: "Cocktail & Mini" },
            { key: "coords", label: "Lounge & Co-ords" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as FilterTab)}
              className={`reviews-filter-pill ${filter === tab.key ? "active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Reviews Cards Grid */}
        <div className="client-reviews-grid">
          {visibleReviews.map((rev) => (
            <article key={rev.id} className="client-review-card">
              <div className="review-card-top-row">
                <div className="review-stars" aria-label="5 stars">
                  {"★".repeat(rev.rating)}
                </div>
                <span className="review-verified-badge">
                  <span className="verified-dot" /> Verified Buyer · {rev.dateLabel}
                </span>
              </div>

              <h3 className="review-headline">&ldquo;{rev.headline}&rdquo;</h3>
              <p className="review-body">{rev.quote}</p>

              <div className="review-meta-chips">
                <span>{rev.sizeBought}</span>
                <span>{rev.shadeBought}</span>
              </div>

              <div className="review-footer">
                <div className="reviewer-identity">
                  <div className="reviewer-avatar">{rev.initials}</div>
                  <div>
                    <div className="reviewer-name">{rev.reviewer}</div>
                    <div className="reviewer-city">{rev.city}</div>
                  </div>
                </div>

                <Link href={`/product/${rev.productSlug}`} className="review-product-chip">
                  <img src={rev.productImage} alt={rev.productName} loading="lazy" />
                  <span className="review-product-chip-label">Shop →</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
