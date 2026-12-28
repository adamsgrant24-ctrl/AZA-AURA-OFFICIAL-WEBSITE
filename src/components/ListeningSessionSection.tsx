import React, { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Disc3,
  Download,
  Loader2,
  MapPin,
  MessageCircle,
  Radio,
  Shirt,
  Sparkles,
} from "lucide-react";

type Act = {
  id: string;
  numeral: string;
  title: string;
  color: string;
  glow: string;
  book: string;
  album: string;
  look: string;
};

const ACTS: Act[] = [
  {
    id: "violet",
    numeral: "I",
    title: "FEEL THE AURA",
    color: "#c084fc",
    glow: "rgba(168,85,247,.55)",
    book: "Book One of the trilogy",
    album: "Original album, performed live",
    look: "Violet fashion look",
  },
  {
    id: "gold",
    numeral: "II",
    title: "THE AURA EFFECT",
    color: "#f5b82e",
    glow: "rgba(245,184,46,.5)",
    book: "Book Two of the trilogy",
    album: "Original album, performed live",
    look: "Gold fashion look",
  },
  {
    id: "green",
    numeral: "III",
    title: "CARRY THE AURA",
    color: "#4ade80",
    glow: "rgba(34,197,94,.5)",
    book: "Book Three of the trilogy",
    album: "Original album, performed live",
    look: "Green fashion look",
  },
];

type Package = {
  id: string;
  name: string;
  price: string;
  tagline: string;
  accent: string;
  perks: string[];
};

const PACKAGES: Package[] = [
  {
    id: "act",
    name: "Act Partner",
    price: "R25,000",
    tagline: "Own one act — violet, gold or green.",
    accent: "#c084fc",
    perks: [
      "Logo placement for your chosen act",
      "Stage mention during the act",
      "2 social posts/stories tied to the act",
      "2 VIP seats",
      "1 signed trilogy set",
    ],
  },
  {
    id: "official",
    name: "Official Partner",
    price: "R50,000",
    tagline: "Present across all three acts.",
    accent: "#f5b82e",
    perks: [
      "Logo placement across all three acts",
      "Product placement in the gallery",
      "4 social posts/stories and event content",
      "4 VIP seats",
      "2 signed trilogy sets",
    ],
  },
  {
    id: "presenting",
    name: "Presenting Partner",
    price: "R100,000+",
    tagline: "The session, presented by your brand.",
    accent: "#4ade80",
    perks: [
      "“Presented by” naming on the session",
      "Top logo placement, in room and on stream",
      "Livestream branding",
      "8 VIP seats",
      "4 signed trilogy sets",
      "First option on Johannesburg",
    ],
  },
];

type ComparisonRow = { label: string; values: string[] };

const COMPARISON: ComparisonRow[] = [
  { label: "Price", values: ["R25,000", "R50,000", "R100,000+"] },
  {
    label: "Owns",
    values: ["One act — violet, gold or green", "All three acts", "The whole night"],
  },
  {
    label: "Naming",
    values: [
      "“Gold Act Partner” — the act named for your brand",
      "“Official Partner” of the session",
      "The Aura Trilogy Listening Session, presented by [Brand]",
    ],
  },
  {
    label: "Logo",
    values: [
      "On that act's visuals only",
      "On all event visuals",
      "Top logo, biggest, everywhere",
    ],
  },
  {
    label: "Stage mention",
    values: ["Once, before their act", "Before each act", "Opening, each act and closing"],
  },
  {
    label: "Livestream",
    values: [
      "Logo in their act segment",
      "Logo throughout",
      "Presented-by branding on stream open and close",
    ],
  },
  {
    label: "Social content",
    values: ["2 posts/stories", "4 posts/stories", "Full campaign — before, during, after"],
  },
  { label: "VIP seats", values: ["2", "4", "8"] },
  { label: "Signed trilogy sets", values: ["1", "2", "4"] },
  {
    label: "Category exclusivity",
    values: ["In their act only", "Whole event", "Whole event — no rival brand at any level"],
  },
  {
    label: "Johannesburg option",
    values: ["None", "First refusal", "First option locked in"],
  },
];

const IN_KIND = [
  "Drinks",
  "Streetwear & fashion looks",
  "Printing",
  "Livestream production",
  "Photography & media",
  "Hospitality & transport",
];

const ROUTE = ["Cape Town", "Johannesburg", "New York", "Los Angeles", "London"];

