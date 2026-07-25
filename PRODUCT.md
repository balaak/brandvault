# Product

## Register

brand

## Users

Designers, developers and founders who need a brand's logo *right now* and don't
want to fight for it. The context is almost always mid-task and impatient: a deck
slide needs the client's mark, a landing page needs an integrations row, a
comparison table needs twelve competitor icons. They arrive knowing the brand
name and wanting an SVG in under ten seconds.

The secondary job is bulk: assembling a set — "every AI lab", "our whole stack",
"the fintechs we're pitching against" — and taking the group away in one file.
That's the job no existing free tool does well, and it's the reason to come back.

## Product Purpose

A searchable directory of 4,772 company logos, all sourced from CC0/MIT
collections, served as clean SVG with no signup, no credits, no watermark and no
ad slots.

Success is: type a brand name, get the mark, leave. Measured in seconds-to-copy,
not sessions or pageviews. A visitor who leaves in fifteen seconds with what they
came for is the win condition, not a bounce.

The differentiator over Simple Icons and SVGL is **selection** — multi-select
across search and category, save as a named group, export the group as one ZIP.

## Brand Personality

Precise, quiet, fast.

The interface should feel like a well-made tool rather than a product being
marketed at you. Confidence expressed through restraint: generous whitespace,
one accent colour used only where it means something, typography doing the
hierarchy work instead of boxes and dividers. No exclamation marks, no "🚀", no
growth-hack copy. Labels are nouns and verbs, not slogans.

The logos supply all the colour this site needs. The chrome's job is to get out
of their way.

## Anti-references

- **Generic AI-startup landing.** Purple-blue gradients, gradient text,
  glassmorphism, floating 3D blobs, tiny uppercase tracked eyebrows above every
  section, hero-metric stat rows. The 2026 default.
- **Icon-dump / free-download sites** (Flaticon, Freepik). Ad slots, cluttered
  sidebars, aggressive download CTAs, SEO filler at the page bottom, fake
  urgency. Cheap and untrustworthy.
- **Characterless Tailwind template.** Default shadcn everything, zinc-on-white,
  identical 8px radius on every surface, no point of view.
- **Heavy dark developer-tool aesthetic.** Terminal green, monospace as a
  personality, charcoal + neon. The opposite of the intended feel.

## Design Principles

1. **The logos are the colour.** Site chrome stays pure white and near-black so
   4,772 brand palettes never fight the UI. Accent appears only on selection,
   focus and active filters — under 10% of any screen.
2. **Seconds-to-copy is the metric.** Every interaction is judged on whether it
   shortens the path from landing to clipboard. Search focuses on load. Copy is
   one click from the grid, never buried behind a detail page.
3. **Show the thing, not a description of the thing.** A logo directory proves
   itself by rendering logos. The hero shows real marks, not an illustration of
   marks.
4. **Restraint is the brand.** When a decision is between adding and removing,
   remove. No section exists to fill space.
5. **Honest about provenance.** Every logo carries its source, its licence and a
   link to the brand's own usage guidelines. Trademarks belong to their owners
   and the site says so plainly rather than hiding it in a footer.

## Accessibility & Inclusion

- WCAG 2.2 AA. Body text ≥4.5:1, large text ≥3:1 — verified, not assumed. The
  muted grey is `oklch(0.48 0 0)` specifically because lighter greys fail.
- Full keyboard operation: `/` focuses search, arrows move the grid, space
  toggles selection, `Esc` clears. Visible focus rings on every interactive
  element — the amber accent doubles as the focus colour.
- `prefers-reduced-motion` is handled in two layers, because they cover different
  things: `MotionConfig reducedMotion="user"` for JS-driven motion, and a
  separate `@media (prefers-reduced-motion: reduce)` block for the CSS keyframe
  grid stagger, which MotionConfig cannot reach.
- Selection state is never colour-only — a checkmark badge carries it too, for
  colour-blind users.
- Every logo tile has an accessible name; decorative SVG is `aria-hidden` with
  the brand name supplied as text.
- Touch: hover-revealed actions are rendered permanently below `lg`, since touch
  devices have no hover and would otherwise be locked out.
