export type StoreCategorySlug =
  | "dresses"
  | "sets"
  | "jeans"
  | "tops"
  | "bottoms"
  | "accessories";

export interface CategoryMeta {
  slug: StoreCategorySlug;
  label: string;
  title: string;
  description: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    slug: "dresses",
    label: "Dresses",
    title: "Dresses & Gowns.",
    description:
      "Lace bodycons, pearl-beaded cocktail silhouettes, breezy slips, and resort evening gowns.",
  },
  {
    slug: "sets",
    label: "Coord Sets",
    title: "Coord Sets.",
    description:
      "Matching two-piece and three-piece linen, crochet, satin, and plush velour lounge sets.",
  },
  {
    slug: "jeans",
    label: "Jeans & Denim",
    title: "Jeans & Denim.",
    description:
      "Artisan-embroidered flares, wide-leg denims, and statement pearl-fringed jackets.",
  },
  {
    slug: "tops",
    label: "Tops",
    title: "Tops & Blouses.",
    description:
      "Backless silk satin halters, crisp embroidered poplins, and handcrafted crochet tops.",
  },
  {
    slug: "bottoms",
    label: "Bottoms",
    title: "Bottoms.",
    description:
      "Standalone shorts, mini and denim skirts, culottes, and breezy wide-leg resort pants.",
  },
  {
    slug: "accessories",
    label: "Beach Accessories",
    title: "Beach Accessories.",
    description:
      "Handwoven wide-brim straw sun hats and resort fedoras crafted for coastal sun.",
  },
];

const CATEGORY_ALIASES: Record<string, StoreCategorySlug> = {
  dresses: "dresses",
  dress: "dresses",
  sets: "sets",
  matching_sets: "sets",
  coords: "sets",
  jeans: "jeans",
  denim: "jeans",
  tops: "tops",
  bottoms: "bottoms",
  accessories: "accessories",
};

export function normalizeCategoryParam(raw?: string | null): StoreCategorySlug | null {
  if (!raw) return null;
  return CATEGORY_ALIASES[raw.toLowerCase().trim()] ?? null;
}

export function getCategoryMeta(slug: StoreCategorySlug): CategoryMeta {
  return CATEGORY_LIST.find((c) => c.slug === slug) ?? CATEGORY_LIST[0];
}

/**
 * Classifies a product strictly into a single storefront category.
 * Evaluated in priority order using word boundaries so Co-ord Sets never
 * leak into Bottoms/Tops/Dresses, and words like "Rosette" never match "set".
 */
export function classifyProductCategory(name: string): StoreCategorySlug {
  const n = (name || "").trim();

  if (/\b(hat|fedora|straw|accessory|bag|scarf)\b/i.test(n)) {
    return "accessories";
  }

  if (/\b(set|co-ord|tracksuit)\b/i.test(n)) {
    return "sets";
  }

  if (/\b(dress|gown|slip|romper|jumpsuit|swimsuit)\b/i.test(n)) {
    return "dresses";
  }

  if (/\b(shorts|skirt|culotte|bermuda|pants|trouser|trousers|palazzo)\b/i.test(n)) {
    return "bottoms";
  }

  if (/\b(jeans|denim)\b/i.test(n)) {
    return "jeans";
  }

  if (/\b(top|blouse|shirt|overshirt|cami|halter|pullover|bralette|jacket)\b/i.test(n)) {
    return "tops";
  }

  return "dresses";
}
