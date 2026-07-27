export type Variant = {
  id: "primary" | "mono" | "wordmark";
  file: string;
  source: string;
  colour: boolean;
};

export type Logo = {
  slug: string;
  name: string;
  key: string;
  hex: string | null;
  website: string | null;
  guidelines: string | null;
  categories: string[];
  vendors: string[];
  aliases: string[];
  sources: string[];
  variants: Variant[];
  /** Search keywords describing what the brand is or does. */
  tags?: string[];
  /** Curated recognition tier: { categoryId: rank }, rank 1 = most essential. */
  essential?: Record<string, number>;
  /** Artwork is white-on-transparent; the tile must supply a dark backdrop. */
  darkBg?: boolean;
};

export type Category = { id: string; label: string; count: number };

export type LogoIndex = {
  generatedAt: string;
  count: number;
  categories: Category[];
  logos: Logo[];
};

/** A user-saved set of logos, persisted to localStorage. */
export type LogoGroup = {
  id: string;
  name: string;
  slugs: string[];
  createdAt: number;
};
