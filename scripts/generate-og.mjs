// Renders the shared social artwork:
//
//   node scripts/generate-og.mjs
//
//   - og.png             1200x630  Open Graph / Twitter card + README banner
//   - twitter-banner.png 1500x500  X (Twitter) profile header
//   - avatar.png          400x400  X (Twitter) profile picture
//
// The artwork mirrors the live hero: same backdrop algorithm as
// website/src/components/HeroBackground.tsx, same tokens as
// website/src/theme.arv, same Arvia highlighting as the docs code blocks.
// Fonts are pulled from Google Fonts as static TTF instances (resvg does not
// instantiate variable axes) and cached under node_modules/.cache.

import { Resvg } from "@resvg/resvg-js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ARV_COLORS, tokenizeArv } from "../website/src/components/arv-tokens.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fontCache = join(root, "node_modules/.cache/arvia-og-fonts");

// website/src/theme.arv — light mode.
const COLOR = {
  accent: [79, 70, 229],
  text: "#0a0a0b",
  muted: "#52525b",
  subtle: "#a1a1aa",
  background: "#f4f4f5",
  surface: "#ffffff",
  border: "#e4e4e7",
};

const FONTS = {
  Syne: [600, 800],
  Figtree: [400, 500],
  "JetBrains Mono": [500],
};

const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rgba = (alpha) =>
  `rgba(${COLOR.accent[0]}, ${COLOR.accent[1]}, ${COLOR.accent[2]}, ${alpha})`;

/** Static TTF instances, resolved through the Google Fonts CSS API. */
async function loadFonts() {
  const families = Object.entries(FONTS)
    .map(([family, weights]) => `family=${family.replace(/ /g, "+")}:wght@${weights.join(";")}`)
    .join("&");
  const css = await fetch(`https://fonts.googleapis.com/css2?${families}`, {
    // A UA without woff2 support makes the API serve plain TTF.
    headers: { "user-agent": "Wget/1.0" },
  }).then((response) => {
    if (!response.ok) throw new Error(`Google Fonts responded ${response.status}`);
    return response.text();
  });

  const urls = [...css.matchAll(/url\((https:\/\/[^)]+\.ttf)\)/g)].map((match) => match[1]);
  if (urls.length === 0) throw new Error("No TTF sources in the Google Fonts response");

  await mkdir(fontCache, { recursive: true });
  await Promise.all(
    urls.map(async (url) => {
      const file = join(fontCache, url.split("/").pop());
      try {
        await readFile(file);
      } catch {
        const bytes = Buffer.from(await fetch(url).then((response) => response.arrayBuffer()));
        await writeFile(file, bytes);
      }
    }),
  );
  return fontCache;
}

// --- Backdrop -------------------------------------------------------------
// Ported from HeroBackground.tsx at t = 0; keep the constants in sync.

const ORBS = [
  { x: 0.22, y: 0.35, radius: 0.42, phase: 0 },
  { x: 0.78, y: 0.28, radius: 0.38, phase: 1.4 },
  { x: 0.55, y: 0.72, radius: 0.45, phase: 2.6 },
  { x: 0.35, y: 0.58, radius: 0.32, phase: 4.1 },
];

const THREADS = Array.from({ length: 14 }, (_, i) => ({
  x1: (i * 0.13 + 0.05) % 1,
  y1: 0.12 + (i % 5) * 0.08,
  x2: (i * 0.17 + 0.35) % 1,
  y2: 0.55 + (i % 4) * 0.1,
  phase: i * 0.9,
  speed: 0.15 + (i % 3) * 0.05,
}));

