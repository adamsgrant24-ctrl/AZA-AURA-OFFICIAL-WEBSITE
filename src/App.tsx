import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Instagram, Mail, MapPin, Minus, Plus, Radio, ShoppingBag, Truck, X, Youtube, Ruler, RotateCcw, Sparkles } from "lucide-react";
import LiveStudio from "./components/LiveStudio";
import BooksSection from "./components/BooksSection";
import PhoneCameraSender from "./components/PhoneCameraSender";
import type { FeaturedMerchItem } from "./types/merch";

const goldFireHoodieUrl = "/assets/aistudio/2feea529e5a14512-image_20261216_013254_bf42f1ed.webp";
const auraSilhouetteTeeUrl = "/assets/aistudio/1530f588a9d3b534-image_20261216_013254_1_db31eafb.webp";
const cptWorldSetUrl = "/assets/aistudio/1c52a0a15704bfc3-image_20261216_013251_f5c4d993.webp";
const tourHoodieUrl = "/assets/aistudio/dd22fb702ca983c0-image_20261216_013831_4166e22c.webp";
const varsityJacketUrl = "/assets/aistudio/6425e9dfa1712eb0-image_20261216_013829_982775c5.webp";
const cargoPantsUrl = "/assets/aistudio/89c9b6b95fdaeac1-image_20261216_013825_5feb78f0.webp";
const beanieTeeSetUrl = "/assets/aistudio/b693982e00857b71-image_20261216_013829_1_e9336160.webp";
const heroUrl = "/assets/aistudio/6166a39edc6b5ff5-image_20261216_015300_813cbbfe.webp";

type Product = {
  id: string;
  name: string;
  price: number;
  colors: string[];
  desc: string;
  tag: string;
  collection: string;
  image: string;
  options?: { label: string; price: number }[];
};

const PRODUCTS: Product[] = [
  { id: "tour-hoodie", name: "CPT to JHB Tour Hoodie — Charcoal", price: 949, colors: ["Charcoal"], desc: "Front + back mockup. FEEL THE AURA with Table Mountain on the back. Charcoal fleece made for the road.", tag: "New Drop", collection: "CPT Collection", image: tourHoodieUrl },
  { id: "varsity", name: "Don's World Varsity Jacket — Black/Gold", price: 1499, colors: ["Black / Gold"], desc: "The statement piece. Wool-look body, leather-look sleeves and chenille-style lettering.", tag: "Premium", collection: "JHB Move Collection", image: varsityJacketUrl },
  { id: "cargo", name: "Aza Aura Cargo Pants — Khaki", price: 999, colors: ["Khaki"], desc: "Relaxed cargo with roomy pockets, tapered leg and FEEL THE AURA pocket embroidery.", tag: "Limited", collection: "JHB Move Collection", image: cargoPantsUrl },
  { id: "beanie-tee-set", name: "Aza Aura Beanie + Black Tee Set", price: 748, colors: ["Black / Gold"], desc: "Beanie with gold AZA AURA and black tee with small FEEL THE AURA chest print. Pick the beanie, the tee, or the set.", tag: "Essential", collection: "Aura Essentials", image: beanieTeeSetUrl, options: [{ label: "Beanie", price: 299 }, { label: "Tee", price: 449 }, { label: "Set — Beanie + Tee", price: 748 }] },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

type Design = {
  id: string;
  name: string;
  desc: string;
  bestFor: string;
  image: string;
  tag: string;
  options: { label: string; price: number }[];
};

const DESIGNS: Design[] = [
  {
    id: "design-gold-fire",
    name: "FEEL THE AURA Gold Fire Hoodie",
    desc: "Black oversized hoodie with a gold crown, flames and lightning.",
    bestFor: "Black oversized hoodie",
    image: goldFireHoodieUrl,
    tag: "New Design",
    options: [{ label: "Black Oversized Hoodie", price: 899 }],
  },
  {
    id: "design-aura-silhouette",
    name: "DON AZA-KHEM Aura Silhouette Tee",
    desc: "White boxy tee with a silhouette wearing sunglasses, a gold chain and halo.",
    bestFor: "White boxy tee",
    image: auraSilhouetteTeeUrl,
    tag: "New Design",
    options: [{ label: "White Boxy Tee", price: 449 }],
  },
  {
    id: "design-cpt-world",
    name: "AZA AURA CPT to the World Set",
    desc: "Black tee with a Table Mountain sunset and palms, plus a black cap with FEEL THE AURA embroidery.",
    bestFor: "Black tee + black cap",
    image: cptWorldSetUrl,
    tag: "New Design",
    options: [{ label: "Tee", price: 449 }, { label: "Cap", price: 349 }, { label: "Set — Tee + Cap", price: 749 }],
  },
];

const YOUTUBE = "https://youtube.com/@Donaza-khem";
const INSTAGRAM = "https://instagram.com/aza_khem2026";
const GUMROAD = "https://donazakhem.gumroad.com";
const CART_STORAGE_KEY = "aza_aura_cart";

type CartValue = { productId: string; name: string; price: number; size: string; color: string; qty: number };
type CartRecord = { id: string; value: CartValue };

function readStoredCart(): CartRecord[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartRecord[]) : [];
  } catch {
    return [];
  }
}

