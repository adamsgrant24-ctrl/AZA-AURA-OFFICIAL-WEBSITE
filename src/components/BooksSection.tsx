import React from "react";
import { ArrowUpRight, BookOpen, Layers, Sparkles } from "lucide-react";

const GUMROAD_STORE_URL = "https://donazakhem.gumroad.com";
const TRILOGY_URL = "https://donazakhem.gumroad.com/l/aura-trilogy";

type Book = {
  id: string;
  bookNumber: string;
  title: string;
  subtitle: string;
  edition: string;
  formatMeta: string;
  priceLabel: string;
  priceNote?: string;
  summary: string;
  cover: string;
  url: string;
  accentBorder: string;
  accentText: string;
  accentBg: string;
};

const BOOKS: Book[] = [
  {
    id: "feel-the-aura",
    bookNumber: "Book 1",
    title: "FEEL THE AURA",
    subtitle: "How Presence Turns Pain Into Power",
    edition: "Violet Edition",
    formatMeta: "12 chapters · PDF",
    priceLabel: "$9.99+",
    priceNote: "Pay what you want",
    summary:
      "How you carry pain without letting pain carry you. Twelve chapters built around discipline, faith, and formation — each one closing a circle until you leave whole.",
    cover: "/src/assets/images/books/feel_the_aura_thumb.jpg",
    url: "https://donazakhem.gumroad.com/l/feel-the-aura",
    accentBorder: "border-purple-500/40",
    accentText: "text-purple-300",
    accentBg: "bg-purple-950/50",
  },
  {
    id: "the-aura-effect",
    bookNumber: "Book 2",
    title: "THE AURA EFFECT",
    subtitle: "How Rooms Feel Your Presence",
    edition: "Gold Edition",
    formatMeta: "78 pages · PDF",
    priceLabel: "$9.99",
    summary:
      "You do not enter a room neutral — the room feels you first. How you walk, talk, dress, and carry atmosphere while building the character behind the effect.",
    cover: "/src/assets/images/books/the_aura_effect_thumb.jpg",
    url: "https://donazakhem.gumroad.com/l/the-aura-effect",
    accentBorder: "border-[var(--gold)]/45",
    accentText: "text-[var(--gold)]",
    accentBg: "bg-[#221a0d]",
  },
  {
    id: "carry-the-aura",
    bookNumber: "Book 3",
    title: "CARRY THE AURA",
    subtitle: "How Presence Becomes Legacy",
    edition: "Green Edition",
    formatMeta: "24 chapters · PDF",
    priceLabel: "$9.99",
    summary:
      "Carry it into a new city, money, contracts, love, family, and legacy without losing yourself. Includes Carry This practices after every chapter.",
    cover: "/src/assets/images/books/carry_the_aura_thumb.jpg",
    url: "https://donazakhem.gumroad.com/l/carry-the-aura",
    accentBorder: "border-emerald-500/40",
    accentText: "text-emerald-300",
    accentBg: "bg-emerald-950/50",
  },
];

