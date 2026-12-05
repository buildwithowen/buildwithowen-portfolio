import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import s from "./proposal.module.css";
import VideoPreview from "./VideoPreview";
import PreviewAccess from "./PreviewAccess";
import { canView, getSession } from "@/lib/rze-preview";

export const metadata: Metadata = {
  title: "Video Advertising Proposal | RZE Travel & Tours | Build With Owen",
  description: "A creative services proposal prepared for RZE Travel & Tours by Build With Owen.",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: "/sampleadscreative/rze-travel-tours" },
  openGraph: {
    title: "Video Advertising Proposal | RZE Travel & Tours",
    description: "Prepared by Build With Owen.",
    url: "/sampleadscreative/rze-travel-tours",
  },
};

const scope = [
  "Video editing & scene sequencing",
  "Motion effects & transitions",
  "Subtitles",
  "Voice-over integration",
  "Background music",
  "Brand styling",
];
const terms = [
  "Client must supply their own media or AI-generated images.",
  "Three revision rounds are included per creative.",
  "Additional revisions or AI generation beyond the agreed scope are subject to prior approval and separate quotation.",
  "Media, music and voice-over assets must be cleared for commercial advertising use.",
];

export const dynamic = "force-dynamic";

export default async function RzeProposal({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const { access } = await searchParams;
  let allowed = false;
  let reason = access;
  try { allowed = await canView(await getSession()); }
  catch { reason = "unavailable"; }
  if (!allowed) return <PreviewAccess reason={reason} />;
  return (
    <div className={s.page}>
      <a className="skip-link" href="#proposal">Skip to proposal</a>
      <header className={s.header}>
        <div className={s.wrap}>
          <Link href="/" className={s.brand} aria-label="Build With Owen home">
            <Image src="/images/build-with-owen-logo.png" alt="" width={40} height={40} priority />
            <span>Build With <strong>Owen<span className="blue">.</span></strong></span>
          </Link>
          <span className={s.headerLabel}>CREATIVE SERVICES / PROPOSAL</span>
        </div>
      </header>
      <main id="proposal">
        <section className={s.hero} aria-labelledby="proposal-title">
          <div className={s.wrap}>
            <p className="eyebrow">PREPARED FOR RZE TRAVEL &amp; TOURS</p>
            <h1 id="proposal-title">Video advertising<span className="blue">. </span><br />Built for your next journey<span className="blue">.</span></h1>
            <p className={s.heroCopy}>Premium short-form video creatives designed to promote Japan tours to Filipino audiences across Facebook and Instagram.</p>
            <VideoPreview />
            <div className={s.heroMeta}><span>Video Advertising Proposal</span><span>By Build With Owen</span></div>
          </div>
        </section>
        <div className={`${s.wrap} ${s.content}`}>
          <section aria-labelledby="investment-title">
            <div className={s.sectionHead}>
              <div><p className="eyebrow">01 / YOUR INVESTMENT</p><h2 id="investment-title">Clear scope. Clear pricing<span className="blue">.</span></h2></div>
              <p>Per video creative.</p>
            </div>
            <div className={s.pricing}>
              <article className={s.priceCard}>
                <span className={s.label}>VIDEO EDITING FEE</span>
                <p className={s.price}>₱4,550</p>
                <p>Per video creative, including up to three rounds of revisions.</p>
                <span className={s.cardFoot}>Editing &amp; brand styling</span>
              </article>
              <article className={`${s.priceCard} ${s.optional}`}>
                <span className={s.label}>OPTIONAL AI VIDEO GENERATION</span>
                <p className={s.price}>₱4,000<span>+</span></p>
                <p>Additional fee for a minimum of five AI-generated video clips. Generation is token-based; additional usage may incur extra charges.</p>
                <span className={s.cardFoot}>Optional addition</span>
              </article>
            </div>
            <div className={s.total}><p>Minimum combined fee with AI video generation</p><strong>₱8,550 <span>per creative</span></strong></div>
          </section>
          <section className={s.scope} aria-labelledby="scope-title">
            <div><p className="eyebrow">02 / THE CREATIVE WORK</p><h2 id="scope-title">From footage to<br />finished creative<span className="blue">.</span></h2><p className={s.support}>Scope of work</p></div>
            <ul className={s.scopeList}>{scope.map((item, i) => <li key={item}><span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{item}</li>)}</ul>
          </section>
          <section className={s.terms} aria-labelledby="terms-title">
            <div><p className="eyebrow">03 / WORKING TOGETHER</p><h2 id="terms-title">Terms &amp; requirements<span className="blue">.</span></h2></div>
            <ul>{terms.map(term => <li key={term}>{term}</li>)}</ul>
          </section>
          <section className={s.next} aria-labelledby="next-title">
            <div><p className="eyebrow">LET’S BUILD SOMETHING THAT MATTERS</p><h2 id="next-title">Let’s talk about your creative<span className="blue">.</span></h2><p>RZE Travel &amp; Tours · Video advertising</p></div>
            <a className="button" href="mailto:info@buildwithowen.com?subject=RZE%20Travel%20%26%20Tours%20%E2%80%94%20Video%20Advertising%20Proposal">Discuss this proposal</a>
          </section>
        </div>
      </main>
      <footer className={s.footer}><div className={s.wrap}><span>Build With Owen<span className="blue">.</span></span><a href="mailto:info@buildwithowen.com">info@buildwithowen.com</a></div></footer>
    </div>
  );
}