function backdrop(width, height) {
  const defs = [];
  const body = [];
  const spacing = 48;

  const grid = [];
  for (let x = -spacing; x < width + spacing; x += spacing) {
    const wave = Math.sin(x * 0.008) * 6;
    grid.push(`M${x} 0 L${(x + wave).toFixed(2)} ${height}`);
  }
  for (let y = -spacing; y < height + spacing; y += spacing) {
    const wave = Math.cos(y * 0.01) * 5;
    grid.push(`M0 ${y} L${width} ${(y + wave).toFixed(2)}`);
  }
  body.push(`<path d="${grid.join(" ")}" fill="none" stroke="${rgba(0.05)}" stroke-width="1"/>`);

  ORBS.forEach((orb, i) => {
    const cx = (orb.x + Math.sin(orb.phase) * 0.08 + 0.03) * width;
    const cy = (orb.y + Math.cos(orb.phase) * 0.1) * height;
    const r = orb.radius * Math.min(width, height);
    defs.push(
      `<radialGradient id="orb${i}" gradientUnits="userSpaceOnUse" cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}">` +
        `<stop offset="0" stop-color="${rgba(0.38)}"/>` +
        `<stop offset="0.45" stop-color="${rgba(0.12)}"/>` +
        `<stop offset="1" stop-color="rgba(0, 0, 0, 0)"/>` +
        `</radialGradient>`,
    );
    body.push(
      `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="url(#orb${i})"/>`,
    );
  });

  THREADS.forEach((thread, i) => {
    const pulse = (Math.sin(thread.phase) + 1) * 0.5;
    const x1 = (thread.x1 + Math.sin(thread.phase) * 0.04) * width;
    const y1 = (thread.y1 + Math.cos(thread.phase) * 0.05) * height;
    const x2 = (thread.x2 + Math.cos(thread.phase) * 0.05) * width;
    const y2 = (thread.y2 + Math.sin(thread.phase) * 0.06) * height;
    const alpha = 0.28 * (0.35 + pulse * 0.65);
    defs.push(
      `<linearGradient id="thread${i}" gradientUnits="userSpaceOnUse" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}">` +
        `<stop offset="0" stop-color="${rgba(0)}"/>` +
        `<stop offset="0.5" stop-color="${rgba(alpha)}"/>` +
        `<stop offset="1" stop-color="${rgba(0)}"/>` +
        `</linearGradient>`,
    );
    const c1x = (x1 + x2) / 2 + Math.sin(thread.phase) * 40;
    const c1y = (y1 + y2) / 2 - 30;
    const c2x = (x1 + x2) / 2 - 35;
    const c2y = (y1 + y2) / 2 + 20;
    body.push(
      `<path d="M${x1.toFixed(2)} ${y1.toFixed(2)} C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}" fill="none" stroke="url(#thread${i})" stroke-width="${(1 + pulse * 1.2).toFixed(2)}"/>`,
      `<circle cx="${x1.toFixed(2)}" cy="${y1.toFixed(2)}" r="${(2 + pulse).toFixed(2)}" fill="${rgba(alpha * 1.4)}"/>`,
      `<circle cx="${x2.toFixed(2)}" cy="${y2.toFixed(2)}" r="${(2 + pulse).toFixed(2)}" fill="${rgba(alpha * 1.4)}"/>`,
    );
  });

  defs.push(
    `<linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="#f4f4f5" stop-opacity="0"/>` +
      `<stop offset="0.55" stop-color="#f4f4f5" stop-opacity="0.2"/>` +
      `<stop offset="1" stop-color="#f4f4f5" stop-opacity="0.98"/>` +
      `</linearGradient>`,
  );
  body.push(`<rect width="${width}" height="${height}" fill="url(#vignette)"/>`);

  return { defs, body };
}

const BRAND_DEFS = [
  `<linearGradient id="markFill" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#6358ff"/>` +
    `<stop offset="0.55" stop-color="#8b5cf6"/>` +
    `<stop offset="1" stop-color="#b44df0"/>` +
    `</linearGradient>`,
  `<radialGradient id="markShine" cx="0.28" cy="0.16" r="0.95">` +
    `<stop offset="0" stop-color="#ffffff" stop-opacity="0.3"/>` +
    `<stop offset="0.45" stop-color="#ffffff" stop-opacity="0.07"/>` +
    `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>` +
    `</radialGradient>`,
  `<filter id="cardShadow" x="-20%" y="-20%" width="140%" height="140%">` +
    `<feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#4f46e5" flood-opacity="0.14"/>` +
    `</filter>`,
];

// --- Pieces ---------------------------------------------------------------

