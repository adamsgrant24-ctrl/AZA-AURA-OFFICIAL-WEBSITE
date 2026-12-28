import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const ROOT = process.cwd();
const POSTER_PATH = path.join(ROOT, 'src/assets/images/aura_listening_event_clean.jpg');
const OUT_DIR = path.join(ROOT, 'public/downloads');
const OUT_PATH = path.join(OUT_DIR, 'aura-trilogy-listening-session-deck.pdf');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Fonts (full Unicode including em-dash, dagger, smart quotes)
const FONT_SERIF = '/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf';
const FONT_SERIF_BOLD = '/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf';
const FONT_SANS = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf';
const FONT_SANS_BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf';
const FONT_SANS_ITALIC = '/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf';

// Exact theme tokens matching ListeningSessionSection.tsx + index.css
const C = {
  bg: '#070510',
  surface: '#100b1f',
  surface2: '#17102b',
  surfaceAlt: '#0c0818',
  ink: '#f4efff',
  muted: '#b9aed6',
  dim: '#877aa8',
  line: '#32284e',
  violet: '#c084fc',
  violetDeep: '#6d28d9',
  gold: '#f5b82e',
  goldDeep: '#a16207',
  green: '#4ade80',
  greenDeep: '#15803d',
  darkText: '#12081f',
};

// A4 portrait dimensions (pt)
const W = 595.28;
const H = 841.89;
const M = 42;
const CW = W - M * 2;
const TOTAL_PAGES = 5;

// Exact data from ListeningSessionSection.tsx
const ACTS = [
  {
    id: 'violet',
    numeral: 'I',
    title: 'FEEL THE AURA',
    color: C.violet,
    deep: C.violetDeep,
    book: 'Book One of the trilogy',
    album: 'Original album, performed live',
    look: 'Violet fashion look',
  },
  {
    id: 'gold',
    numeral: 'II',
    title: 'THE AURA EFFECT',
    color: C.gold,
    deep: C.goldDeep,
    book: 'Book Two of the trilogy',
    album: 'Original album, performed live',
    look: 'Gold fashion look',
  },
  {
    id: 'green',
    numeral: 'III',
    title: 'CARRY THE AURA',
    color: C.green,
    deep: C.greenDeep,
    book: 'Book Three of the trilogy',
    album: 'Original album, performed live',
    look: 'Green fashion look',
  },
];

const PACKAGES = [
  {
    id: 'act',
    name: 'Act Partner',
    price: 'R25,000',
    tagline: 'Own one act — violet, gold or green.',
    accent: C.violet,
    perks: [
      'Logo placement for your chosen act',
      'Stage mention during the act',
      '2 social posts/stories tied to the act',
      '2 VIP seats',
      '1 signed trilogy set',
    ],
  },
  {
    id: 'official',
    name: 'Official Partner',
    price: 'R50,000',
    tagline: 'Present across all three acts.',
    accent: C.gold,
    perks: [
      'Logo placement across all three acts',
      'Product placement in the gallery',
      '4 social posts/stories and event content',
      '4 VIP seats',
      '2 signed trilogy sets',
    ],
  },
  {
    id: 'presenting',
    name: 'Presenting Partner',
    price: 'R100,000+',
    tagline: 'The session, presented by your brand.',
    accent: C.green,
    perks: [
      '“Presented by” naming on the session',
      'Top logo placement, in room and on stream',
      'Livestream branding',
      '8 VIP seats',
      '4 signed trilogy sets',
      'First option on Johannesburg',
    ],
  },
];

const COMPARISON = [
  { label: 'Price', values: ['R25,000', 'R50,000', 'R100,000+'] },
  {
    label: 'Owns',
    values: ['One act — violet, gold or green', 'All three acts', 'The whole night'],
  },
  {
    label: 'Naming',
    values: [
      '“Gold Act Partner” — the act named for your brand',
      '“Official Partner” of the session',
      'The Aura Trilogy Listening Session, presented by [Brand]',
    ],
  },
  {
    label: 'Logo',
    values: [
      "On that act's visuals only",
      'On all event visuals',
      'Top logo, biggest, everywhere',
    ],
  },
  {
    label: 'Stage mention',
    values: ['Once, before their act', 'Before each act', 'Opening, each act and closing'],
  },
  {
    label: 'Livestream',
    values: [
      'Logo in their act segment',
      'Logo throughout',
      'Presented-by branding on stream open and close',
    ],
  },
  {
    label: 'Social content',
    values: ['2 posts/stories', '4 posts/stories', 'Full campaign — before, during, after'],
  },
  { label: 'VIP seats', values: ['2', '4', '8'] },
  { label: 'Signed trilogy sets', values: ['1', '2', '4'] },
  {
    label: 'Category exclusivity',
    values: ['In their act only', 'Whole event', 'Whole event — no rival brand at any level'],
  },
  {
    label: 'Johannesburg option',
    values: ['None', 'First refusal', 'First option locked in'],
  },
];

