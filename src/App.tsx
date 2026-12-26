import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Calendar, Check, ChevronDown, Copy, Instagram, Landmark, Mail, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Truck, X, Youtube, Ruler, RotateCcw, Sparkles } from "lucide-react";
import BooksSection from "./components/BooksSection";
import GarmentImage, { type GarmentMode, type Point2D } from "./components/GarmentImage";

const goldFireHoodieUrl = "/src/assets/images/aura_cross_hoodie_v2_1798136155278.jpg";
const auraSilhouetteTeeUrl = "/assets/aistudio/1530f588a9d3b534-image_20261216_013254_1_db31eafb.webp";
const cptWorldSetUrl = "/assets/aistudio/1c52a0a15704bfc3-image_20261216_013251_f5c4d993.webp";
const tourHoodieUrl = "/assets/aistudio/dd22fb702ca983c0-image_20261216_013831_4166e22c.webp";
const varsityJacketUrl = "/assets/aistudio/6425e9dfa1712eb0-image_20261216_013829_982775c5.webp";
const cargoPantsUrl = "/assets/aistudio/89c9b6b95fdaeac1-image_20261216_013825_5feb78f0.webp";
const beanieTeeSetUrl = "/assets/aistudio/b693982e00857b71-image_20261216_013829_1_e9336160.webp";
const heroUrl = "/assets/aistudio/6166a39edc6b5ff5-image_20261216_015300_813cbbfe.webp";
const listeningEventUrl = "/src/assets/images/aura_listening_event_clean.jpg";

type ColorOption = {
  name: string;
  hex: string;
  secondaryHex?: string;
};

type Product = {
  id: string;
  name: string;
  price: number;
  colors: ColorOption[];
  desc: string;
  tag: string;
  collection: string;
  image: string;
  recolorMode: GarmentMode;
  options?: { label: string; price: number }[];
};

const PRODUCTS: Product[] = [
  {
    id: "tour-hoodie",
    name: "CPT to JHB Tour Hoodie",
    price: 949,
    colors: [
      { name: "Charcoal", hex: "#3B3F46" },
      { name: "Obsidian Black", hex: "#111215" },
      { name: "Sand", hex: "#D6BC96" },
      { name: "Forest Green", hex: "#0F623B" },
      { name: "Royal Violet", hex: "#6E22B5" },
      { name: "Burgundy", hex: "#8E1638" },
    ],
    desc: "Front + back mockup. FEEL THE AURA with Table Mountain on the back. Heavy fleece made for the road — available in 6 colours.",
    tag: "New Drop",
    collection: "CPT Collection",
    image: tourHoodieUrl,
    recolorMode: "dark",
  },
  {
    id: "varsity",
    name: "Don's World Varsity Jacket",
    price: 1499,
    colors: [
      { name: "Black / Gold", hex: "#111215", secondaryHex: "#e3b959" },
      { name: "Cream / Black", hex: "#F2E7D3", secondaryHex: "#151619" },
      { name: "Forest / Cream", hex: "#0F5E39", secondaryHex: "#F2E7D3" },
      { name: "Navy / Gold", hex: "#1D3B8B", secondaryHex: "#e3b959" },
      { name: "Burgundy / Cream", hex: "#861536", secondaryHex: "#F2E7D3" },
    ],
    desc: "The statement piece. Wool-look body, leather-look sleeves and chenille-style lettering across 5 bold colourways.",
    tag: "Premium",
    collection: "JHB Move Collection",
    image: varsityJacketUrl,
    recolorMode: "varsity",
  },
  {
    id: "cargo",
    name: "Aza Aura Cargo Pants",
    price: 999,
    colors: [
      { name: "Khaki", hex: "#B79E74" },
      { name: "Black", hex: "#121316" },
      { name: "Olive", hex: "#4E612F" },
      { name: "Charcoal", hex: "#3B3F47" },
      { name: "Stone Grey", hex: "#9499A1" },
      { name: "Sand", hex: "#D8C19F" },
    ],
    desc: "Relaxed cargo with roomy pockets, tapered leg and FEEL THE AURA pocket embroidery. Pick from 6 everyday tones.",
    tag: "Limited",
    collection: "JHB Move Collection",
    image: cargoPantsUrl,
    recolorMode: "khaki",
  },
  {
    id: "beanie-tee-set",
    name: "Aza Aura Beanie + Tee Set",
    price: 748,
    colors: [
      { name: "Black / Gold", hex: "#111215", secondaryHex: "#e3b959" },
      { name: "Charcoal / Gold", hex: "#3B3F46", secondaryHex: "#e3b959" },
      { name: "Olive / Gold", hex: "#4F6330", secondaryHex: "#e3b959" },
      { name: "Sand / Black", hex: "#D6BC96", secondaryHex: "#111215" },
      { name: "Violet / Gold", hex: "#6E22B5", secondaryHex: "#e3b959" },
      { name: "Navy / Gold", hex: "#1D3B8B", secondaryHex: "#e3b959" },
    ],
    desc: "Beanie with gold AZA AURA and tee with small FEEL THE AURA chest print. Pick the beanie, the tee, or the set in your colour.",
    tag: "Essential",
    collection: "Aura Essentials",
    image: beanieTeeSetUrl,
    recolorMode: "dark",
    options: [
      { label: "Beanie", price: 299 },
      { label: "Tee", price: 449 },
      { label: "Set — Beanie + Tee", price: 748 },
    ],
  },
];

const SIZES = ["S", "M", "L", "XL", "XXL"];

// Exact normalized garment contour for the white Aura Silhouette Tee flatlay
const AURA_TEE_SILHOUETTE: Point2D[] = [
  [0.362, 0.103], [0.405, 0.102], [0.435, 0.109], [0.485, 0.114], [0.545, 0.111],
  [0.595, 0.101], [0.628, 0.101], [0.665, 0.114], [0.752, 0.145], [0.818, 0.188],
  [0.858, 0.232], [0.918, 0.305], [0.975, 0.378], [1.000, 0.415], [1.000, 0.460],
  [0.955, 0.478], [0.900, 0.498], [0.865, 0.514], [0.826, 0.490], [0.821, 0.530],
  [0.818, 0.620], [0.817, 0.720], [0.815, 0.820], [0.810, 0.882], [0.802, 0.904],
  [0.765, 0.906], [0.700, 0.900], [0.600, 0.901], [0.500, 0.903], [0.400, 0.901],
  [0.300, 0.902], [0.240, 0.905], [0.205, 0.905], [0.199, 0.875], [0.195, 0.800],
  [0.192, 0.700], [0.188, 0.600], [0.184, 0.520], [0.176, 0.498], [0.168, 0.526],
  [0.130, 0.520], [0.088, 0.498], [0.032, 0.466], [0.000, 0.445], [0.032, 0.388],
  [0.086, 0.308], [0.146, 0.232], [0.195, 0.191], [0.265, 0.146], [0.333, 0.116],
];