function writeStoredCart(records: CartRecord[]) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function createRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cart_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function rand(n: number) {
  return `R${n.toLocaleString("en-ZA")}`;
}

export default function App() {
  const phoneCamParam = useMemo(() => {
    try {
      const val = new URLSearchParams(window.location.search).get("phonecam");
      return val !== null ? val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) : null;
    } catch {
      return null;
    }
  }, []);

  const [cart, setCart] = useState<CartRecord[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, { size: string; color: string; option: number }>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.id, { size: "M", color: p.colors[0], option: 0 }]))
  );
  const [designSelections, setDesignSelections] = useState<Record<string, { option: number; size: string }>>(() =>
    Object.fromEntries(DESIGNS.map((d) => [d.id, { option: 0, size: "M" }]))
  );
  const [filter, setFilter] = useState("All");
  const [studioFocusTick, setStudioFocusTick] = useState(0);

  function scrollToSection(id: string, highlightStudio = false) {
    if (highlightStudio) {
      setStudioFocusTick((t) => t + 1);
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const totalQty = useMemo(() => cart.reduce((s, r) => s + r.value.qty, 0), [cart]);
  const total = useMemo(() => cart.reduce((s, r) => s + r.value.qty * r.value.price, 0), [cart]);

  useEffect(() => {
    setCart(readStoredCart());
  }, []);

  function updateCartRecords(nextRecords: CartRecord[]) {
    writeStoredCart(nextRecords);
    setCart(nextRecords);
  }

  function setSel(id: string, patch: Partial<{ size: string; color: string; option: number }>) {
    setSelections((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  }

  function setDesignSel(id: string, patch: Partial<{ option: number; size: string }>) {
    setDesignSelections((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  }

  function addToCart(product: Product) {
    const sel = selections[product.id];
    const option = product.options ? product.options[sel.option] : null;
    const label = option ? `${product.name} — ${option.label}` : product.name;
    const price = option ? option.price : product.price;
    const color = option ? option.label : sel.color;
    setCartError(null);
    setCartNotice(null);
    setBusyId(product.id);
    setCartOpen(true);
    try {
      const existing = cart.find((r) => r.value.productId === product.id && r.value.size === sel.size && r.value.color === color);
      const next = existing
        ? cart.map((r) => (r.id === existing.id ? { ...r, value: { ...r.value, qty: r.value.qty + 1 } } : r))
        : [...cart, { id: createRecordId(), value: { productId: product.id, name: label, price, size: sel.size, color, qty: 1 } }];
      updateCartRecords(next);
      setCartNotice(`${label} · ${sel.size} added to your cart.`);
    } catch (e) {
      setCartError(e instanceof Error ? e.message : "Could not add that item.");
    } finally {
      setBusyId(null);
    }
  }

  function addDesignToCart(design: Design) {
    const sel = designSelections[design.id];
    const option = design.options[sel.option];
    const label = `${design.name} — ${option.label}`;
    setCartError(null);
    setCartNotice(null);
    setBusyId(design.id);
    setCartOpen(true);
    try {
      const existing = cart.find((r) => r.value.productId === design.id && r.value.size === sel.size && r.value.color === option.label);
      const next = existing
        ? cart.map((r) => (r.id === existing.id ? { ...r, value: { ...r.value, qty: r.value.qty + 1 } } : r))
        : [...cart, { id: createRecordId(), value: { productId: design.id, name: label, price: option.price, size: sel.size, color: option.label, qty: 1 } }];
      updateCartRecords(next);
      setCartNotice(`${label} · ${sel.size} added to your cart.`);
    } catch (e) {
      setCartError(e instanceof Error ? e.message : "Could not add that item.");
    } finally {
      setBusyId(null);
    }
  }

  function changeQty(record: CartRecord, nextQty: number) {
    setCartError(null);
    setBusyId(record.id);
    try {
      const next =
        nextQty <= 0
          ? cart.filter((r) => r.id !== record.id)
          : cart.map((r) => (r.id === record.id ? { ...r, value: { ...r.value, qty: nextQty } } : r));
      updateCartRecords(next);
    } catch (e) {
      setCartError(e instanceof Error ? e.message : "Could not update quantity.");
    } finally {
      setBusyId(null);
    }
  }

  const visible = filter === "All" ? PRODUCTS : PRODUCTS.filter((p) => p.collection === filter);
  const featuredMerch = useMemo<FeaturedMerchItem[]>(
    () => [
      ...DESIGNS.map((d) => ({
        id: d.id,
        name: d.name,
        price: d.options[0]?.price ?? 449,
        image: d.image,
        tag: d.tag,
      })),
      ...PRODUCTS.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        image: p.image,
        tag: p.tag,
      })),
    ],
    []
  );

  if (phoneCamParam !== null) {
    return <PhoneCameraSender initialCode={phoneCamParam} />;
  }

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", minHeight: "100vh", background: "var(--bg)" }} className="overflow-x-clip text-[var(--cream)]">
      {/* HEADER */}
      <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-40 border-b border-[var(--line)] bg-[#080604]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <button type="button" onClick={() => scrollToSection("top")} className="flex cursor-pointer items-baseline gap-2 text-left">
            <span className="display text-[clamp(1.4rem,3vw,2rem)] font-black tracking-[0.08em]">AZA <span className="gold-text">AURA</span></span>
            <span className="hidden text-[11px] uppercase tracking-[0.22em] text-[var(--muted)] md:block">Official Merch</span>
          </button>
          <nav className="order-3 flex w-full flex-wrap gap-5 text-sm font-semibold sm:order-2 sm:w-auto sm:flex-1 sm:justify-center" aria-label="Main">
            <button type="button" onClick={() => scrollToSection("live-studio", true)} className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--gold)] hover:text-[var(--gold-2)]"><Radio size={14} /> Live Studio</button>
            <button type="button" onClick={() => scrollToSection("shop")} className="cursor-pointer hover:text-[var(--gold)]">Shop</button>
            <button type="button" onClick={() => scrollToSection("books")} className="cursor-pointer hover:text-[var(--gold)]">Books</button>
            <button type="button" onClick={() => scrollToSection("collections")} className="cursor-pointer hover:text-[var(--gold)]">Collections</button>
            <button type="button" onClick={() => scrollToSection("about")} className="cursor-pointer hover:text-[var(--gold)]">About</button>
            <button type="button" onClick={() => scrollToSection("contact")} className="cursor-pointer hover:text-[var(--gold)]">Contact</button>
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <a href={YOUTUBE} target="_blank" rel="noopener noreferrer" aria-label="Don Aza-Khem on YouTube" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)] hover:text-[var(--gold)]"><Youtube size={17} /></a>
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="Aza Khem on Instagram" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)] hover:text-[var(--gold)]"><Instagram size={17} /></a>
            <button onClick={() => setCartOpen(true)} className="flex items-center gap-2 rounded-full bg-[var(--gold)] px-3 py-2 text-sm font-bold text-black hover:bg-[var(--gold-2)]">
              <ShoppingBag size={17} /> Cart <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-xs text-[var(--gold)]">{totalQty}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-[var(--line)] bg-black">
          <img
            src={heroUrl}
            alt="Don Aza-Khem in black FEEL THE AURA hoodie with black sunglasses, Cape Town street at golden hour, Table Mountain behind"
            className="block h-[78svh] min-h-[520px] w-full object-cover object-[center_22%] sm:h-[84svh] lg:h-[88svh]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/10" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-[1280px] px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
              <h1 className="display max-w-4xl text-[clamp(2.6rem,7vw,5.5rem)] font-black leading-[0.92] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
                AZA AURA <span className="gold-text">— Feel The Aura</span>
              </h1>
              <p className="mt-3 text-base font-semibold tracking-wide text-white/90 sm:text-xl">Cape Town to the World</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => scrollToSection("new-designs")} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-bold text-black hover:bg-[var(--gold-2)]">
                  Shop Now <ArrowRight size={18} />
                </button>
                <button type="button" onClick={() => scrollToSection("live-studio", true)} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--gold)]/70 bg-black/60 px-6 py-3 font-bold text-white backdrop-blur hover:bg-[#1e1810]">
                  <Radio size={18} className="text-[var(--gold)]" /> Go Live
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* LIVE STREAMING CAMERA STUDIO */}
        <LiveStudio
          merchItems={featuredMerch}
          youtubeChannelUrl={YOUTUBE}
          instagramProfileUrl={INSTAGRAM}
          focusTick={studioFocusTick}
        />

        {/* FEEL THE AURA — NEW DESIGNS */}
        <section id="new-designs" className="border-b border-[var(--line)] bg-[#0d0a08]">
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/40 bg-[#1d1813] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)]"><Sparkles size={14} /> Clothing Collection</p>
                <h2 className="display text-[clamp(2.1rem,5.5vw,3.8rem)] font-black leading-[0.95]">FEEL THE AURA —<br /><span className="gold-text">CLOTHING DESIGNS</span></h2>
                <p className="mt-3 max-w-2xl text-[var(--muted)]">Three clothing pieces from the collection. Pick your garment and size, then add it to your cart.</p>
              </div>
              <button type="button" onClick={() => scrollToSection("shop")} className="cursor-pointer font-bold text-[var(--gold)]">Shop all products ↓</button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {DESIGNS.map((d) => {
                const sel = designSelections[d.id];
                const option = d.options[sel.option];
                return (
                  <article key={d.id} className="card-hover flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
                    <div className="relative flex h-[380px] items-center justify-center overflow-hidden bg-black sm:h-[460px]">
                      <img src={d.image} alt={d.name} className="h-full w-full object-cover" />
                      <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-[var(--gold)]">{d.tag}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl font-bold leading-snug [overflow-wrap:anywhere]">{d.name}</h3>
                        <strong className="shrink-0 text-lg text-[var(--gold)]">{rand(option.price)}</strong>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{d.desc}</p>
                      <p className="mt-3 text-sm font-semibold text-[var(--cream)]">{d.bestFor}</p>
                      <div className="mt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Garment — {option.label} · {rand(option.price)}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {d.options.map((o, i) => (
                            <button key={o.label} onClick={() => setDesignSel(d.id, { option: i })} aria-pressed={sel.option === i} className="color-btn rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold">{o.label} · {rand(o.price)}</button>
                          ))}
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Size — {sel.size}</p>
                        <div className="mt-2 flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} onClick={() => setDesignSel(d.id, { size: s })} aria-pressed={sel.size === s} className="size-btn h-9 min-w-9 rounded-lg border border-[var(--line)] px-2 text-sm font-bold">{s}</button>)}</div>
                      </div>
                      <button disabled={busyId === d.id} onClick={() => addDesignToCart(d)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60">{busyId === d.id ? "Adding…" : <>Add to Cart · {rand(option.price)} <ShoppingBag size={17} /></>}</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SHOP */}
        <section id="shop" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h2 className="display text-[clamp(2rem,5vw,3.4rem)] font-black leading-none">SHOP THE DROP</h2><p className="mt-2 text-[var(--muted)]">One product per card. Clear prices. Choose your size and colour.</p></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by collection">
            {["All", "CPT Collection", "JHB Move Collection", "Aura Essentials"].map((c) => (
              <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c} className={`rounded-full border px-4 py-2 text-sm font-semibold ${filter === c ? "border-[var(--gold)] bg-[var(--gold)] text-black" : "border-[var(--line)] hover:border-[var(--gold)]"}`}>{c}</button>
            ))}
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => {
              const sel = selections[p.id];
              const option = p.options ? p.options[sel.option] : null;
              const price = option ? option.price : p.price;
              return (
                <article key={p.id} className="card-hover flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
                  <div className="relative flex h-[380px] items-center justify-center overflow-hidden bg-black sm:h-[460px]">
                    <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                    <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-[var(--gold)]">{p.tag}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3"><h3 className="text-[17px] font-bold leading-snug [overflow-wrap:anywhere] sm:text-xl">{p.name}</h3><strong className="shrink-0 text-lg text-[var(--gold)]">{rand(price)}</strong></div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{p.desc}</p>
                    {p.options ? (
                      <div className="mt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Garment — {option?.label} · {rand(price)}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {p.options.map((o, i) => (
                            <button key={o.label} onClick={() => setSel(p.id, { option: i })} aria-pressed={sel.option === i} className="color-btn rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold">{o.label} · {rand(o.price)}</button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4"><p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Colour — {sel.color}</p><div className="mt-2 flex flex-wrap gap-2">{p.colors.map((c) => <button key={c} onClick={() => setSel(p.id, { color: c })} aria-pressed={sel.color === c} className="color-btn rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold">{c}</button>)}</div></div>
                    )}
                    <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Size — {sel.size}</p><div className="mt-2 flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} onClick={() => setSel(p.id, { size: s })} aria-pressed={sel.size === s} className="size-btn h-9 min-w-9 rounded-lg border border-[var(--line)] px-2 text-sm font-bold">{s}</button>)}</div></div>
                    <button disabled={busyId === p.id} onClick={() => addToCart(p)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60">{busyId === p.id ? "Adding…" : <>Add to Cart · {rand(price)} <ShoppingBag size={17} /></>}</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* BOOKS — THE AURA TRILOGY */}
        <BooksSection />

        {/* COLLECTIONS */}
        <section id="collections" className="border-y border-[var(--line)] bg-[#0d0a08]">
          <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <h2 className="display text-[clamp(2rem,5vw,3.2rem)] font-black">COLLECTIONS</h2>
            <div className="mt-7 grid gap-5 md:grid-cols-3">
              {[
                { name: "CPT Collection", desc: "Where it started. Cape Town streets, coast and everyday confidence.", detail: "Tour Hoodie · 1 piece" },
                { name: "JHB Move Collection", desc: "Built for motion. Bold layers for the city that never slows down.", detail: "Cargo Pants · Varsity Jacket" },
                { name: "Aura Essentials", desc: "The foundation. Hoodies, tees, caps and beanies in everyday rotation.", detail: "Beanie + Black Tee Set" },
              ].map((c) => (
                <article key={c.name} className="card-hover rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
                  <div className="display text-4xl font-black gold-text">{c.name.split(" ")[0]}</div>
                  <h3 className="mt-4 text-xl font-bold">{c.name}</h3><p className="mt-2 leading-relaxed text-[var(--muted)]">{c.desc}</p><p className="mt-5 text-sm font-semibold text-[var(--gold)]">{c.detail}</p>
                  <button onClick={() => { setFilter(c.name); document.getElementById("shop")?.scrollIntoView(); }} className="mt-4 font-bold text-white underline decoration-[var(--gold)] underline-offset-4">Shop {c.name} →</button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section id="about" className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[.9fr_1.1fr] lg:px-8">
          <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--gold)]">The Story</p><h2 className="display mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-black leading-[0.95]">FROM CAPE TOWN,<br />FOR THE WORLD.</h2><p className="mt-5 text-2xl font-bold leading-snug">Feel the Aura.</p></div>
          <div className="space-y-4 leading-relaxed text-[var(--muted)]"><p>Don Aza-Khem is a Cape Town creator building a life around lifestyle, travel and motivation. AZA AURA is that energy made wearable — confidence you can put on before you walk out the door.</p><p>Every piece is designed to move with you: from a morning in the Mother City to a long road to Johannesburg and everywhere after that. It is streetwear with intention — bold, warm and grounded.</p><div className="flex flex-wrap gap-2 pt-2"><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Lifestyle</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Travel</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Motivation</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Cape Town</span></div></div>
        </section>

        {/* SIZE / SHIPPING / RETURNS */}
        <section className="border-t border-[var(--line)] bg-[#0d0a08]">
          <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-3 lg:px-8">
            <article><div className="flex items-center gap-2 text-[var(--gold)]"><Ruler size={20} /><h2 className="display text-xl font-black">SIZE GUIDE</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Our hoodies and tees are made with a relaxed, boxy fit. If you are between sizes, size down for a regular fit or keep your usual size for the oversized look.</p><div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)]"><table className="w-full text-left text-sm"><thead className="bg-[var(--surface-2)]"><tr><th className="p-3">Size</th><th className="p-3">Chest</th><th className="p-3">Fit</th></tr></thead><tbody>{[["S","96–101 cm","Regular"],["M","102–107 cm","Relaxed"],["L","108–114 cm","Relaxed"],["XL","115–122 cm","Oversized"],["XXL","123–130 cm","Oversized"]].map((r) => <tr key={r[0]} className="border-t border-[var(--line)]"><td className="p-3 font-bold">{r[0]}</td><td className="p-3">{r[1]}</td><td className="p-3">{r[2]}</td></tr>)}</tbody></table></div></article>
            <article><div className="flex items-center gap-2 text-[var(--gold)]"><Truck size={20} /><h2 className="display text-xl font-black">SHIPPING — SOUTH AFRICA</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Delivery across South Africa, including Cape Town and Johannesburg. Nationwide delivery via Courier Guy / Paxi style courier.</p><ul className="mt-4 space-y-2 text-sm"><li>• Delivery time: 3–5 working days</li><li>• CPT / JHB delivery available</li><li>• Nationwide courier options at checkout via DM</li><li>• Delivery cost is confirmed when you order on Instagram</li></ul></article>
            <article><div className="flex items-center gap-2 text-[var(--gold)]"><RotateCcw size={20} /><h2 className="display text-xl font-black">RETURNS</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Changed your mind or need another size? Message us on Instagram within 7 days of delivery. Items must be unworn, unwashed and with tags attached.</p><p className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-relaxed">Size help? Send your usual size on Instagram before you order and we will help you choose.</p></article>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer id="contact" className="border-t border-[var(--line)]">
        <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_.8fr] lg:px-8">
          <div><div className="display text-3xl font-black">AZA <span className="gold-text">AURA</span></div><p className="mt-3 max-w-md leading-relaxed text-[var(--muted)]">Feel the Aura. Cape Town to the World. Official merch and books by Don Aza-Khem.</p><div className="mt-5 flex flex-wrap gap-3"><a href={YOUTUBE} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><Youtube size={17} /> YouTube · @Donaza-khem</a><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><Instagram size={17} /> Instagram · @aza_khem2026</a><a href={GUMROAD} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><BookOpen size={17} /> Books · Gumroad</a></div></div>
          <div><h2 className="font-bold">Contact</h2><p className="mt-3 flex items-start gap-2 text-[var(--muted)]"><MapPin size={18} className="mt-0.5 shrink-0" /> Cape Town, South Africa</p><p className="mt-3 flex items-center gap-2 text-[var(--muted)]"><Mail size={18} /> hello@azaaura.co.za</p><p className="mt-4 text-sm text-[var(--muted)]">For orders and size help, DM @aza_khem2026 on Instagram.</p><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-full bg-[var(--gold)] px-5 py-2.5 text-sm font-bold text-black">DM to Order</a></div>
        </div>
        <div className="border-t border-[var(--line)] px-4 py-4 text-center text-xs text-[var(--muted)]">© {new Date().getFullYear()} AZA AURA — Official Merch · Don Aza-Khem · Feel the Aura.</div>
      </footer>

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <div className="min-h-full flex items-center justify-center px-3 sm:px-6">
            <div className="w-full max-w-[560px] rounded-[28px] border border-[var(--line)] bg-[#14100c] p-5 shadow-2xl sm:p-6">
              <div className="flex items-center justify-between gap-3"><h2 className="display text-2xl font-black">YOUR CART <span className="text-[var(--gold)]">({totalQty})</span></h2><button onClick={() => setCartOpen(false)} aria-label="Close cart" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)]"><X size={18} /></button></div>
              {cartError && <p className="mt-4 rounded-xl bg-red-950/60 px-3 py-2 text-sm text-red-200">{cartError}</p>}
              {cartNotice && <p className="mt-4 rounded-xl bg-[#1f2a1a] px-3 py-2 text-sm text-green-200">{cartNotice}</p>}
              {cart.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[var(--line)] p-6 text-center"><ShoppingBag className="mx-auto text-[var(--gold)]" /><p className="mt-3 font-bold">Your cart is empty.</p><p className="mt-1 text-sm text-[var(--muted)]">Choose a size and add a piece from the shop.</p><button onClick={() => setCartOpen(false)} className="mt-4 rounded-full bg-[var(--gold)] px-5 py-2.5 text-sm font-bold text-black">Continue Shopping</button></div>
              ) : (
                <>
                  <ul className="mt-5 space-y-3">{cart.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[#1d1813] p-3">
                      <div className="min-w-0"><p className="font-bold leading-snug [overflow-wrap:anywhere]">{r.value.name}</p><p className="mt-1 text-sm text-[var(--muted)]">{r.value.size} · {r.value.color}</p><p className="mt-1 font-bold text-[var(--gold)]">{rand(r.value.price)}</p></div>
                      <div className="flex shrink-0 items-center gap-2"><button disabled={busyId === r.id} onClick={() => changeQty(r, r.value.qty - 1)} aria-label="Decrease quantity" className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line)]"><Minus size={15} /></button><span className="w-5 text-center font-bold">{r.value.qty}</span><button disabled={busyId === r.id} onClick={() => changeQty(r, r.value.qty + 1)} aria-label="Increase quantity" className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line)]"><Plus size={15} /></button></div>
                    </li>
                  ))}</ul>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4"><span className="font-bold">Total</span><strong className="display text-2xl text-[var(--gold)]">{rand(total)}</strong></div>
                </>
              )}
              <div className="mt-5 rounded-2xl border border-[var(--gold)]/30 bg-[#211a0f] p-4"><p className="font-bold">Order via DM.</p><p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">DM @aza_khem2026 on Instagram to order. Share your cart, size and delivery area.</p><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 font-bold text-black"><Instagram size={18} /> DM @aza_khem2026 to Order</a></div>
              <button onClick={() => setCartOpen(false)} className="mt-3 w-full rounded-full border border-[var(--line)] py-3 font-semibold">Keep Shopping</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