/** The bare glyph from website/public/logo.svg, in its 64x64 design space. */
const MARK_GLYPH =
  `<path d="M17.5 45.5 L32 16.5 L46.5 45.5" fill="none" stroke="#ffffff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<circle cx="32" cy="39.2" r="4.7" fill="#ffffff"/>`;

function logoMark({ x, y, size }) {
  return (
    `<g transform="translate(${x}, ${y}) scale(${size / 64})">` +
    `<rect x="2" y="2" width="60" height="60" rx="14.5" fill="url(#markFill)"/>` +
    `<rect x="2" y="2" width="60" height="60" rx="14.5" fill="url(#markShine)"/>` +
    MARK_GLYPH +
    `</g>`
  );
}

function codeCard({ x, y, width, height, code, label = "button.arv" }) {
  const pad = 22;
  const barHeight = 46;
  const fontSize = 16;
  const lineHeight = 27;
  const advance = fontSize * 0.6; // JetBrains Mono
  const colors = ARV_COLORS.light;

  const parts = [
    `<g filter="url(#cardShadow)"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="16" fill="${COLOR.surface}"/></g>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="16" fill="${COLOR.surface}" stroke="${COLOR.border}"/>`,
    `<path d="M${x} ${y + barHeight} h${width}" stroke="${COLOR.border}"/>`,
  ];

  ["#ff5f57", "#febc2e", "#28c840"].forEach((dot, i) => {
    parts.push(
      `<circle cx="${x + pad + 6 + i * 20}" cy="${y + barHeight / 2}" r="6" fill="${dot}"/>`,
    );
  });
  parts.push(
    `<text x="${x + pad + 78}" y="${y + barHeight / 2 + 5}" font-family="JetBrains Mono" font-size="14" font-weight="500" fill="${COLOR.muted}">${label}</text>`,
  );

  // One <text> per line so runs share a baseline without relying on text-anchor
  // chaining, which resvg lays out less predictably than explicit offsets.
  let lineIndex = 0;
  let column = 0;
  let line = "";
  const flush = () => {
    if (line) {
      parts.push(
        `<text x="${x + pad}" y="${y + barHeight + pad + 14 + lineIndex * lineHeight}" font-family="JetBrains Mono" font-size="${fontSize}" font-weight="500" xml:space="preserve">${line}</text>`,
      );
    }
    line = "";
    column = 0;
    lineIndex += 1;
  };

  for (const run of tokenizeArv(code)) {
    const segments = run.text.split("\n");
    segments.forEach((segment, i) => {
      if (i > 0) flush();
      if (!segment) return;
      line += `<tspan x="${(x + pad + column * advance).toFixed(2)}" fill="${colors[run.kind]}">${escape(segment)}</tspan>`;
      column += segment.length;
    });
  }
  flush();

  return parts.join("");
}