const IN_KIND = [
  'Drinks',
  'Streetwear & fashion looks',
  'Printing',
  'Livestream production',
  'Photography & media',
  'Hospitality & transport',
];

const ROUTE = ['Cape Town', 'Johannesburg', 'New York', 'Los Angeles', 'London'];

const CONTACTS = [
  {
    label: 'WHATSAPP — UPDATES & SPONSORS',
    value: '073 628 5307',
    sub: 'Direct message for event updates & bookings',
    href: 'https://wa.me/27736285307?text=' + encodeURIComponent(
      "Hi Don Aza-Khem, I'm reaching out regarding The Aura Trilogy Cape Town Listening Session."
    ),
    accent: C.green,
  },
  {
    label: 'EMAIL',
    value: 'azakhem26@gmail.com',
    sub: 'Sponsorship decks, media & enquiries',
    href: 'mailto:azakhem26@gmail.com?subject=' + encodeURIComponent(
      'The Aura Trilogy — Cape Town Listening Session Enquiry'
    ),
    accent: C.gold,
  },
  {
    label: 'THE AURA TRILOGY — GUMROAD',
    value: 'donazakhem.gumroad.com',
    sub: 'Explore all three books online',
    href: 'https://donazakhem.gumroad.com',
    accent: C.violet,
  },
  {
    label: 'INSTAGRAM',
    value: '@aza_khem2026',
    sub: 'Follow announcements & behind the scenes',
    href: 'https://instagram.com/aza_khem2026',
    accent: C.gold,
  },
  {
    label: 'YOUTUBE',
    value: '@Donaza-khem',
    sub: 'Music, visuals & livestream channel',
    href: 'https://youtube.com/@Donaza-khem',
    accent: C.violet,
  },
];

// Deterministic PRNG for starfield so output is crisp & reproducible
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawGlow(doc, cx, cy, maxR, color, maxOpacity = 0.14) {
  const steps = 28;
  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    const r = maxR * t;
    const op = (maxOpacity / steps) * 2.2 * Math.pow(1 - t, 1.45);
    if (op <= 0.001) continue;
    doc.save().circle(cx, cy, r).fillColor(color).fillOpacity(op).fill().restore();
  }
}

function drawCosmicBg(doc, pageNum, glowColor = C.violet, showSecondaryGlow = true) {
  // Base background
  doc.save().rect(0, 0, W, H).fill(C.bg).restore();

  // Ambient cosmic radial glows
  drawGlow(doc, W * 0.5, -20, 340, glowColor, 0.24);
  if (showSecondaryGlow) {
    drawGlow(doc, W * 0.88, H * 0.86, 260, C.green, 0.10);
    drawGlow(doc, W * 0.08, H * 0.65, 220, C.gold, 0.09);
  }

  // Subtle starfield
  const rng = makeRng(1000 + pageNum * 77);
  for (let i = 0; i < 62; i++) {
    const sx = rng() * W;
    const sy = rng() * H;
    const sr = 0.4 + rng() * 1.1;
    const op = 0.15 + rng() * 0.55;
    doc.save().circle(sx, sy, sr).fillColor('#ffffff').fillOpacity(op).fill().restore();
  }

  // Subtle top accent hairline
  doc.save().moveTo(M, 30).lineTo(W - M, 30).lineWidth(0.6).strokeColor(C.line).stroke().restore();

  // Footer
  doc.save().moveTo(M, H - 36).lineTo(W - M, H - 36).lineWidth(0.6).strokeColor(C.line).stroke().restore();
  doc.font(FONT_SANS).fontSize(7.5).fillColor(C.dim);
  doc.text('DON AZA-KHEM  ·  THE AURA TRILOGY: CAPE TOWN LISTENING SESSION', M, H - 27, {
    width: CW - 80,
    lineBreak: false,
  });
  doc.font(FONT_SANS_BOLD).fontSize(7.5).fillColor(C.muted);
  doc.text(`PAGE ${pageNum} OF ${TOTAL_PAGES}`, W - M - 80, H - 27, {
    width: 80,
    align: 'right',
    lineBreak: false,
  });
}

function drawCheck(doc, x, y, color, size = 8.5) {
  doc.save()
    .lineWidth(1.6)
    .lineCap('round')
    .lineJoin('round')
    .strokeColor(color)
    .moveTo(x, y + size * 0.52)
    .lineTo(x + size * 0.36, y + size * 0.88)
    .lineTo(x + size, y + size * 0.15)
    .stroke()
    .restore();
}