function AuraRing({ act, size = 300 }: { act: Act; size?: number }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto shrink-0"
      style={{ width: `min(${size}px, 72vw)`, height: `min(${size}px, 72vw)` }}
    >
      <div
        className="absolute inset-0 rounded-full transition-all duration-700"
        style={{
          border: `2px solid ${act.color}`,
          boxShadow: `0 0 60px ${act.glow}, inset 0 0 60px ${act.glow}`,
        }}
      />
      <div
        className="ls-ring-spin absolute rounded-full transition-all duration-700"
        style={{
          inset: "9%",
          border: `1px dashed ${act.color}`,
          opacity: 0.65,
        }}
      />
      <div
        className="absolute rounded-full transition-all duration-700"
        style={{
          inset: "19%",
          border: `1px solid ${act.color}`,
          opacity: 0.45,
          boxShadow: `inset 0 0 40px ${act.glow}`,
        }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <span
          className="font-ls-display text-sm tracking-[0.45em] transition-colors duration-700"
          style={{ color: act.color }}
        >
          ACT {act.numeral}
        </span>
        <span className="font-ls-display mt-2 text-[clamp(1.15rem,4.5vw,1.7rem)] font-semibold leading-tight tracking-wide">
          {act.title}
        </span>
      </div>
    </div>
  );
}

type ListeningSessionSectionProps = {
  posterUrl: string;
  whatsappWaNumber: string;
  gumroadUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  onExploreBooks: () => void;
};

const PDF_URL = "/downloads/aura-trilogy-listening-session-deck.pdf";
const PDF_FILENAME = "AZA-AURA-Cape-Town-Listening-Session.pdf";

