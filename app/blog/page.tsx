import type { Metadata } from "next";
import Link from "next/link";
import { POSTS, fmtPostDate } from "@/lib/blog";
import "./blog.css";

const TITLE = "Field notes · Everstock";
const DESCRIPTION = "Notes from the Everstock founders on supply work: bills, suppliers, stock and warranty claims.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/blog" },
  twitter: { title: TITLE, description: DESCRIPTION },
};

/** Field notes, the founders' blog (lib/blog.ts holds the posts). */
export default function Blog() {
  return (
    <main className="fn">
      <div className="fn-wrap">
        <header className="fn-top">
          <Link href="/" className="fn-brand" aria-label="Everstock home">
            <img src="/logo/logo-mark-dark.svg" width={45} height={28} alt="" />
            EVERSTOCK
          </Link>
          <Link href="/" className="fn-back">
            Back to the site
          </Link>
        </header>
        <p className="fn-eyebrow">The Everstock blog</p>
        <h1>Field notes</h1>
        <p className="fn-intro">Notes from the founders on supply work: bills, suppliers, stock and warranty claims.</p>
        {POSTS.length ? (
          <ul className="fn-list">
            {POSTS.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`}>
                  <span className="fn-date">{fmtPostDate(p.date)}</span>
                  <h2>{p.title}</h2>
                  <p className="fn-sum">{p.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fn-empty">The first notes are on their way.</p>
        )}
      </div>
    </main>
  );
}