function drawTopBar(doc, rightLabel = 'STREAMED LIVE', rightColor = C.violet) {
  doc.font(FONT_SANS_BOLD).fontSize(7.5).fillColor(C.muted);
  doc.text('DON AZA-KHEM', M, 15, { characterSpacing: 2.2, lineBreak: false });

  doc.font(FONT_SANS_BOLD).fontSize(7.5).fillColor(C.muted);
  const labelW = doc.widthOfString(rightLabel, { characterSpacing: 1.8 });
  const textX = W - M - labelW;
  const dotX = textX - 9;
  doc.save().circle(dotX, 19.5, 2.5).fill(rightColor).restore();
  doc.text(rightLabel, textX, 15, { width: labelW + 2, characterSpacing: 1.8, lineBreak: false });
}

function drawSectionHeader(doc, kicker, title, subtitle, y, kickerColor = C.violet) {
  doc.font(FONT_SERIF_BOLD).fontSize(8.5).fillColor(kickerColor);
  doc.text(kicker, M, y, { width: CW, characterSpacing: 3.2 });

  doc.font(FONT_SERIF_BOLD).fontSize(26).fillColor(C.ink);
  const titleY = y + 17;
  doc.text(title, M, titleY, { width: CW, lineGap: 2 });
  const titleH = doc.heightOfString(title, { width: CW, lineGap: 2 });

  let nextY = titleY + titleH + 8;
  if (subtitle) {
    doc.font(FONT_SANS).fontSize(10.5).fillColor(C.muted);
    doc.text(subtitle, M, nextY, { width: CW - 20, lineGap: 3.5 });
    nextY += doc.heightOfString(subtitle, { width: CW - 20, lineGap: 3.5 });
  }
  return nextY;
}

const doc = new PDFDocument({
  size: 'A4',
  margin: 0,
  autoFirstPage: false,
  info: {
    Title: 'Don Aza-Khem — The Aura Trilogy: Cape Town Listening Session & Sponsorship Deck',
    Author: 'Don Aza-Khem',
    Subject: 'Official Event Poster, Three Acts, Sponsor Packages, Comparison & Contact',
    Keywords: 'Don Aza-Khem, The Aura Trilogy, Cape Town, Listening Session, Sponsorship Deck, Youngblood Africa',
  },
});

const stream = fs.createWriteStream(OUT_PATH);
doc.pipe(stream);

// ============================================================================
// PAGE 1 — COVER & OFFICIAL POSTER
// ============================================================================
doc.addPage({ size: 'A4', margin: 0 });
drawCosmicBg(doc, 1, C.violet, true);
drawTopBar(doc, 'STREAMED LIVE', C.violet);

// Subtle tri-color top glow behind poster
drawGlow(doc, W * 0.25, 290, 170, C.violet, 0.20);
drawGlow(doc, W * 0.50, 260, 160, C.gold, 0.16);
drawGlow(doc, W * 0.75, 290, 170, C.green, 0.18);

// Official Poster centered (4:5 ratio)
const posterW = 356;
const posterH = 445;
const posterX = (W - posterW) / 2;
const posterY = 50;

// Luminous rounded frame
doc.save()
  .roundedRect(posterX - 4, posterY - 4, posterW + 8, posterH + 8, 16)
  .lineWidth(1.2)
  .strokeColor(C.violet)
  .strokeOpacity(0.55)
  .stroke()
  .restore();

doc.save()
  .roundedRect(posterX, posterY, posterW, posterH, 13)
  .clip();
doc.image(POSTER_PATH, posterX, posterY, { width: posterW, height: posterH });
doc.restore();

// Kicker & Main Headline under poster
let y1 = posterY + posterH + 22;
doc.font(FONT_SERIF_BOLD).fontSize(8.5).fillColor(C.violet);
doc.text('OFFICIAL POSTER', M, y1, { width: CW, align: 'center', characterSpacing: 3.8 });

y1 += 17;
doc.font(FONT_SERIF_BOLD).fontSize(24.5).fillColor(C.ink);
doc.text('A rap album listening session experience', M, y1, {
  width: CW,
  align: 'center',
  lineGap: 2,
});

y1 += doc.heightOfString('A rap album listening session experience', { width: CW, lineGap: 2 }) + 12;
doc.font(FONT_SANS).fontSize(10.5).fillColor(C.muted);
const coverSummary =
  'Three books, three acts — Violet, Gold, and Green — bringing together DJs, performers, fashion, and media at Youngblood Africa, Bree Street. Date and tickets will be announced soon.';
