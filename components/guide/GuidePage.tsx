import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Panel } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/Button";
import { EXAM_FORMAT } from "@/lib/exam-format";
import { ORGANIZATION, jsonLd } from "@/lib/seo";
import { GUIDES, SITE_URL, type Guide } from "@/lib/site";

const date = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

/** Layout of a public article: breadcrumb, text, sources, a way into the free tryout and links to the other guides. */
export function GuidePage({ guide, heading, intro, sources, children }: { guide: Guide; heading: string; intro: ReactNode; sources: { name: string; href: string }[]; children: ReactNode }) {
  const url = `${SITE_URL}${guide.path}`;
  const data = {
    "@graph": [
      ORGANIZATION,
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        image: `${SITE_URL}/opengraph-image.png`,
        datePublished: guide.published,
        dateModified: guide.updated,
        inLanguage: "id-ID",
        mainEntityOfPage: url,
        author: { "@id": ORGANIZATION["@id"] },
        publisher: { "@id": ORGANIZATION["@id"] },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: guide.label, item: url },
        ],
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      <Navbar />
      <main className="container pb-16 pt-6 md:pb-24 md:pt-10">
        <article className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted">
            <Link href="/" className="hover:text-ink">Beranda</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            <span aria-current="page">{guide.label}</span>
          </nav>
          <h1 className="mt-4 text-3xl font-medium leading-tight sm:text-5xl">{heading}</h1>
          <p className="mt-3 text-xs text-muted">
            Diperbarui <time dateTime={guide.updated}>{date(guide.updated)}</time>
          </p>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-ink">{intro}</div>
          {children}

          <Panel className="mt-12 p-6 sm:p-8">
            <h2 className="text-2xl font-medium">Ukur kemampuanmu dengan tryout gratis</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Tryout SKD #1 berisi {EXAM_FORMAT.questionsPerTryout} soal dengan waktu {EXAM_FORMAT.minutes} menit. Skormu langsung dibandingkan dengan
              ambang batas tiap subtes, lengkap dengan pembahasan.
            </p>
            <Link href="/daftar?next=%2Ftryout" className={buttonClass("green", "lg", "mt-5")}>Daftar dan coba gratis</Link>
          </Panel>

          <section className="mt-12">
            <h2 className="text-xl font-medium">Baca juga</h2>
            <ul className="mt-4 space-y-2">
              {Object.values(GUIDES)
                .filter((g) => g.path !== guide.path)
                .map((g) => (
                  <li key={g.path}>
                    <Link href={g.path} className="inline-flex items-start gap-2 text-sm font-semibold text-brand-700 hover:underline">
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {g.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </section>

          <section className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-muted">
            <h2 className="font-sans text-xs font-semibold text-ink">Sumber</h2>
            <ul className="mt-2 space-y-1">
              {sources.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">{s.name}</a>
                </li>
              ))}
            </ul>
            <p className="mt-3">
              TryoutApp bukan situs resmi BKN. Ketentuan dapat berubah, jadi selalu cocokkan dengan pengumuman di{" "}
              <a href="https://sscasn.bkn.go.id" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">sscasn.bkn.go.id</a>{" "}
              dan situs instansi yang kamu lamar.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}

export function GuideSection({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-12 scroll-mt-20">
      <h2 className="text-2xl font-medium leading-tight sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink sm:text-base">{children}</div>
    </section>
  );
}

export function GuideTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-xs">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-3 font-semibold sm:px-4">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="px-3 py-3 align-top font-semibold sm:px-4">{c}</th>
                ) : (
                  <td key={j} className="px-3 py-3 align-top text-muted sm:px-4">{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GuideList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-brand-600">
      {items.map((it, i) => <li key={i}>{it}</li>)}
    </ul>
  );
}