export default function ListeningSessionSection({
  posterUrl,
  whatsappWaNumber,
  gumroadUrl,
  instagramUrl,
  youtubeUrl,
  onExploreBooks,
}: ListeningSessionSectionProps) {
  const [actId, setActId] = useState("violet");
  const [pkgId, setPkgId] = useState("presenting");
  const [pdfStatus, setPdfStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [copiedLink, setCopiedLink] = useState(false);
  const act = ACTS.find((a) => a.id === actId) ?? ACTS[0];
  const pkg = PACKAGES.find((p) => p.id === pkgId) ?? PACKAGES[0];

  const handleDownloadPdf = async () => {
    if (pdfStatus === "loading") return;
    setPdfStatus("loading");
    try {
      const response = await fetch(PDF_URL, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      const blob = new Blob([buffer], { type: "application/pdf" });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = PDF_FILENAME;
      link.rel = "noopener";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      setPdfStatus("done");
      window.setTimeout(() => setPdfStatus("idle"), 3500);
    } catch {
      setPdfStatus("error");
    }
  };

  const handleCopyPdfLink = async () => {
    const absoluteUrl = `${window.location.origin}${PDF_URL}`;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 3000);
    } catch {
      setCopiedLink(false);
    }
  };

  const updatesHref = `https://wa.me/${whatsappWaNumber}?text=${encodeURIComponent(
    "Hi Don Aza-Khem, please keep me updated when the date and tickets for The Aura Trilogy Cape Town Listening Session are announced."
  )}`;
  const sponsorHref = `https://wa.me/${whatsappWaNumber}?text=${encodeURIComponent(
    `Hi Don Aza-Khem, I'm interested in the ${pkg.name} (${pkg.price}) sponsorship package for The Aura Trilogy Cape Town Listening Session.`
  )}`;

  return (
    <div id="event" className="listening-session-scope overflow-x-clip">
      {/* OFFICIAL EVENT POSTER — AT THE TOP */}
      <section className="ls-stars relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-30%] h-[560px] w-[900px] max-w-none -translate-x-1/2 rounded-full opacity-40 blur-3xl transition-all duration-700"
          style={{ background: `radial-gradient(closest-side, ${act.glow}, transparent)` }}
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 sm:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,380px)_1fr]">
            <div className="mx-auto w-full max-w-[380px]">
              <img
                src={posterUrl}
                alt="Don Aza-Khem — The Aura Trilogy: The Listening Session, Cape Town. Venue, date and tickets to be announced."
                referrerPolicy="no-referrer"
                className="block aspect-[4/5] w-full rounded-3xl border border-[var(--ls-line)] object-cover shadow-2xl"
              />
            </div>
            <div>
              <p className="font-ls-display text-xs tracking-[0.4em]" style={{ color: act.color }}>
                OFFICIAL POSTER
              </p>
              <h1 className="font-ls-display mt-3 text-[clamp(2rem,5.5vw,3.2rem)] font-bold leading-[1.08]">
                A rap album listening session experience
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ls-muted)] sm:text-lg">
                Three books, three acts — Violet, Gold, and Green — bringing together DJs,
                performers, fashion, and media at Youngblood Africa, Bree Street. Date and
                tickets will be announced soon.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={updatesHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-[#12081f] transition-transform hover:-translate-y-0.5"
                  style={{ background: act.color, boxShadow: `0 0 28px ${act.glow}` }}
                >
                  <MessageCircle size={17} /> Get Event Updates
                </a>
                <button
                  type="button"
                  onClick={onExploreBooks}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-6 py-3 text-sm font-bold transition-colors hover:border-[var(--ls-muted)]"
                >
                  <BookOpen size={17} /> Explore The Trilogy
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={pdfStatus === "loading"}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-6 py-3 text-sm font-bold transition-colors hover:border-[var(--ls-gold)] hover:text-[var(--ls-gold)] disabled:opacity-60"
                >
                  {pdfStatus === "loading" ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : pdfStatus === "done" ? (
                    <Check size={17} className="text-[var(--ls-green)]" />
                  ) : (
                    <Download size={17} />
                  )}
                  {pdfStatus === "loading"
                    ? "Preparing PDF…"
                    : pdfStatus === "done"
                    ? "PDF Downloaded"
                    : "Download PDF Deck"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyPdfLink}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--ls-line)] bg-transparent px-5 py-3 text-sm font-semibold text-[var(--ls-muted)] transition-colors hover:border-[var(--ls-muted)] hover:text-[var(--ls-ink)]"
                >
                  {copiedLink ? <Check size={16} className="text-[var(--ls-green)]" /> : <Copy size={16} />}
                  {copiedLink ? "Link Copied" : "Copy PDF Link"}
                </button>
              </div>
              {pdfStatus === "error" && (
                <p className="mt-3 text-xs text-rose-300">
                  Couldn&apos;t start the download in this preview window. Use <strong>Copy PDF Link</strong> and open it directly in a browser tab.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* HERO & THREE-ACT SWITCHER */}
      <section className="relative overflow-hidden border-t border-[var(--ls-line)]">
        <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-bold uppercase tracking-[0.28em] text-[var(--ls-muted)]">
            <span>Don Aza-Khem</span>
            <span className="inline-flex items-center gap-2">
              <Radio size={14} style={{ color: act.color }} />
              Streamed live
            </span>
          </div>

          <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr]">
            <div>
              <p className="font-ls-display text-sm tracking-[0.5em] text-[var(--ls-muted)]">
                THE AURA TRILOGY
              </p>
              <h2 className="font-ls-display mt-3 text-[clamp(2.4rem,8vw,4.6rem)] font-bold leading-[1.04]">
                Cape Town
                <br />
                Listening Session
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ls-muted)] sm:text-lg">
                Not a normal book launch. A three-act gallery event — three books,
                three original albums, three fashion looks — performed in one room
                and streamed to the world.
              </p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} style={{ color: act.color }} />
                  Youngblood Africa, Bree Street
                </span>
                <span className="text-[var(--ls-muted)]">3-storey gallery, Cape Town</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[var(--ls-muted)]">
                <Calendar size={15} style={{ color: act.color }} />
                <span>Date &amp; tickets:</span>
                <strong className="font-bold text-[var(--ls-ink)]">To Be Announced</strong>
              </div>
            </div>
            <AuraRing act={act} />
          </div>

          {/* ACT SWITCHER */}
          <div className="mt-12 grid gap-3 sm:grid-cols-3" role="tablist" aria-label="The three acts">
            {ACTS.map((a) => {
              const active = a.id === actId;
              return (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActId(a.id)}
                  className="cursor-pointer rounded-2xl border p-5 text-left transition-all duration-300"
                  style={{
                    borderColor: active ? a.color : "var(--ls-line)",
                    background: active ? "var(--ls-surface2)" : "rgba(16,11,31,.55)",
                    boxShadow: active ? `0 0 34px ${a.glow}` : "none",
                  }}
                >
                  <span
                    className="font-ls-display text-xs tracking-[0.4em]"
                    style={{ color: a.color }}
                  >
                    ACT {a.numeral}
                  </span>
                  <span className="font-ls-display mt-2 block text-lg font-semibold leading-snug sm:text-xl">
                    {a.title}
                  </span>
                  <span className="mt-4 block space-y-1.5 text-sm text-[var(--ls-muted)]">
                    <span className="flex items-center gap-2">
                      <BookOpen size={14} style={{ color: a.color }} /> {a.book}
                    </span>
                    <span className="flex items-center gap-2">
                      <Disc3 size={14} style={{ color: a.color }} /> {a.album}
                    </span>
                    <span className="flex items-center gap-2">
                      <Shirt size={14} style={{ color: a.color }} /> {a.look}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-sm text-[var(--ls-muted)]">
            Each act carries its own sponsor.{" "}
            <span className="font-semibold" style={{ color: act.color }}>
              Act {act.numeral} — {act.title}
            </span>{" "}
            is open for an Act Partner.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">

        {/* SPONSOR PACKAGES */}
        <section id="sponsors" aria-labelledby="packages-heading" className="scroll-mt-24 border-t border-[var(--ls-line)] py-14">
          <h2
            id="packages-heading"
            className="font-ls-display text-[clamp(1.7rem,5vw,2.6rem)] font-bold leading-tight"
          >
            Sponsor packages
          </h2>

          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {PACKAGES.map((p) => {
              const active = p.id === pkgId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPkgId(p.id)}
                  aria-pressed={active}
                  className="cursor-pointer rounded-2xl border p-6 text-left transition-all duration-300"
                  style={{
                    borderColor: active ? p.accent : "var(--ls-line)",
                    background: active ? "var(--ls-surface2)" : "var(--ls-surface)",
                    boxShadow: active ? `0 0 34px ${p.accent}44` : "none",
                  }}
                >
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-[0.24em]"
                    style={{ color: p.accent }}
                  >
                    {p.name}
                  </span>
                  <span className="font-ls-display mt-3 block text-[clamp(1.9rem,6vw,2.5rem)] font-bold leading-none">
                    {p.price}
                  </span>
                  <span className="mt-3 block text-sm leading-relaxed text-[var(--ls-muted)]">
                    {p.tagline}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="mt-3 rounded-2xl border border-[var(--ls-line)] bg-[var(--ls-surface)] p-6 sm:p-8"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-ls-display text-xl font-semibold sm:text-2xl">
                {pkg.name} — {pkg.price}
              </h3>
              <span className="text-sm text-[var(--ls-muted)]">{pkg.tagline}</span>
            </div>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {pkg.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-3 text-[15px] leading-relaxed">
                  <Check size={18} className="mt-0.5 shrink-0" style={{ color: pkg.accent }} />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <a
                href={sponsorHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-[#12081f] transition-transform hover:-translate-y-0.5"
                style={{ background: pkg.accent, boxShadow: `0 0 24px ${pkg.accent}55` }}
              >
                <MessageCircle size={16} /> Enquire About {pkg.name}
              </a>
            </div>
          </div>

          {/* COMPARISON */}
          <div className="mt-10">
            <h3 className="font-ls-display text-xl font-semibold sm:text-2xl">
              What each level actually owns
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ls-muted)]">
              Act rents one colour. Official rents the room. Presenting rents the
              name of the night.
            </p>

            <div className="mt-6 divide-y divide-[var(--ls-line)] overflow-hidden rounded-2xl border border-[var(--ls-line)]">
              <div className="hidden grid-cols-[1.1fr_1fr_1fr_1fr] bg-[var(--ls-surface2)] sm:grid">
                <span className="p-4" aria-hidden="true" />
                {PACKAGES.map((p) => (
                  <span
                    key={p.id}
                    className="p-4 text-sm font-extrabold uppercase tracking-[0.14em]"
                    style={{ color: p.accent }}
                  >
                    {p.name}
                  </span>
                ))}
              </div>
              {COMPARISON.map((row, i) => (
                <div
                  key={row.label}
                  className={`grid sm:grid-cols-[1.1fr_1fr_1fr_1fr] ${
                    i % 2 ? "bg-[var(--ls-surface)]" : "bg-[rgba(16,11,31,.55)]"
                  }`}
                >
                  <span className="p-3 text-[13px] font-extrabold uppercase tracking-[0.12em] text-[var(--ls-muted)] sm:p-4">
                    {row.label}
                  </span>
                  <div className="grid grid-cols-3 sm:contents">
                    {row.values.map((value, j) => (
                      <span key={PACKAGES[j].id} className="p-3 text-sm leading-relaxed sm:p-4">
                        <span
                          className="mb-1 block text-[10px] font-extrabold uppercase tracking-[0.14em] sm:hidden"
                          style={{ color: PACKAGES[j].accent }}
                        >
                          {PACKAGES[j].name.replace(" Partner", "")}
                        </span>
                        {value}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.22em] text-[var(--ls-muted)]">
              <Sparkles size={15} style={{ color: "var(--ls-gold)" }} />
              In-kind partners
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {IN_KIND.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-4 py-2 text-sm font-semibold"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ROUTE */}
        <section aria-labelledby="route-heading" className="border-t border-[var(--ls-line)] py-14">
          <h2
            id="route-heading"
            className="font-ls-display text-[clamp(1.7rem,5vw,2.6rem)] font-bold leading-tight"
          >
            Cape Town to the world
          </h2>
          <p className="mt-3 max-w-xl leading-relaxed text-[var(--ls-muted)]">
            Cape Town is the first room. Sponsors who come in now hold first option
            as the trilogy travels.
          </p>
          <ol className="mt-9 flex flex-col gap-0 sm:flex-row sm:items-start">
            {ROUTE.map((city, i) => (
              <li key={city} className="relative flex-1 pb-7 pl-8 last:pb-0 sm:pb-0 sm:pl-0 sm:pr-4 sm:pt-8">
                <span
                  aria-hidden="true"
                  className="absolute left-[5px] top-2 h-full w-px bg-[var(--ls-line)] sm:left-0 sm:top-[5px] sm:h-px sm:w-full"
                  style={{ display: i === ROUTE.length - 1 ? "none" : undefined }}
                />
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1 h-[11px] w-[11px] rounded-full sm:top-0"
                  style={{
                    background: i === 0 ? act.color : "var(--ls-bg)",
                    border: `2px solid ${i === 0 ? act.color : "var(--ls-muted)"}`,
                    boxShadow: i === 0 ? `0 0 16px ${act.glow}` : "none",
                  }}
                />
                <span
                  className={`font-ls-display block text-base font-semibold leading-snug sm:text-lg ${
                    i === 0 ? "" : "text-[var(--ls-muted)]"
                  }`}
                >
                  {city}
                </span>
                {i === 0 && (
                  <span className="mt-1 block text-xs font-bold uppercase tracking-[0.2em]" style={{ color: act.color }}>
                    First session
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* CONTACT / CTA */}
        <section className="border-t border-[var(--ls-line)] py-14">
          <h2 className="font-ls-display text-[clamp(1.7rem,5vw,2.6rem)] font-bold leading-tight">
            Carry the aura with us
          </h2>
          <p className="mt-3 max-w-xl leading-relaxed text-[var(--ls-muted)]">
            Act, Official and Presenting partnerships are open now, ahead of the
            public announcement.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={gumroadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-extrabold text-[#12081f] transition-transform hover:-translate-y-0.5"
              style={{ background: act.color, boxShadow: `0 0 28px ${act.glow}` }}
            >
              donazakhem.gumroad.com
              <ArrowUpRight size={16} />
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-6 py-3.5 text-sm font-bold transition-colors hover:border-[var(--ls-muted)]"
            >
              Instagram @aza_khem2026
              <ArrowUpRight size={16} />
            </a>
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-6 py-3.5 text-sm font-bold transition-colors hover:border-[var(--ls-muted)]"
            >
              YouTube @Donaza-khem
              <ArrowUpRight size={16} />
            </a>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfStatus === "loading"}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--ls-line)] bg-[var(--ls-surface)] px-6 py-3.5 text-sm font-bold transition-colors hover:border-[var(--ls-gold)] hover:text-[var(--ls-gold)] disabled:opacity-60"
            >
              {pdfStatus === "loading" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : pdfStatus === "done" ? (
                <Check size={16} className="text-[var(--ls-green)]" />
              ) : (
                <Download size={16} />
              )}
              {pdfStatus === "loading"
                ? "Preparing PDF…"
                : pdfStatus === "done"
                ? "PDF Downloaded"
                : "Download PDF Deck"}
            </button>
            <button
              type="button"
              onClick={handleCopyPdfLink}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--ls-line)] bg-transparent px-5 py-3.5 text-sm font-semibold text-[var(--ls-muted)] transition-colors hover:border-[var(--ls-muted)] hover:text-[var(--ls-ink)]"
            >
              {copiedLink ? <Check size={16} className="text-[var(--ls-green)]" /> : <Copy size={16} />}
              {copiedLink ? "Link Copied" : "Copy PDF Link"}
            </button>
          </div>
          <p className="font-ls-display mt-14 text-center text-xs tracking-[0.45em] text-[var(--ls-muted)]">
            FEEL THE AURA † THE AURA EFFECT † CARRY THE AURA
          </p>
        </section>
      </div>
    </div>
  );
}