doc.text(coverSummary, M + 12, y1, {
  width: CW - 24,
  align: 'center',
  lineGap: 4,
});

// Event fact strip at bottom of Page 1
const stripY = 716;
const stripH = 66;
doc.save()
  .roundedRect(M, stripY, CW, stripH, 12)
  .fillAndStroke(C.surface, C.line)
  .restore();

const colW = CW / 3;
const facts = [
  { label: 'VENUE', main: 'Youngblood Africa', sub: 'Bree Street, 3-storey gallery, Cape Town', color: C.violet },
  { label: 'DATE & TICKETS', main: 'To Be Announced', sub: 'Official announcement coming soon', color: C.gold },
  { label: 'EXPERIENCE', main: 'Live & Streamed', sub: 'Three books · Three albums · Three acts', color: C.green },
];
facts.forEach((f, idx) => {
  const cx = M + idx * colW;
  if (idx > 0) {
    doc.save().moveTo(cx, stripY + 12).lineTo(cx, stripY + stripH - 12).lineWidth(0.7).strokeColor(C.line).stroke().restore();
  }
  doc.font(FONT_SANS_BOLD).fontSize(7).fillColor(f.color);
  doc.text(f.label, cx + 10, stripY + 13, { width: colW - 20, align: 'center', characterSpacing: 1.5 });
  doc.font(FONT_SERIF_BOLD).fontSize(11).fillColor(C.ink);
  doc.text(f.main, cx + 10, stripY + 26, { width: colW - 20, align: 'center' });
  doc.font(FONT_SANS).fontSize(7.5).fillColor(C.muted);
  doc.text(f.sub, cx + 8, stripY + 43, { width: colW - 16, align: 'center' });
});

// ============================================================================
// PAGE 2 — THE CONCEPT & THREE ACTS
// ============================================================================
doc.addPage({ size: 'A4', margin: 0 });
drawCosmicBg(doc, 2, C.gold, true);
drawTopBar(doc, 'THE THREE ACTS', C.gold);

let y2 = drawSectionHeader(
  doc,
  'THE AURA TRILOGY',
  'Cape Town Listening Session',
  'Not a normal book launch. A three-act gallery event — three books, three original albums, three fashion looks — performed in one room and streamed to the world.',
  52,
  C.gold
);

// Triple Aura Rings visual
const ringCenterY = y2 + 86;
const ringRadius = 60;
const ringCenters = [M + CW * 0.19, M + CW * 0.5, M + CW * 0.81];

ACTS.forEach((act, i) => {
  const rx = ringCenters[i];
  drawGlow(doc, rx, ringCenterY, ringRadius + 28, act.color, 0.24);

  // Outer solid glowing ring
  doc.save().circle(rx, ringCenterY, ringRadius).lineWidth(2).strokeColor(act.color).stroke().restore();
  // Middle dashed ring
  doc.save().circle(rx, ringCenterY, ringRadius * 0.82).lineWidth(0.9).dash(4, { space: 4 }).strokeColor(act.color).strokeOpacity(0.65).stroke().restore();
  doc.undash();
  // Inner solid ring
  doc.save().circle(rx, ringCenterY, ringRadius * 0.65).lineWidth(0.8).strokeColor(act.color).strokeOpacity(0.45).stroke().restore();

  doc.font(FONT_SERIF_BOLD).fontSize(7.5).fillColor(act.color);
  doc.text(`ACT ${act.numeral}`, rx - 44, ringCenterY - 22, { width: 88, align: 'center', characterSpacing: 2.5 });
  doc.font(FONT_SERIF_BOLD).fontSize(10.2).fillColor(C.ink);
  doc.text(act.title, rx - 42, ringCenterY - 7, { width: 84, align: 'center', lineGap: 1.5 });
});