export default function BooksSection() {
  return (
    <section
      id="books"
      aria-labelledby="books-heading"
      className="scroll-mt-24 border-y-2 border-[var(--gold)]/35 bg-gradient-to-b from-[#130f1a] via-[#0b0910] to-[#0a100c]"
    >
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/45 bg-[#1d1813] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)]">
              <BookOpen size={14} /> Books · Digital Library
            </p>
            <h2 id="books-heading" className="display text-[clamp(2.1rem,5.5vw,3.8rem)] font-black leading-[0.95]">
              THE <span className="gold-text">AURA TRILOGY</span>
            </h2>
            <p className="mt-3 max-w-2xl text-[var(--muted)]">
              Feel it. Rooms feel it. Carry it. Presence, discipline, faith and
              legacy — Cape Town to the world. Sold separately from clothing as
              instant PDF downloads on Gumroad.
            </p>
          </div>
          <a
            href={GUMROAD_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-[var(--gold)] hover:text-[var(--gold-2)]"
          >
            Visit Gumroad Store <ArrowUpRight size={17} />
          </a>
        </div>

        {/* Complete Trilogy Bundle Banner */}
        <article className="card-hover mt-8 overflow-hidden rounded-3xl border border-[var(--gold)]/40 bg-gradient-to-br from-[#19130c] via-[#120e0a] to-[#0d0a07]">
          <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gold)] px-3 py-1 text-xs font-black uppercase tracking-wider text-black">
                  <Sparkles size={13} /> Complete Bundle
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-black/50 px-3 py-1 text-xs font-semibold text-[var(--cream)]">
                  <Layers size={13} className="text-[var(--gold)]" /> 3 Books · 48 Chapters · PDF
                </span>
              </div>
              <h3 className="display mt-4 text-[clamp(1.75rem,3.6vw,2.6rem)] font-black leading-[1.02]">
                THE AURA TRILOGY: Feel It. Rooms Feel It. Carry It
              </h3>
              <p className="mt-3 max-w-xl leading-relaxed text-[var(--muted)]">
                Get all three books together — Violet, Gold, and Green — in one
                instant download. Save $4.98 compared to buying each book
                individually.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <div className="flex items-baseline gap-2.5">
                  <strong className="display text-3xl font-black text-[var(--gold)]">
                    $24.99
                  </strong>
                  <span className="text-sm font-semibold text-[var(--muted)] line-through">
                    $29.97
                  </span>
                </div>
                <a
                  href={TRILOGY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-bold text-black hover:bg-[var(--gold-2)]"
                >
                  Buy the Full Trilogy <ArrowUpRight size={18} />
                </a>
              </div>
            </div>

            {/* Composed 3-book dark showcase using the real Gumroad covers */}
            <div className="relative flex items-center justify-center py-4 sm:py-6">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(168,85,247,0.22),transparent_42%),radial-gradient(circle_at_50%_50%,rgba(227,185,89,0.22),transparent_45%),radial-gradient(circle_at_80%_50%,rgba(34,197,94,0.2),transparent_42%)]"
              />
              <div className="relative flex items-center justify-center -space-x-6 sm:-space-x-8">
                <img
                  src={BOOKS[0].cover}
                  alt="Book 1: Feel the Aura"
                  className="h-44 w-44 -rotate-6 rounded-2xl border border-purple-500/40 bg-black object-cover shadow-2xl transition-transform duration-300 hover:z-20 hover:-translate-y-2 hover:rotate-0 sm:h-52 sm:w-52"
                />
                <img
                  src={BOOKS[1].cover}
                  alt="Book 2: The Aura Effect"
                  className="z-10 h-52 w-52 rounded-2xl border border-[var(--gold)]/60 bg-black object-cover shadow-2xl transition-transform duration-300 hover:z-20 hover:-translate-y-2 sm:h-60 sm:w-60"
                />
                <img
                  src={BOOKS[2].cover}
                  alt="Book 3: Carry the Aura"
                  className="h-44 w-44 rotate-6 rounded-2xl border border-emerald-500/40 bg-black object-cover shadow-2xl transition-transform duration-300 hover:z-20 hover:-translate-y-2 hover:rotate-0 sm:h-52 sm:w-52"
                />
              </div>
            </div>
          </div>
        </article>

        {/* Individual Trilogy Books */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {BOOKS.map((book) => (
            <article
              key={book.id}
              id={book.id}
              className="card-hover flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--line)]/70 bg-black px-4 py-3">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${book.accentBorder} ${book.accentBg} ${book.accentText}`}
                >
                  {book.bookNumber} · {book.edition}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {book.formatMeta}
                </span>
              </div>
              <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-black">
                <img
                  src={book.cover}
                  alt={`${book.title}: ${book.subtitle}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="display text-xl font-black leading-tight">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-[var(--cream)]/90">
                      {book.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <strong className="block text-lg text-[var(--gold)]">
                      {book.priceLabel}
                    </strong>
                    {book.priceNote && (
                      <span className="block text-[11px] text-[var(--muted)]">
                        {book.priceNote}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--muted)]">
                  {book.summary}
                </p>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                  Instant Download · Gumroad
                </p>
                <a
                  href={book.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 text-sm font-bold text-black hover:bg-[var(--gold-2)]"
                >
                  Buy on Gumroad <ArrowUpRight size={17} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
