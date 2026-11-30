/**
 * Field notes (/blog): the founders' blog (Luca, 2026-11-25). Linked from the home page's footer
 * first; it joins the top nav once there are three or more posts. Posts are added here by hand,
 * newest first. Copy rules as the site: third person for Everstock, no dashes, no exclamation
 * marks, no emoji.
 */
export type Post = {
  slug: string;
  title: string;
  /** ISO date, e.g. "2026-12-02" */
  date: string;
  summary: string;
  /** Paragraphs, plain text. */
  body: string[];
};

export const POSTS: Post[] = [];

export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);

export const fmtPostDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