// Stacked detailed cards for the 3 acts
let cardY = ringCenterY + ringRadius + 30;
const actCardH = 92;
ACTS.forEach((act) => {
  drawGlow(doc, M + 40, cardY + actCardH / 2, 70, act.color, 0.10);

  doc.save()
    .roundedRect(M, cardY, CW, actCardH, 12)
    .fillAndStroke(C.surface, C.line)
    .restore();

  // Left colored accent bar
  doc.save()
    .roundedRect(M, cardY, 6, actCardH, 3)
    .fill(act.color)
    .restore();

  // Left numeral column
  doc.font(FONT_SERIF_BOLD).fontSize(8).fillColor(act.color);
  doc.text(`ACT ${act.numeral}`, M + 22, cardY + 17, { characterSpacing: 3 });

  doc.font(FONT_SERIF_BOLD).fontSize(17.5).fillColor(C.ink);
  doc.text(act.title, M + 22, cardY + 32, { width: 230 });

  doc.font(FONT_SANS).fontSize(8.5).fillColor(C.muted);
  doc.text('Open for an Act Partner  ·  R25,000', M + 22, cardY + 61, { width: 230 });

  // Vertical divider
  const divX = M + 266;
  doc.save().moveTo(divX, cardY + 16).lineTo(divX, cardY + actCardH - 16).lineWidth(0.7).strokeColor(C.line).stroke().restore();

  // Right attributes list
  const items = [
    { k: 'BOOK', v: act.book },
    { k: 'MUSIC', v: act.album },
    { k: 'FASHION', v: act.look },
  ];
  items.forEach((it, idx) => {
    const iy = cardY + 18 + idx * 21.5;
    doc.save().circle(divX + 20, iy + 5.5, 2.5).fill(act.color).restore();
    doc.font(FONT_SANS_BOLD).fontSize(7.5).fillColor(act.color);
    doc.text(it.k, divX + 30, iy + 1, { width: 52, characterSpacing: 1.2 });
    doc.font(FONT_SANS).fontSize(9.2).fillColor(C.ink);
    doc.text(it.v, divX + 86, iy, { width: CW - (divX - M) - 96 });
  });

  cardY += actCardH + 12;
});

// Venue & note box at bottom
const noteY = cardY + 8;
const noteH = 80;
doc.save()
  .roundedRect(M, noteY, CW, noteH, 12)
  .fillAndStroke(C.surface2, C.line)
  .restore();

doc.font(FONT_SERIF_BOLD).fontSize(9.5).fillColor(C.gold);
doc.text('EACH ACT CARRIES ITS OWN SPONSOR', M + 20, noteY + 15, { width: CW - 40, characterSpacing: 1.5 });

doc.font(FONT_SANS).fontSize(9.2).fillColor(C.muted);
doc.text(
  'Act I (Feel The Aura — Violet), Act II (The Aura Effect — Gold), and Act III (Carry The Aura — Green) are each open for an Act Partner. Official Partners present across all three acts, and the Presenting Partner claims naming rights for the entire night.',
  M + 20,
  noteY + 32,
  { width: CW - 40, lineGap: 3 }
);

// Location strip safely positioned well below the note box
const locY = noteY + noteH + 22;
doc.font(FONT_SANS_BOLD).fontSize(8.5).fillColor(C.ink);
doc.text('Youngblood Africa, Bree Street', M, locY, { width: CW, align: 'center', continued: false });
doc.font(FONT_SANS).fontSize(8).fillColor(C.muted);
doc.text('3-storey gallery, Cape Town   ·   Date & tickets: To Be Announced', M, locY + 14, { width: CW, align: 'center' });

// ============================================================================
// PAGE 3 — SPONSOR PACKAGES
// ============================================================================
doc.addPage({ size: 'A4', margin: 0 });
drawCosmicBg(doc, 3, C.green, true);
drawTopBar(doc, 'SPONSOR PACKAGES', C.green);

let y3 = drawSectionHeader(
  doc,
  'PARTNERSHIPS',
  'Sponsor packages',
  'Act, Official and Presenting partnerships are open now, ahead of the public announcement. Choose the level that matches the presence you want in the room and on stream.',
  52,
  C.green
);