function svg(width, height, defs, layers) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs>${defs.join("")}</defs>` +
    layers.join("") +
    `</svg>`
  );
}

// --- Targets --------------------------------------------------------------

/** 1200x630 — Open Graph / Twitter card and the README banner. */
function buildCard() {
  const [width, height] = [1200, 630];
  const { defs, body } = backdrop(width, height);
  const left = 76;

  const code = `component Button {
  base {
    padding: space.2 space.4
    background: color.accent
    border-radius: radius.md
  }

  variant tone {
    danger {
      background: color.danger
    }
  }
}`;

  return svg(
    width,
    height,
    [...defs, ...BRAND_DEFS],
    [
      `<rect width="${width}" height="${height}" fill="${COLOR.background}"/>`,
      ...body,
      logoMark({ x: left, y: 62, size: 52 }),
      `<text x="${left}" y="238" font-family="Syne" font-size="112" font-weight="800" letter-spacing="-6" fill="${COLOR.text}">Arvia</text>`,
      `<text x="${left}" y="308" font-family="Syne" font-size="34" font-weight="600" letter-spacing="-1" fill="${COLOR.text}">The CSS you already love —</text>`,
      `<text x="${left}" y="352" font-family="Syne" font-size="34" font-weight="600" letter-spacing="-1" fill="${COLOR.text}">supercharged.</text>`,
      `<text x="${left}" y="414" font-family="Figtree" font-size="23" font-weight="400" fill="${COLOR.muted}">Variants, slots, tokens, and theming —</text>`,
      `<text x="${left}" y="448" font-family="Figtree" font-size="23" font-weight="400" fill="${COLOR.muted}">compiled to plain CSS and typed APIs.</text>`,
      `<rect x="${left}" y="516" width="150" height="42" rx="21" fill="${rgba(0.1)}"/>`,
      `<text x="${left + 20}" y="543" font-family="JetBrains Mono" font-size="18" font-weight="500" fill="#4f46e5">arvia.dev</text>`,
      `<text x="${left + 174}" y="543" font-family="Figtree" font-size="20" font-weight="500" fill="${COLOR.subtle}">Zero runtime · React · Preact · Vue</text>`,
      codeCard({ x: 664, y: 104, width: 462, height: 422, code }),
    ],
  );
}

/**
 * 1500x500 — X profile header. The avatar overlaps the lower-left corner and
 * narrow viewports crop the sides, so copy stays above y=360 and inside the
 * middle ~1200px.
 */
function buildBanner() {
  const [width, height] = [1500, 500];
  const { defs, body } = backdrop(width, height);
  const left = 150;

  const code = `component Button {
  base {
    padding: space.2 space.4
    background: color.accent
  }

  variant tone {
    danger { background: color.danger }
  }
}`;

  return svg(
    width,
    height,
    [...defs, ...BRAND_DEFS],
    [
      `<rect width="${width}" height="${height}" fill="${COLOR.background}"/>`,
      ...body,
      logoMark({ x: left, y: 104, size: 62 }),
      `<text x="${left + 84}" y="163" font-family="Syne" font-size="76" font-weight="800" letter-spacing="-4" fill="${COLOR.text}">Arvia</text>`,
      `<text x="${left}" y="242" font-family="Syne" font-size="32" font-weight="600" letter-spacing="-1" fill="${COLOR.text}">The CSS you already love — supercharged.</text>`,
      `<text x="${left}" y="288" font-family="Figtree" font-size="21" font-weight="400" fill="${COLOR.muted}">Variants, slots, tokens, and theming — compiled to plain CSS and typed APIs.</text>`,
      `<rect x="${left}" y="316" width="146" height="40" rx="20" fill="${rgba(0.1)}"/>`,
      `<text x="${left + 20}" y="342" font-family="JetBrains Mono" font-size="17" font-weight="500" fill="#4f46e5">arvia.dev</text>`,
      `<text x="${left + 168}" y="342" font-family="Figtree" font-size="19" font-weight="500" fill="${COLOR.subtle}">Zero runtime · React · Preact · Vue</text>`,
      codeCard({ x: 910, y: 62, width: 500, height: 376, code }),
    ],
  );
}

/** 400x400 — X profile picture: full-bleed brand gradient, cropped to a circle. */
function buildAvatar() {
  const size = 400;
  const scale = 5.2;
  // Centre the glyph's ink box (x 32, y 31 in the 64x64 design space).
  const offsetX = size / 2 - 32 * scale;
  const offsetY = size / 2 - 31 * scale;

  return svg(size, size, BRAND_DEFS, [
    `<rect width="${size}" height="${size}" fill="url(#markFill)"/>`,
    `<rect width="${size}" height="${size}" fill="url(#markShine)"/>`,
    `<g transform="translate(${offsetX.toFixed(2)}, ${offsetY.toFixed(2)}) scale(${scale})">${MARK_GLYPH}</g>`,
  ]);
}

const TARGETS = [
  { build: buildCard, files: ["website/public/og.png", "assets/og.png"] },
  { build: buildBanner, files: ["assets/twitter-banner.png"] },
  { build: buildAvatar, files: ["assets/avatar.png"] },
];

const fontDir = await loadFonts();
for (const target of TARGETS) {
  const png = new Resvg(target.build(), {
    font: { fontDirs: [fontDir], loadSystemFonts: false, defaultFontFamily: "Figtree" },
  })
    .render()
    .asPng();

  for (const file of target.files) {
    await writeFile(join(root, file), png);
    console.log(`wrote ${file} (${(png.length / 1024).toFixed(0)} kB)`);
  }
}