type Design = {
  id: string;
  name: string;
  desc: string;
  bestFor: string;
  image: string;
  tag: string;
  recolorMode: GarmentMode;
  preservePortraitCenter?: boolean;
  silhouettePolygon?: Point2D[];
  portraitBounds?: { x1: number; y1: number; x2: number; y2: number };
  colors: ColorOption[];
  options: { label: string; price: number }[];
};

const DESIGNS: Design[] = [
  {
    id: "design-gold-fire",
    name: "FEEL THE AURA Gold Fire Hoodie",
    desc: "Oversized hoodie with the signature gold cross (†), flames and lightning — choose from 6 colours.",
    bestFor: "Oversized hoodie · 6 colours",
    image: goldFireHoodieUrl,
    tag: "New Design",
    recolorMode: "dark",
    colors: [
      { name: "Black", hex: "#111215" },
      { name: "Charcoal", hex: "#3B3F46" },
      { name: "Sand", hex: "#D6BC96" },
      { name: "Forest Green", hex: "#0F623B" },
      { name: "Royal Violet", hex: "#6E22B5" },
      { name: "Burgundy", hex: "#8E1638" },
    ],
    options: [{ label: "Oversized Hoodie", price: 899 }],
  },
  {
    id: "design-aura-silhouette",
    name: "DON AZA-KHEM Aura Silhouette Tee",
    desc: "Boxy tee with a silhouette wearing sunglasses, a gold chain and halo — available in 6 colours.",
    bestFor: "Boxy tee · 6 colours",
    image: auraSilhouetteTeeUrl,
    tag: "New Design",
    recolorMode: "light",
    preservePortraitCenter: true,
    silhouettePolygon: AURA_TEE_SILHOUETTE,
    portraitBounds: { x1: 0.345, y1: 0.365, x2: 0.62, y2: 0.608 },
    colors: [
      { name: "White", hex: "#F7F5F0" },
      { name: "Obsidian Black", hex: "#121316" },
      { name: "Cream", hex: "#F0E2C6" },
      { name: "Heather Grey", hex: "#9CA3AF" },
      { name: "Navy", hex: "#1D3B8B" },
      { name: "Sage Green", hex: "#628C6A" },
    ],
    options: [{ label: "Boxy Tee", price: 449 }],
  },
  {
    id: "design-cpt-world",
    name: "AZA AURA CPT to the World Set",
    desc: "Graphic tee with a Table Mountain sunset and palms, plus a matching FEEL THE AURA embroidered cap.",
    bestFor: "Tee + cap set · 6 colours",
    image: cptWorldSetUrl,
    tag: "New Design",
    recolorMode: "dark",
    colors: [
      { name: "Black", hex: "#111215" },
      { name: "White", hex: "#F5F2EB" },
      { name: "Sand", hex: "#D6BC96" },
      { name: "Olive Green", hex: "#4E612F" },
      { name: "Navy", hex: "#1D3B8B" },
      { name: "Charcoal", hex: "#3B3F46" },
    ],
    options: [
      { label: "Tee", price: 449 },
      { label: "Cap", price: 349 },
      { label: "Set — Tee + Cap", price: 749 },
    ],
  },
];