let py = y3 + 18;
PACKAGES.forEach((pkg, idx) => {
  const perkRows = Math.ceil(pkg.perks.length / 2);
  const ph = 92 + perkRows * 22;

  drawGlow(doc, W - M - 80, py + 40, 88, pkg.accent, 0.12);

  if (idx < 2) {
    doc.save().roundedRect(M, py, CW, ph, 13).fill(C.surface).restore();
    doc.save().roundedRect(M, py, CW, ph, 13).lineWidth(1).strokeColor(C.line).stroke().restore();
  } else {
    doc.save().roundedRect(M, py, CW, ph, 13).fill(C.surface2).restore();
    doc.save().roundedRect(M, py, CW, ph, 13).lineWidth(1.2).strokeColor(pkg.accent).strokeOpacity(0.75).stroke().restore();
  }

  // Left accent bar
  doc.save().roundedRect(M, py, 6, ph, 3).fill(pkg.accent).restore();

  // Header row inside card
  doc.font(FONT_SANS_BOLD).fontSize(8.2).fillColor(pkg.accent);
  doc.text(pkg.name.toUpperCase(), M + 24, py + 16, { width: 280, characterSpacing: 2.2 });

  doc.font(FONT_SANS).fontSize(9.5).fillColor(C.muted);
  doc.text(pkg.tagline, M + 24, py + 32, { width: 290 });

  // Big Price right-aligned
  doc.font(FONT_SERIF_BOLD).fontSize(26).fillColor(C.ink);
  doc.text(pkg.price, M + 300, py + 14, { width: CW - 324, align: 'right' });

  // Badge for top tier
  if (idx === 2) {
    doc.font(FONT_SANS_BOLD).fontSize(6.8).fillColor(pkg.accent);
    doc.text('HEADLINE TIER  ·  FULL EXCLUSIVITY', M + 300, py + 46, {
      width: CW - 324,
      align: 'right',
      characterSpacing: 1.1,
    });
  }

  // Divider inside card
  const pDivY = py + 62;
  doc.save().moveTo(M + 24, pDivY).lineTo(W - M - 24, pDivY).lineWidth(0.7).strokeColor(C.line).stroke().restore();

  doc.font(FONT_SANS_BOLD).fontSize(6.8).fillColor(C.dim);
  doc.text('INCLUDED BENEFITS', M + 24, pDivY + 8, { characterSpacing: 1.8 });

  // 2-column perks list
  const halfW = (CW - 68) / 2;
  pkg.perks.forEach((perk, pIdx) => {
    const col = pIdx % 2;
    const row = Math.floor(pIdx / 2);
    const kx = M + 24 + col * (halfW + 20);
    const ky = pDivY + 23 + row * 22;
    drawCheck(doc, kx, ky + 1.5, pkg.accent, 8.2);
    doc.font(FONT_SANS).fontSize(9.2).fillColor(C.ink);
    doc.text(perk, kx + 14, ky, { width: halfW - 14, lineGap: 1.2 });
  });

  py += ph + 14;
});

// Bottom CTA hint box positioned dynamically well below last card
const hintY = Math.max(py + 12, 686);
doc.save().roundedRect(M, hintY, CW, 62, 12).fillAndStroke(C.surface, C.line).restore();
doc.font(FONT_SERIF_BOLD).fontSize(9.5).fillColor(C.gold);
doc.text('READY TO RESERVE A TIER?', M + 20, hintY + 14, { characterSpacing: 1.4 });
doc.font(FONT_SANS).fontSize(9).fillColor(C.muted);
doc.text(
  'Turn to Page 4 for the full ownership comparison matrix and in-kind partner categories, or contact Don Aza-Khem directly on Page 5 (WhatsApp 073 628 5307 · azakhem26@gmail.com).',
  M + 20,
  hintY + 31,
  { width: CW - 40, lineGap: 2.5 }
);

// ============================================================================
// PAGE 4 — COMPARISON TABLE & IN-KIND PARTNERS
// ============================================================================
doc.addPage({ size: 'A4', margin: 0 });
drawCosmicBg(doc, 4, C.violet, true);
drawTopBar(doc, 'COMPARISON MATRIX', C.violet);

let y4 = drawSectionHeader(
  doc,
  'OWNERSHIP BREAKDOWN',
  'What each level actually owns',
  'Act rents one colour. Official rents the room. Presenting rents the name of the night.',
  52,
  C.gold
);

// Comparison table geometry
const tableX = M;
let tableY = y4 + 18;
const cols = [
  { w: 123, label: '', color: C.muted },
  { w: 129, label: 'ACT PARTNER', color: C.violet },
  { w: 124, label: 'OFFICIAL PARTNER', color: C.gold },
  { w: 135, label: 'PRESENTING PARTNER', color: C.green },
];
const colX = [];
let accX = tableX;
for (const col of cols) {
  colX.push(accX);
  accX += col.w;
}

// Compute dynamic row heights
const cellPadX = 9;
const cellPadY = 9;
const headerH = 34;

const measuredRows = COMPARISON.map((row) => {
  doc.font(FONT_SANS_BOLD).fontSize(7.5);
  let maxH = doc.heightOfString(row.label.toUpperCase(), { width: cols[0].w - cellPadX * 2 });
  doc.font(FONT_SANS).fontSize(8.5);
  row.values.forEach((val, j) => {
    const h = doc.heightOfString(val, { width: cols[j + 1].w - cellPadX * 2, lineGap: 1.8 });
    if (h > maxH) maxH = h;
  });
  return { row, h: Math.max(32, Math.ceil(maxH + cellPadY * 2)) };
});

const totalTableH = headerH + measuredRows.reduce((sum, r) => sum + r.h, 0);

// Table container background + border
doc.save().roundedRect(tableX, tableY, CW, totalTableH, 10).clip();

// Header fill
doc.save().rect(tableX, tableY, CW, headerH).fill(C.surface2).restore();
cols.forEach((col, i) => {
  if (!col.label) return;
  doc.font(FONT_SANS_BOLD).fontSize(7.5).fillColor(col.color);
  doc.text(col.label, colX[i] + cellPadX, tableY + 12, {
    width: col.w - cellPadX * 2,
    characterSpacing: 0.9,
  });
});

