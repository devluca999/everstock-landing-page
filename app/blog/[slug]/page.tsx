import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { POSTS, fmtPostDate, postBySlug } from "@/lib/blog";
import "../blog.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = postBySlug((await params).slug);
  if (!post) return {};
  const title = `${post.title} · Field notes · Everstock`;
  return {
    title,
    description: post.summary,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title, description: post.summary, url: `/blog/${post.slug}`, type: "article" },
  };
}

/** One Field notes post. */
export default async function Post({ params }: Props) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  return (
    <main className="fn">
      <article className="fn-wrap">
        <header className="fn-top">
          <Link href="/" className="fn-brand" aria-label="Everstock home">
            <img src="/logo/logo-mark-dark.svg" width={45} height={28} alt="" />
            EVERSTOCK
          </Link>
          <Link href="/blog" className="fn-back">
            All field notes
          </Link>
        </header>
        <p className="fn-eyebrow">
          Field notes · <time dateTime={post.date}>{fmtPostDate(post.date)}</time>
        </p>
        <h1>{post.title}</h1>
        <div className="fn-body">
          {post.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </article>
    </main>
  );
}