function ColorSwatches({
  colors,
  selected,
  onSelect,
}: {
  colors: ColorOption[];
  selected: string;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {colors.map((c) => {
        const isActive = selected === c.name;
        const swatchStyle = c.secondaryHex
          ? { background: `linear-gradient(135deg, ${c.hex} 50%, ${c.secondaryHex} 50%)` }
          : { backgroundColor: c.hex };
        return (
          <button
            key={c.name}
            type="button"
            onClick={() => onSelect(c.name)}
            aria-pressed={isActive}
            aria-label={`Select colour ${c.name}`}
            title={c.name}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              isActive
                ? "border-[var(--gold)] bg-[var(--gold)] text-black"
                : "border-[var(--line)] bg-[#0f0c09] text-[var(--cream)] hover:border-[var(--gold)]/70"
            }`}
          >
            <span
              aria-hidden
              style={swatchStyle}
              className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                isActive ? "border-black/40" : "border-white/30"
              }`}
            />
            <span>{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}

const YOUTUBE = "https://youtube.com/@Donaza-khem";
const INSTAGRAM = "https://instagram.com/aza_khem2026";
const GUMROAD = "https://donazakhem.gumroad.com";
const WHATSAPP_NUMBER_DISPLAY = "073 628 5307";
const WHATSAPP_WA_NUMBER = "27736285307";
const ORDER_EMAIL = "adamsgrant24@gmail.com";
const CAPITEC_DETAILS = {
  bank: "Capitec Bank",
  accountHolder: "Grant A Adams",
  accountNumber: "1250215291",
  branchCode: "470010",
};
const CART_STORAGE_KEY = "aza_aura_cart";

function createOrderRef(): string {
  return `AZA-${Math.floor(1000 + Math.random() * 9000)}`;
}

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

type PageId = "home" | "designs" | "shop" | "collections" | "info" | "books" | "event" | "about" | "contact";
type DropdownId = "shop" | "books" | "more" | null;

const VALID_PAGES: PageId[] = ["home", "designs", "shop", "collections", "info", "books", "event", "about", "contact"];

function readPageFromHash(): PageId {
  if (typeof window === "undefined") return "home";
  const raw = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  return (VALID_PAGES as string[]).includes(raw) ? (raw as PageId) : "home";
}

function BackHomeBar({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-[#14100c] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--cream)] transition hover:border-[var(--gold)] hover:text-[var(--gold)]"
      >
        <ArrowLeft size={14} /> Back to Home
      </button>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => readPageFromHash());
  const [openDropdown, setOpenDropdown] = useState<DropdownId>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartRecord[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, { size: string; color: string; option: number }>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.id, { size: "M", color: p.colors[0].name, option: 0 }]))
  );
  const [designSelections, setDesignSelections] = useState<Record<string, { option: number; size: string; color: string }>>(() =>
    Object.fromEntries(DESIGNS.map((d) => [d.id, { option: 0, size: "M", color: d.colors[0].name }]))
  );
  const [filter, setFilter] = useState("All");
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout">("cart");
  const [orderForm, setOrderForm] = useState({ name: "", contact: "", city: "", address: "" });
  const [orderRef, setOrderRef] = useState<string>(() => createOrderRef());
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const totalQty = useMemo(() => cart.reduce((s, r) => s + r.value.qty, 0), [cart]);
  const total = useMemo(() => cart.reduce((s, r) => s + r.value.qty * r.value.price, 0), [cart]);

  const paymentReference = useMemo(() => {
    const cleanName = orderForm.name.trim().slice(0, 14);
    return cleanName ? `${orderRef} ${cleanName}` : orderRef;
  }, [orderRef, orderForm.name]);

  const orderSummaryText = useMemo(() => {
    const lines = [
      `AZA AURA ORDER — ${orderRef}`,
      "----------------",
      ...cart.map((r) => `${r.value.qty}x ${r.value.name} (${r.value.size}, ${r.value.color}) — ${rand(r.value.price * r.value.qty)}`),
      "----------------",
      `Items Total: ${rand(total)} (+ delivery fee confirmed on WhatsApp)`,
      `Payment Method: Capitec EFT (Ref: ${paymentReference})`,
    ];
    if (orderForm.name.trim()) lines.push(`Name: ${orderForm.name.trim()}`);
    if (orderForm.contact.trim()) lines.push(`Contact: ${orderForm.contact.trim()}`);
    if (orderForm.city.trim()) lines.push(`City / Suburb: ${orderForm.city.trim()}`);
    if (orderForm.address.trim()) lines.push(`Delivery / Paxi: ${orderForm.address.trim()}`);
    lines.push("", "I am paying / have paid via Capitec EFT — attaching proof of payment.");
    return lines.join("\n");
  }, [cart, total, orderForm, orderRef, paymentReference]);

  const whatsappCheckoutUrl = useMemo(
    () => `https://wa.me/${WHATSAPP_WA_NUMBER}?text=${encodeURIComponent(orderSummaryText)}`,
    [orderSummaryText]
  );

  function closeCartDrawer() {
    setCartOpen(false);
    setCheckoutStep("cart");
    setCopiedField(null);
  }

  async function copyText(field: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setCartError(null);
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2500);
    } catch {
      setCartError("Could not copy automatically — please select and copy the details manually.");
    }
  }

  function navigateTo(page: PageId, scrollTargetId?: string) {
    setActivePage(page);
    setOpenDropdown(null);
    setPendingScrollId(scrollTargetId ?? null);
    if (typeof window !== "undefined") {
      const nextHash = page === "home" ? "" : `#${page}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, "", nextHash || window.location.pathname + window.location.search);
      }
      if (!scrollTargetId) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }

  useEffect(() => {
    setCart(readStoredCart());
  }, []);

  useEffect(() => {
    if (!pendingScrollId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(pendingScrollId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingScrollId(null);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activePage, pendingScrollId]);

  useEffect(() => {
    const onHashChange = () => setActivePage(readPageFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!openDropdown) return;
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDropdown(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openDropdown]);

  function updateCartRecords(nextRecords: CartRecord[]) {
    writeStoredCart(nextRecords);
    setCart(nextRecords);
  }

  function setSel(id: string, patch: Partial<{ size: string; color: string; option: number }>) {
    setSelections((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  }

  function setDesignSel(id: string, patch: Partial<{ option: number; size: string; color: string }>) {
    setDesignSelections((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  }

  function addToCart(product: Product) {
    const sel = selections[product.id];
    const option = product.options ? product.options[sel.option] : null;
    const label = option ? `${product.name} — ${option.label}` : product.name;
    const price = option ? option.price : product.price;
    const color = sel.color;
    setCartError(null);
    setCartNotice(null);
    setBusyId(product.id);
    setCheckoutStep("cart");
    setCartOpen(true);
    try {
      const existing = cart.find((r) => r.value.productId === product.id && r.value.size === sel.size && r.value.color === color && r.value.name === label);
      const next = existing
        ? cart.map((r) => (r.id === existing.id ? { ...r, value: { ...r.value, qty: r.value.qty + 1 } } : r))
        : [...cart, { id: createRecordId(), value: { productId: product.id, name: label, price, size: sel.size, color, qty: 1 } }];
      updateCartRecords(next);
      setCartNotice(`${label} · ${color} · ${sel.size} added to your cart.`);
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
    const color = sel.color;
    setCartError(null);
    setCartNotice(null);
    setBusyId(design.id);
    setCheckoutStep("cart");
    setCartOpen(true);
    try {
      const existing = cart.find((r) => r.value.productId === design.id && r.value.size === sel.size && r.value.color === color && r.value.name === label);
      const next = existing
        ? cart.map((r) => (r.id === existing.id ? { ...r, value: { ...r.value, qty: r.value.qty + 1 } } : r))
        : [...cart, { id: createRecordId(), value: { productId: design.id, name: label, price: option.price, size: sel.size, color, qty: 1 } }];
      updateCartRecords(next);
      setCartNotice(`${label} · ${color} · ${sel.size} added to your cart.`);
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

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", minHeight: "100vh", background: "var(--bg)" }} className="overflow-x-clip text-[var(--cream)]">
      {/* HEADER */}
      <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-40 border-b border-[var(--line)] bg-[#080604]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <button type="button" onClick={() => navigateTo("home")} className="flex cursor-pointer items-baseline gap-2 text-left">
            <span className="display text-[clamp(1.4rem,3vw,2rem)] font-black tracking-[0.08em]">AZA <span className="gold-text">AURA</span></span>
            <span className="hidden text-[11px] uppercase tracking-[0.22em] text-[var(--muted)] md:block">Official Merch</span>
          </button>

          <nav ref={navRef} className="order-3 flex w-full flex-wrap items-center gap-2 sm:order-2 sm:w-auto sm:flex-1 sm:justify-center sm:gap-2.5" aria-label="Main">
            {/* Shop Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openDropdown === "shop"}
                onClick={() => setOpenDropdown((d) => (d === "shop" ? null : "shop"))}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  openDropdown === "shop" || ["designs", "shop", "collections", "info"].includes(activePage)
                    ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]"
                    : "border-[var(--line)] text-[var(--cream)] hover:border-[var(--gold)]/70"
                }`}
              >
                Shop <ChevronDown size={15} className={`transition-transform ${openDropdown === "shop" ? "rotate-180" : ""}`} />
              </button>
              {openDropdown === "shop" && (
                <div role="menu" className="absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#14100c] p-1.5 shadow-2xl">
                  <button type="button" role="menuitem" onClick={() => navigateTo("designs")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "designs" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <Sparkles size={15} /> Clothing Designs
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("shop")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "shop" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <ShoppingBag size={15} /> Shop the Drop
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("collections")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "collections" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <Ruler size={15} /> Collections
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("info")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "info" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <Truck size={15} /> Size, Shipping & Returns
                  </button>
                </div>
              )}
            </div>

            {/* Separate Books Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openDropdown === "books"}
                onClick={() => setOpenDropdown((d) => (d === "books" ? null : "books"))}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  openDropdown === "books" || activePage === "books"
                    ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]"
                    : "border-[var(--line)] text-[var(--cream)] hover:border-[var(--gold)]/70"
                }`}
              >
                <BookOpen size={15} /> Books <ChevronDown size={15} className={`transition-transform ${openDropdown === "books" ? "rotate-180" : ""}`} />
              </button>
              {openDropdown === "books" && (
                <div role="menu" className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#14100c] p-1.5 shadow-2xl">
                  <button type="button" role="menuitem" onClick={() => navigateTo("books")} className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "books" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <span className="inline-flex items-center gap-2.5"><BookOpen size={15} /> The AURA Trilogy</span>
                  </button>
                  <div className="my-1 border-t border-[var(--line)]/70" />
                  <button type="button" role="menuitem" onClick={() => navigateTo("books", "feel-the-aura")} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-left text-sm text-purple-200 transition hover:bg-white/10">
                    Book 1 · Feel the Aura
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("books", "the-aura-effect")} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-left text-sm text-[var(--gold)] transition hover:bg-white/10">
                    Book 2 · The Aura Effect
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("books", "carry-the-aura")} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-left text-sm text-emerald-200 transition hover:bg-white/10">
                    Book 3 · Carry the Aura
                  </button>
                </div>
              )}
            </div>

            {/* More Dropdown (Event, About, Contact) */}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openDropdown === "more"}
                onClick={() => setOpenDropdown((d) => (d === "more" ? null : "more"))}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  openDropdown === "more" || ["event", "about", "contact"].includes(activePage)
                    ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]"
                    : "border-[var(--line)] text-[var(--cream)] hover:border-[var(--gold)]/70"
                }`}
              >
                Explore <ChevronDown size={15} className={`transition-transform ${openDropdown === "more" ? "rotate-180" : ""}`} />
              </button>
              {openDropdown === "more" && (
                <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#14100c] p-1.5 shadow-2xl sm:left-0 sm:right-auto">
                  <button type="button" role="menuitem" onClick={() => navigateTo("event")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "event" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <Calendar size={15} /> Upcoming Event
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("about")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "about" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <Sparkles size={15} /> About
                  </button>
                  <button type="button" role="menuitem" onClick={() => navigateTo("contact")} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${activePage === "contact" ? "bg-[var(--gold)] text-black" : "text-[var(--cream)] hover:bg-white/10"}`}>
                    <MessageCircle size={15} /> Contact
                  </button>
                </div>
              )}
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <a href={YOUTUBE} target="_blank" rel="noopener noreferrer" aria-label="Don Aza-Khem on YouTube" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)] hover:text-[var(--gold)]"><Youtube size={17} /></a>
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="Aza Khem on Instagram" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)] hover:text-[var(--gold)]"><Instagram size={17} /></a>
            <button onClick={() => { setCheckoutStep("cart"); setCartOpen(true); }} className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-3 py-2 text-sm font-bold text-black hover:bg-[var(--gold-2)]">
              <ShoppingBag size={17} /> Cart <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-xs text-[var(--gold)]">{totalQty}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="min-h-[calc(100svh-140px)]">
        {/* LANDING PAGE (PURE HERO — NO BOOKS, NO STACKED SECTIONS) */}
        {activePage === "home" && (
          <section className="relative overflow-hidden bg-black">
            <img
              src={heroUrl}
              alt="Don Aza-Khem in black FEEL THE AURA hoodie with black sunglasses, Cape Town street at golden hour, Table Mountain behind"
              referrerPolicy="no-referrer"
              className="block h-[calc(100svh-72px)] min-h-[540px] w-full object-cover object-[center_22%]"
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/10" />
            <div className="absolute inset-x-0 bottom-0">
              <div className="mx-auto max-w-[1280px] px-4 pb-10 sm:px-6 sm:pb-14 lg:px-8">
                <h1 className="display max-w-4xl text-[clamp(2.6rem,7vw,5.5rem)] font-black leading-[0.92] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]">
                  AZA AURA <span className="gold-text">— Feel The Aura</span>
                </h1>
                <p className="mt-3 text-base font-semibold tracking-wide text-white/90 sm:text-xl">Cape Town to the World</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" onClick={() => navigateTo("designs")} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-bold text-black hover:bg-[var(--gold-2)]">
                    <ShoppingBag size={18} /> Buy Now
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CLOTHING DESIGNS PAGE */}
        {activePage === "designs" && (
          <div className="bg-[#0d0a08]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="new-designs" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/40 bg-[#1d1813] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)]"><Sparkles size={14} /> Clothing Collection</p>
                  <h1 className="display text-[clamp(2.1rem,5.5vw,3.8rem)] font-black leading-[0.95]">FEEL THE AURA —<br /><span className="gold-text">CLOTHING DESIGNS</span></h1>
                  <p className="mt-3 max-w-2xl text-[var(--muted)]">Three signature clothing pieces from the collection. Pick your garment, colour, and size, then add it to your cart.</p>
                </div>
                <button type="button" onClick={() => navigateTo("shop")} className="cursor-pointer font-bold text-[var(--gold)] hover:text-[var(--gold-2)]">Shop all products →</button>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {DESIGNS.map((d) => {
                  const sel = designSelections[d.id];
                  const option = d.options[sel.option];
                  const selectedColorObj = d.colors.find((c) => c.name === sel.color) ?? d.colors[0];
                  const isCustomColor = sel.color !== d.colors[0].name;
                  return (
                    <article key={d.id} className="card-hover flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
                      <div className="relative flex h-[380px] items-center justify-center overflow-hidden bg-black sm:h-[460px]">
                        <GarmentImage
                          src={d.image}
                          alt={`${d.name} — ${sel.color}`}
                          mode={d.recolorMode}
                          targetHex={selectedColorObj.hex}
                          secondaryHex={selectedColorObj.secondaryHex}
                          isDefaultColor={!isCustomColor}
                          preservePortraitCenter={d.preservePortraitCenter}
                          silhouettePolygon={d.silhouettePolygon}
                          portraitBounds={d.portraitBounds}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-[var(--gold)]">{d.tag}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="text-xl font-bold leading-snug [overflow-wrap:anywhere]">{d.name}</h2>
                          <strong className="shrink-0 text-lg text-[var(--gold)]">{rand(option.price)}</strong>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{d.desc}</p>
                        <p className="mt-3 text-sm font-semibold text-[var(--cream)]">{d.bestFor}</p>
                        {d.options.length > 1 && (
                          <div className="mt-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Garment — {option.label} · {rand(option.price)}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {d.options.map((o, i) => (
                                <button key={o.label} type="button" onClick={() => setDesignSel(d.id, { option: i })} aria-pressed={sel.option === i} className="color-btn cursor-pointer rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold">{o.label} · {rand(o.price)}</button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="mt-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Colour — {sel.color}</p>
                          <ColorSwatches colors={d.colors} selected={sel.color} onSelect={(name) => setDesignSel(d.id, { color: name })} />
                        </div>
                        <div className="mt-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Size — {sel.size}</p>
                          <div className="mt-2 flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} type="button" onClick={() => setDesignSel(d.id, { size: s })} aria-pressed={sel.size === s} className="size-btn h-9 min-w-9 cursor-pointer rounded-lg border border-[var(--line)] px-2 text-sm font-bold">{s}</button>)}</div>
                        </div>
                        <button type="button" disabled={busyId === d.id} onClick={() => addDesignToCart(d)} className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60">{busyId === d.id ? "Adding…" : <>Add to Cart · {rand(option.price)} <ShoppingBag size={17} /></>}</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* SHOP THE DROP PAGE */}
        {activePage === "shop" && (
          <div>
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="shop" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div><h1 className="display text-[clamp(2rem,5vw,3.4rem)] font-black leading-none">SHOP THE DROP</h1><p className="mt-2 text-[var(--muted)]">One product per card. Clear prices. Choose your colour and size.</p></div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by collection">
                {["All", "CPT Collection", "JHB Move Collection", "Aura Essentials"].map((c) => (
                  <button key={c} type="button" onClick={() => setFilter(c)} aria-pressed={filter === c} className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${filter === c ? "border-[var(--gold)] bg-[var(--gold)] text-black" : "border-[var(--line)] hover:border-[var(--gold)]"}`}>{c}</button>
                ))}
              </div>

              <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((p) => {
                  const sel = selections[p.id];
                  const option = p.options ? p.options[sel.option] : null;
                  const price = option ? option.price : p.price;
                  const selectedColorObj = p.colors.find((c) => c.name === sel.color) ?? p.colors[0];
                  const isCustomColor = sel.color !== p.colors[0].name;
                  return (
                    <article key={p.id} className="card-hover flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
                      <div className="relative flex h-[380px] items-center justify-center overflow-hidden bg-black sm:h-[460px]">
                        <GarmentImage
                          src={p.image}
                          alt={`${p.name} — ${sel.color}`}
                          mode={p.recolorMode}
                          targetHex={selectedColorObj.hex}
                          secondaryHex={selectedColorObj.secondaryHex}
                          isDefaultColor={!isCustomColor}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-[var(--gold)]">{p.tag}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3"><h2 className="text-[17px] font-bold leading-snug [overflow-wrap:anywhere] sm:text-xl">{p.name}</h2><strong className="shrink-0 text-lg text-[var(--gold)]">{rand(price)}</strong></div>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{p.desc}</p>
                        {p.options && (
                          <div className="mt-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Garment — {option?.label} · {rand(price)}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {p.options.map((o, i) => (
                                <button key={o.label} type="button" onClick={() => setSel(p.id, { option: i })} aria-pressed={sel.option === i} className="color-btn cursor-pointer rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold">{o.label} · {rand(o.price)}</button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="mt-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Colour — {sel.color}</p>
                          <ColorSwatches colors={p.colors} selected={sel.color} onSelect={(name) => setSel(p.id, { color: name })} />
                        </div>
                        <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Size — {sel.size}</p><div className="mt-2 flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} type="button" onClick={() => setSel(p.id, { size: s })} aria-pressed={sel.size === s} className="size-btn h-9 min-w-9 cursor-pointer rounded-lg border border-[var(--line)] px-2 text-sm font-bold">{s}</button>)}</div></div>
                        <button type="button" disabled={busyId === p.id} onClick={() => addToCart(p)} className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3 font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60">{busyId === p.id ? "Adding…" : <>Add to Cart · {rand(price)} <ShoppingBag size={17} /></>}</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* COLLECTIONS PAGE */}
        {activePage === "collections" && (
          <div className="bg-[#0d0a08]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="collections" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
              <h1 className="display text-[clamp(2rem,5vw,3.4rem)] font-black">COLLECTIONS</h1>
              <div className="mt-7 grid gap-5 md:grid-cols-3">
                {[
                  { name: "CPT Collection", desc: "Where it started. Cape Town streets, coast and everyday confidence.", detail: "Tour Hoodie · 1 piece" },
                  { name: "JHB Move Collection", desc: "Built for motion. Bold layers for the city that never slows down.", detail: "Cargo Pants · Varsity Jacket" },
                  { name: "Aura Essentials", desc: "The foundation. Hoodies, tees, caps and beanies in everyday rotation.", detail: "Beanie + Black Tee Set" },
                ].map((c) => (
                  <article key={c.name} className="card-hover rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
                    <div className="display text-4xl font-black gold-text">{c.name.split(" ")[0]}</div>
                    <h2 className="mt-4 text-xl font-bold">{c.name}</h2><p className="mt-2 leading-relaxed text-[var(--muted)]">{c.desc}</p><p className="mt-5 text-sm font-semibold text-[var(--gold)]">{c.detail}</p>
                    <button type="button" onClick={() => { setFilter(c.name); navigateTo("shop"); }} className="mt-4 cursor-pointer font-bold text-white underline decoration-[var(--gold)] underline-offset-4">Shop {c.name} →</button>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* SIZE / SHIPPING / RETURNS PAGE */}
        {activePage === "info" && (
          <div className="bg-[#080604]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
              <h1 className="display mb-8 text-[clamp(2rem,5vw,3.4rem)] font-black">SIZE, SHIPPING & RETURNS</h1>
              <div className="grid gap-8 lg:grid-cols-3">
                <article><div className="flex items-center gap-2 text-[var(--gold)]"><Ruler size={20} /><h2 className="display text-xl font-black">SIZE GUIDE</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Our hoodies and tees are made with a relaxed, boxy fit. If you are between sizes, size down for a regular fit or keep your usual size for the oversized look.</p><div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)]"><table className="w-full text-left text-sm"><thead className="bg-[var(--surface-2)]"><tr><th className="p-3">Size</th><th className="p-3">Chest</th><th className="p-3">Fit</th></tr></thead><tbody>{[["S","96–101 cm","Regular"],["M","102–107 cm","Relaxed"],["L","108–114 cm","Relaxed"],["XL","115–122 cm","Oversized"],["XXL","123–130 cm","Oversized"]].map((r) => <tr key={r[0]} className="border-t border-[var(--line)]"><td className="p-3 font-bold">{r[0]}</td><td className="p-3">{r[1]}</td><td className="p-3">{r[2]}</td></tr>)}</tbody></table></div></article>
                <article><div className="flex items-center gap-2 text-[var(--gold)]"><Truck size={20} /><h2 className="display text-xl font-black">SHIPPING — SOUTH AFRICA</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Delivery across South Africa, including Cape Town and Johannesburg. Nationwide delivery via Courier Guy / Paxi style courier.</p><ul className="mt-4 space-y-2 text-sm"><li>• Delivery time: 3–5 working days</li><li>• CPT / JHB delivery available</li><li>• Pay via Capitec EFT at checkout</li><li>• Send proof of payment & confirm delivery fee on WhatsApp</li></ul></article>
                <article><div className="flex items-center gap-2 text-[var(--gold)]"><RotateCcw size={20} /><h2 className="display text-xl font-black">RETURNS</h2></div><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">Changed your mind or need another size? Message us on WhatsApp or Instagram within 7 days of delivery. Items must be unworn, unwashed and with tags attached.</p><p className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-relaxed">Size help? Message {WHATSAPP_NUMBER_DISPLAY} on WhatsApp before you order and we will help you choose.</p></article>
              </div>
            </section>
          </div>
        )}

        {/* BOOKS PAGE (DEDICATED SEPARATE PAGE) */}
        {activePage === "books" && (
          <div className="bg-[#130f1a]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <BooksSection />
          </div>
        )}

        {/* UPCOMING EVENT PAGE */}
        {activePage === "event" && (
          <div className="bg-[#080604]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="event" className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,460px)_1fr] lg:gap-14 lg:px-8">
              <div className="mx-auto w-full max-w-[460px]">
                <img
                  src={listeningEventUrl}
                  alt="Don Aza-Khem — The Aura Trilogy: The Listening Session, Cape Town. Venue, date and tickets to be announced."
                  referrerPolicy="no-referrer"
                  className="block aspect-[4/5] w-full rounded-3xl border border-[var(--line)] object-cover shadow-2xl"
                />
              </div>
              <div>
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/40 bg-[#1d1813] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)]">
                  <Calendar size={14} /> Upcoming Event · Cape Town
                </p>
                <h1 className="display text-[clamp(2.1rem,5vw,3.6rem)] font-black leading-[0.95]">
                  THE AURA TRILOGY<br />
                  <span className="gold-text">THE LISTENING SESSION</span>
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                  A rap album listening session experience — not a book launch. Three books, three acts: Violet, Gold, and Green, bringing together DJs, performers, fashion, and media.
                </p>
                <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                    <dt className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Location</dt>
                    <dd className="mt-1 flex items-center gap-2 font-bold text-[var(--cream)]">
                      <MapPin size={16} className="shrink-0 text-[var(--gold)]" /> Cape Town
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                    <dt className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Venue · Date · Tickets</dt>
                    <dd className="mt-1 flex items-center gap-2 font-bold text-[var(--gold)]">
                      <Calendar size={16} className="shrink-0" /> To Be Announced
                    </dd>
                  </div>
                </dl>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href={`https://wa.me/${WHATSAPP_WA_NUMBER}?text=${encodeURIComponent("Hi Don Aza-Khem, please keep me updated when the venue, date, and tickets for The Aura Trilogy Listening Session in Cape Town are announced.")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 font-bold text-black hover:bg-[var(--gold-2)]"
                  >
                    <MessageCircle size={18} /> Get Event Updates
                  </a>
                  <button
                    type="button"
                    onClick={() => navigateTo("books")}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] px-6 py-3 font-semibold hover:border-[var(--gold)]"
                  >
                    <BookOpen size={18} /> Explore The Trilogy
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ABOUT PAGE */}
        {activePage === "about" && (
          <div className="bg-[#080604]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="about" className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[.9fr_1.1fr] lg:px-8">
              <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--gold)]">The Story</p><h1 className="display mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-black leading-[0.95]">FROM CAPE TOWN,<br />FOR THE WORLD.</h1><p className="mt-5 text-2xl font-bold leading-snug">Feel the Aura.</p></div>
              <div className="space-y-4 leading-relaxed text-[var(--muted)]"><p>Don Aza-Khem is a Cape Town creator building a life around lifestyle, travel and motivation. AZA AURA is that energy made wearable — confidence you can put on before you walk out the door.</p><p>Every piece is designed to move with you: from a morning in the Mother City to a long road to Johannesburg and everywhere after that. It is streetwear with intention — bold, warm and grounded.</p><div className="flex flex-wrap gap-2 pt-2"><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Lifestyle</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Travel</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Motivation</span><span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Cape Town</span></div></div>
            </section>
          </div>
        )}

        {/* CONTACT PAGE */}
        {activePage === "contact" && (
          <div className="bg-[#080604]">
            <BackHomeBar onBack={() => navigateTo("home")} />
            <section id="contact" className="mx-auto grid max-w-[1280px] gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.2fr_.8fr] lg:px-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--gold)]">Get In Touch</p>
                <h1 className="display mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-black leading-[0.95]">CONTACT <span className="gold-text">AZA AURA</span></h1>
                <p className="mt-4 max-w-md leading-relaxed text-[var(--muted)]">Feel the Aura. Cape Town to the World. Official merch and books by Don Aza-Khem.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={YOUTUBE} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><Youtube size={17} /> YouTube · @Donaza-khem</a>
                  <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><Instagram size={17} /> Instagram · @aza_khem2026</a>
                  <a href={GUMROAD} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-sm font-semibold hover:border-[var(--gold)]"><BookOpen size={17} /> Books · Gumroad</a>
                </div>
              </div>
              <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
                <h2 className="display text-xl font-black">DIRECT DETAILS</h2>
                <p className="mt-4 flex items-start gap-2.5 text-[var(--muted)]"><MapPin size={18} className="mt-0.5 shrink-0 text-[var(--gold)]" /> Cape Town, South Africa</p>
                <p className="mt-3 flex items-center gap-2.5 text-[var(--muted)]"><MessageCircle size={18} className="shrink-0 text-[var(--gold)]" /> WhatsApp · {WHATSAPP_NUMBER_DISPLAY}</p>
                <p className="mt-3 flex items-center gap-2.5 text-[var(--muted)]"><Mail size={18} className="shrink-0 text-[var(--gold)]" /> {ORDER_EMAIL}</p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <a href={`https://wa.me/${WHATSAPP_WA_NUMBER}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-5 py-2.5 text-sm font-bold text-black hover:bg-[var(--gold-2)]"><MessageCircle size={16} /> Order on WhatsApp</a>
                  <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-5 py-2.5 text-sm font-semibold hover:border-[var(--gold)]"><Instagram size={16} /> DM Instagram</a>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* COMPACT FOOTER (NO BOOKS ON LANDING PAGE) */}
      <footer className="border-t border-[var(--line)] px-4 py-5 text-center text-xs text-[var(--muted)]">
        © {new Date().getFullYear()} AZA AURA — Official Merch · Don Aza-Khem · Feel the Aura.
      </footer>

      {/* CART DRAWER & CHECK OUT */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={checkoutStep === "checkout" ? "Check out" : "Shopping cart"}>
          <div className="min-h-full flex items-center justify-center px-3 sm:px-6">
            <div className="w-full max-w-[560px] rounded-[28px] border border-[var(--line)] bg-[#14100c] p-5 shadow-2xl sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {checkoutStep === "checkout" && (
                    <button
                      type="button"
                      onClick={() => { setCheckoutStep("cart"); setCartError(null); }}
                      aria-label="Back to cart"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)]"
                    >
                      <ArrowLeft size={17} />
                    </button>
                  )}
                  <h2 className="display text-2xl font-black">
                    {checkoutStep === "checkout" ? (
                      <>CHECK <span className="text-[var(--gold)]">OUT</span></>
                    ) : (
                      <>YOUR CART <span className="text-[var(--gold)]">({totalQty})</span></>
                    )}
                  </h2>
                </div>
                <button type="button" onClick={closeCartDrawer} aria-label="Close cart" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)]"><X size={18} /></button>
              </div>
              {cartError && <p className="mt-4 rounded-xl bg-red-950/60 px-3 py-2 text-sm text-red-200">{cartError}</p>}
              {cartNotice && checkoutStep === "cart" && <p className="mt-4 rounded-xl bg-[#1f2a1a] px-3 py-2 text-sm text-green-200">{cartNotice}</p>}

              {cart.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[var(--line)] p-6 text-center">
                  <ShoppingBag className="mx-auto text-[var(--gold)]" />
                  <p className="mt-3 font-bold">Your cart is empty.</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">Choose a size and add a piece from the shop.</p>
                  <button type="button" onClick={closeCartDrawer} className="mt-4 cursor-pointer rounded-full bg-[var(--gold)] px-5 py-2.5 text-sm font-bold text-black hover:bg-[var(--gold-2)]">Continue Shopping</button>
                </div>
              ) : checkoutStep === "cart" ? (
                <>
                  <ul className="mt-5 space-y-3">{cart.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[#1d1813] p-3">
                      <div className="min-w-0"><p className="font-bold leading-snug [overflow-wrap:anywhere]">{r.value.name}</p><p className="mt-1 text-sm text-[var(--muted)]">{r.value.size} · {r.value.color}</p><p className="mt-1 font-bold text-[var(--gold)]">{rand(r.value.price)}</p></div>
                      <div className="flex shrink-0 items-center gap-2"><button type="button" disabled={busyId === r.id} onClick={() => changeQty(r, r.value.qty - 1)} aria-label="Decrease quantity" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)]"><Minus size={15} /></button><span className="w-5 text-center font-bold">{r.value.qty}</span><button type="button" disabled={busyId === r.id} onClick={() => changeQty(r, r.value.qty + 1)} aria-label="Increase quantity" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)]"><Plus size={15} /></button></div>
                    </li>
                  ))}</ul>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4"><span className="font-bold">Total</span><strong className="display text-2xl text-[var(--gold)]">{rand(total)}</strong></div>
                  <button
                    type="button"
                    onClick={() => { setOrderRef(createOrderRef()); setCheckoutStep("checkout"); setCartError(null); setCopiedField(null); }}
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-3.5 text-base font-bold text-black hover:bg-[var(--gold-2)]"
                  >
                    <ShoppingBag size={18} /> Check Out · {rand(total)}
                  </button>
                  <button type="button" onClick={closeCartDrawer} className="mt-3 w-full cursor-pointer rounded-full border border-[var(--line)] py-3 font-semibold hover:border-[var(--gold)]">Keep Shopping</button>
                </>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-[var(--line)] bg-[#1d1813] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Order {orderRef} · {totalQty} {totalQty === 1 ? "item" : "items"}</span>
                      <strong className="text-lg font-black text-[var(--gold)]">{rand(total)}</strong>
                    </div>
                    <ul className="mt-2.5 space-y-1 text-sm text-[var(--cream)]/90">
                      {cart.map((r) => (
                        <li key={r.id} className="flex justify-between gap-2">
                          <span className="min-w-0 truncate">{r.value.qty}× {r.value.name} ({r.value.size})</span>
                          <span className="shrink-0 text-[var(--muted)]">{rand(r.value.price * r.value.qty)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Step 1: Delivery Details */}
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--gold)]">1. Delivery Details</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Full Name</span>
                        <input
                          type="text"
                          value={orderForm.name}
                          onChange={(e) => setOrderForm((f) => ({ ...f, name: e.target.value }))}
                          placeholder="Your name"
                          className="w-full rounded-xl border border-[var(--line)] bg-[#0b0907] px-3 py-2.5 text-sm text-[var(--cream)] placeholder:text-[var(--muted)]/60 focus:border-[var(--gold)] focus:outline-none"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Phone or Email</span>
                        <input
                          type="text"
                          value={orderForm.contact}
                          onChange={(e) => setOrderForm((f) => ({ ...f, contact: e.target.value }))}
                          placeholder="073 000 0000"
                          className="w-full rounded-xl border border-[var(--line)] bg-[#0b0907] px-3 py-2.5 text-sm text-[var(--cream)] placeholder:text-[var(--muted)]/60 focus:border-[var(--gold)] focus:outline-none"
                        />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">City / Suburb</span>
                        <input
                          type="text"
                          value={orderForm.city}
                          onChange={(e) => setOrderForm((f) => ({ ...f, city: e.target.value }))}
                          placeholder="Cape Town, Sea Point"
                          className="w-full rounded-xl border border-[var(--line)] bg-[#0b0907] px-3 py-2.5 text-sm text-[var(--cream)] placeholder:text-[var(--muted)]/60 focus:border-[var(--gold)] focus:outline-none"
                        />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-1 block text-xs font-semibold text-[var(--muted)]">Delivery Address or Paxi Point</span>
                        <input
                          type="text"
                          value={orderForm.address}
                          onChange={(e) => setOrderForm((f) => ({ ...f, address: e.target.value }))}
                          placeholder="Street address or nearest Paxi / Courier Guy point"
                          className="w-full rounded-xl border border-[var(--line)] bg-[#0b0907] px-3 py-2.5 text-sm text-[var(--cream)] placeholder:text-[var(--muted)]/60 focus:border-[var(--gold)] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Step 2: Capitec EFT Payment Details */}
                  <div className="rounded-2xl border border-[var(--gold)]/40 bg-[#1f190f] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                        <Landmark size={15} /> 2. Pay via Capitec EFT
                      </p>
                      <button
                        type="button"
                        onClick={() => copyText("eft", `Bank: ${CAPITEC_DETAILS.bank}\nAccount Holder: ${CAPITEC_DETAILS.accountHolder}\nAccount Number: ${CAPITEC_DETAILS.accountNumber}\nBranch Code: ${CAPITEC_DETAILS.branchCode}\nReference: ${paymentReference}\nAmount: ${rand(total)}`)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--gold)]/50 bg-black/50 px-2.5 py-1 text-[11px] font-bold text-[var(--gold)] hover:bg-black"
                      >
                        {copiedField === "eft" ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy All</>}
                      </button>
                    </div>

                    <dl className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--muted)]">Bank</dt>
                        <dd className="font-bold text-[var(--cream)]">{CAPITEC_DETAILS.bank}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--muted)]">Account Holder</dt>
                        <dd className="font-bold text-[var(--cream)]">{CAPITEC_DETAILS.accountHolder}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--muted)]">Account Number</dt>
                        <dd className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[var(--cream)]">{CAPITEC_DETAILS.accountNumber}</span>
                          <button
                            type="button"
                            onClick={() => copyText("acct", CAPITEC_DETAILS.accountNumber)}
                            aria-label="Copy account number"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--line)] bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-[var(--gold)] hover:border-[var(--gold)]"
                          >
                            {copiedField === "acct" ? <Check size={11} /> : <Copy size={11} />}
                            {copiedField === "acct" ? "Copied" : "Copy"}
                          </button>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--muted)]">Branch Code</dt>
                        <dd className="font-mono font-bold text-[var(--cream)]">{CAPITEC_DETAILS.branchCode}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/80 pt-2">
                        <dt className="text-[var(--muted)]">Payment Ref</dt>
                        <dd className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[var(--gold)]">{paymentReference}</span>
                          <button
                            type="button"
                            onClick={() => copyText("ref", paymentReference)}
                            aria-label="Copy payment reference"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--line)] bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-[var(--gold)] hover:border-[var(--gold)]"
                          >
                            {copiedField === "ref" ? <Check size={11} /> : <Copy size={11} />}
                            {copiedField === "ref" ? "Copied" : "Copy"}
                          </button>
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--muted)]">Amount Due</dt>
                        <dd className="text-right">
                          <strong className="font-black text-[var(--gold)]">{rand(total)}</strong>
                          <span className="block text-[11px] text-[var(--muted)]">+ delivery fee confirmed on WhatsApp</span>
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Step 3: Send Proof on WhatsApp */}
                  <div className="rounded-2xl border border-emerald-500/35 bg-[#0e1a12] p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">3. Send Proof of Payment on WhatsApp</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                      Tap below to open WhatsApp (<strong className="text-[var(--cream)]">{WHATSAPP_NUMBER_DISPLAY}</strong>) with your order pre-filled, then attach your Capitec proof of payment.
                    </p>
                    <a
                      href={whatsappCheckoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3.5 text-sm font-black text-black hover:bg-emerald-400"
                    >
                      <MessageCircle size={18} /> Send Order & Proof on WhatsApp
                    </a>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => copyText("order", orderSummaryText)}
                        className="flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--line)] bg-black/50 py-2.5 text-xs font-semibold text-[var(--cream)] hover:border-[var(--gold)]"
                      >
                        {copiedField === "order" ? <><Check size={14} /> Order Copied</> : <><Copy size={14} /> Copy Order</>}
                      </button>
                      <a
                        href={`mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(`AZA AURA Order ${orderRef} — ${rand(total)}`)}&body=${encodeURIComponent(orderSummaryText)}`}
                        className="flex items-center justify-center gap-1.5 rounded-full border border-[var(--line)] bg-black/50 py-2.5 text-xs font-semibold text-[var(--cream)] hover:border-[var(--gold)]"
                      >
                        <Mail size={14} /> Email Order
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