let ry = tableY + headerH;
measuredRows.forEach(({ row, h }, idx) => {
  const bg = idx % 2 === 1 ? C.surface : C.surfaceAlt;
  doc.save().rect(tableX, ry, CW, h).fill(bg).restore();
  doc.save().moveTo(tableX, ry).lineTo(tableX + CW, ry).lineWidth(0.6).strokeColor(C.line).stroke().restore();

  // Label col
  doc.font(FONT_SANS_BOLD).fontSize(7.2).fillColor(C.muted);
  doc.text(row.label.toUpperCase(), colX[0] + cellPadX, ry + cellPadY + 1, {
    width: cols[0].w - cellPadX * 2,
    characterSpacing: 0.7,
    lineGap: 1.5,
  });

  // Value cols
  row.values.forEach((val, j) => {
    const isPrice = idx === 0;
    doc.font(isPrice ? FONT_SERIF_BOLD : FONT_SANS).fontSize(isPrice ? 11.5 : 8.4).fillColor(
      isPrice ? cols[j + 1].color : C.ink
    );
    doc.text(val, colX[j + 1] + cellPadX, ry + cellPadY, {
      width: cols[j + 1].w - cellPadX * 2,
      lineGap: 1.8,
    });
  });

  ry += h;
});

// Subtle vertical column dividers inside table
for (let i = 1; i < colX.length; i++) {
  doc.save()
    .moveTo(colX[i], tableY)
    .lineTo(colX[i], tableY + totalTableH)
    .lineWidth(0.45)
    .strokeColor(C.line)
    .strokeOpacity(0.55)
    .stroke()
    .restore();
}
doc.restore();

// Outer rounded stroke on table
doc.save().roundedRect(tableX, tableY, CW, totalTableH, 10).lineWidth(0.8).strokeColor(C.line).stroke().restore();

// In-kind partners section below table
let ikY = tableY + totalTableH + 34;
doc.save().circle(M + 4, ikY + 5, 3).fill(C.gold).restore();
doc.font(FONT_SANS_BOLD).fontSize(8.5).fillColor(C.muted);
doc.text('IN-KIND PARTNERS', M + 14, ikY, { characterSpacing: 2.2 });

doc.font(FONT_SANS).fontSize(9).fillColor(C.dim);
doc.text('Non-cash partnerships welcomed across the following event production categories:', M, ikY + 18, { width: CW });

ikY += 40;
const chipGapX = 12;
const chipGapY = 12;
const chipW = (CW - chipGapX * 2) / 3;
const chipH = 38;
IN_KIND.forEach((item, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const cx = M + col * (chipW + chipGapX);
  const cy = ikY + row * (chipH + chipGapY);
  const dotCol = [C.violet, C.gold, C.green][i % 3];

  doc.save().roundedRect(cx, cy, chipW, chipH, 9).fillAndStroke(C.surface, C.line).restore();
  doc.save().circle(cx + 14, cy + chipH / 2, 2.5).fill(dotCol).restore();
  doc.font(FONT_SANS_BOLD).fontSize(8.8).fillColor(C.ink);
  doc.text(item, cx + 24, cy + 13, { width: chipW - 30 });
});

// ============================================================================
// PAGE 5 — GLOBAL ROUTE & CONTACT / CTA
// ============================================================================
doc.addPage({ size: 'A4', margin: 0 });
drawCosmicBg(doc, 5, C.violet, true);
drawTopBar(doc, 'ROUTE & CONTACT', C.gold);

let y5 = drawSectionHeader(
  doc,
  'THE ROUTE',
  'Cape Town to the world',
  'Cape Town is the first room. Sponsors who come in now hold first option as the trilogy travels.',
  52,
  C.violet
);

// Horizontal Route Timeline card
const routeCardY = y5 + 24;
const routeCardH = 126;
doc.save().roundedRect(M, routeCardY, CW, routeCardH, 14).fillAndStroke(C.surface, C.line).restore();

const rStartX = M + 46;
const rEndX = W - M - 46;
const rLineY = routeCardY + 46;
const stepX = (rEndX - rStartX) / (ROUTE.length - 1);

// Connecting line
doc.save().moveTo(rStartX, rLineY).lineTo(rEndX, rLineY).lineWidth(1.2).strokeColor(C.line).stroke().restore();
// Highlight first segment lightly
doc.save().moveTo(rStartX, rLineY).lineTo(rStartX + stepX * 0.55, rLineY).lineWidth(1.5).strokeColor(C.violet).strokeOpacity(0.6).stroke().restore();

