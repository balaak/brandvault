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