ROUTE.forEach((city, i) => {
  const nx = rStartX + i * stepX;
  const isFirst = i === 0;
  if (isFirst) {
    drawGlow(doc, nx, rLineY, 26, C.violet, 0.45);
    doc.save().circle(nx, rLineY, 8.5).lineWidth(1.4).strokeColor(C.violet).strokeOpacity(0.55).stroke().restore();
    doc.save().circle(nx, rLineY, 5).fill(C.violet).restore();
  } else {
    doc.save().circle(nx, rLineY, 5).fillAndStroke(C.bg, C.muted).restore();
  }

  doc.font(FONT_SERIF_BOLD).fontSize(10.5).fillColor(isFirst ? C.ink : C.muted);
  doc.text(city, nx - 46, rLineY + 18, { width: 92, align: 'center' });

  if (isFirst) {
    doc.font(FONT_SANS_BOLD).fontSize(7).fillColor(C.violet);
    doc.text('FIRST SESSION', nx - 46, rLineY + 37, { width: 92, align: 'center', characterSpacing: 1.5 });
  } else {
    doc.font(FONT_SANS).fontSize(7).fillColor(C.dim);
    doc.text(`STOP ${i + 1}`, nx - 46, rLineY + 37, { width: 92, align: 'center', characterSpacing: 1.3 });
  }
});

// Divider
const ctaStartY = routeCardY + routeCardH + 38;
doc.save().moveTo(M, ctaStartY).lineTo(W - M, ctaStartY).lineWidth(0.7).strokeColor(C.line).stroke().restore();

let yCta = drawSectionHeader(
  doc,
  'CARRY THE AURA WITH US',
  'Partnerships & Event Updates',
  'Act, Official and Presenting partnerships are open now, ahead of the public announcement. Tap any channel below to connect directly.',
  ctaStartY + 26,
  C.gold
);

// Contact cards grid (2 columns, last spans full width cleanly)
let cY = yCta + 16;
const cGap = 11;
const cW = (CW - cGap) / 2;
const cH = 66;

CONTACTS.forEach((item, i) => {
  const isLastOdd = i === CONTACTS.length - 1 && CONTACTS.length % 2 === 1;
  const col = i % 2;
  const row = Math.floor(i / 2);
  const bx = isLastOdd ? M : M + col * (cW + cGap);
  const bw = isLastOdd ? CW : cW;
  const by = cY + row * (cH + cGap);

  doc.save().roundedRect(bx, by, bw, cH, 11).fillAndStroke(C.surface, C.line).restore();
  doc.save().roundedRect(bx, by, 5, cH, 2.5).fill(item.accent).restore();

  doc.font(FONT_SANS_BOLD).fontSize(6.8).fillColor(item.accent);
  doc.text(item.label, bx + 18, by + 11, { width: bw - 30, characterSpacing: 1.2 });

  doc.font(FONT_SERIF_BOLD).fontSize(12.5).fillColor(C.ink);
  doc.text(item.value, bx + 18, by + 24, { width: bw - 30 });

  doc.font(FONT_SANS).fontSize(8).fillColor(C.muted);
  doc.text(item.sub, bx + 18, by + 44, { width: bw - 30 });

  // Clickable hyperlink across entire card
  doc.link(bx, by, bw, cH, item.href);
});

// Venue recap card
const recapY = cY + Math.ceil(CONTACTS.length / 2) * (cH + cGap) + 12;
const recapH = 54;
doc.save().roundedRect(M, recapY, CW, recapH, 11).fillAndStroke(C.surface2, C.line).restore();
doc.font(FONT_SANS_BOLD).fontSize(7.2).fillColor(C.gold);
doc.text('EVENT SNAPSHOT', M + 18, recapY + 12, { characterSpacing: 1.6 });
doc.font(FONT_SANS).fontSize(8.4).fillColor(C.ink);
doc.text(
  'Youngblood Africa, Bree Street (3-storey gallery, Cape Town)  ·  Date & tickets: To Be Announced  ·  Streamed Live',
  M + 18,
  recapY + 29,
  { width: CW - 36 }
);

// Signature closing motto cleanly below Event Snapshot
const mottoY = Math.max(recapY + recapH + 28, 766);
doc.font(FONT_SERIF_BOLD).fontSize(8.8).fillColor(C.muted);
doc.text('FEEL THE AURA  †  THE AURA EFFECT  †  CARRY THE AURA', M, mottoY, {
  width: CW,
  align: 'center',
  characterSpacing: 2.6,
});

doc.end();

stream.on('finish', () => {
  const stats = fs.statSync(OUT_PATH);
  console.log(`Generated ${OUT_PATH} (${(stats.size / 1024).toFixed(1)} KB)`);
});
