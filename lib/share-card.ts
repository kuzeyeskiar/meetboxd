/**
 * Shareable PNG cards, drawn on a 1080×1350 (4:5, Instagram portrait) canvas
 * in the Swiss grid: flat carbon `#090909`, 1px-style `#262626` rules, one
 * cobalt `#0038FF` block, condensed display + mono metadata, square corners,
 * and the real portraits and posters.
 *
 * - `renderShareCard`: the Match Card (both portraits, match %, shared films, both Fours).
 * - `renderDossierCard`: the Personal Taste Dossier (portrait, Four Favorites, auteurs, hot take).
 *
 * Every image host we use (IMDb/Amazon, TMDB, Unsplash) sends
 * `Access-Control-Allow-Origin: *`, so with `crossOrigin = "anonymous"` the
 * canvas stays exportable; uploaded portraits are data URLs. A failed image is
 * drawn as a title slate, never invented art.
 */
import { directorByName } from "@/data/taxonomy";
import { sizedImage } from "./images";
import { personLang, upper } from "./locale-text";
import type { Film, Locale, Profile } from "./types";

export const CARD_W = 1080;
export const CARD_H = 1350;
const INK = "#090909";
const CELL = "#141414";
const LINE = "#262626";
const PAPER = "#F5F5F3";
const MIST = "#8A8A8E";
const COBALT = "#0038FF";
const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
const SANS = '"Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif';

// ---------------------------------------------------------------------------
// Drawing helpers

function loadImage(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** object-fit: cover into (x, y, w, h). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, focusY = 0.3, gray = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (gray) ctx.filter = "grayscale(1)";
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * focusY, dw, dh);
  ctx.restore();
}

function slate(ctx: CanvasRenderingContext2D, f: Film, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = CELL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = PAPER;
  ctx.font = `800 ${Math.round(w * 0.15)}px ${DISPLAY}`;
  wrap(ctx, upper(f.title, "en"), x + 10, y + h - 14 - Math.round(w * 0.15) * 2, w - 20, Math.round(w * 0.15), 3);
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = LINE;
  ctx.fillRect(x, y, w, h);
}

/** Word-wrap `text` into at most `maxLines` lines; the last line gets an ellipsis if it overflows. Returns the y after the block. */
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, maxLines: number): number {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, maxLines);
  if (lines.length > maxLines) {
    let last = shown[maxLines - 1]!;
    while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
    shown[maxLines - 1] = `${last.trimEnd()}…`;
  }
  shown.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + shown.length * lineHeight;
}

/** Shrink a display font until `text` fits `width`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, width: number, start: number, min: number, family = DISPLAY, weight = 800): number {
  let size = start;
  ctx.font = `${weight} ${size}px ${family}`;
  while (ctx.measureText(text).width > width && size > min) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

async function fontsReady() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all([document.fonts.load(`800 120px ${DISPLAY}`), document.fonts.load(`500 28px ${MONO}`), document.fonts.load(`500 34px ${SANS}`)]).catch(() => undefined);
}

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = CARD_W;
  c.height = CARD_H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = "alphabetic";
  return [c, ctx];
}

const portraitSrc = (p: Pick<Profile, "photo" | "favorites">, w: number, ratio: number) =>
  p.photo ? sizedImage(p.photo, w, { ratio }) : p.favorites[0]?.posterUrl && sizedImage(p.favorites[0].posterUrl, w);

const first = (name: string) => name.split(" ")[0]!;

// ---------------------------------------------------------------------------
// Match card

export interface MatchCardInput {
  me: Profile;
  them: Profile;
  score: number;
  title: string;
  youLabel: string;
  /** "MATCH" */
  footer: string;
  /** Localised "91%" / "%91" */
  percent: string;
  fourLabel?: string;
  /** Films you share (Fours, top films, watchlists), and their label. */
  shared?: Film[];
  sharedLabel?: string;
  locale?: Locale;
}

export async function renderShareCard(input: MatchCardInput): Promise<HTMLCanvasElement> {
  await fontsReady();
  const locale = input.locale ?? "en";
  const M = 48;
  const colW = (CARD_W - M * 2) / 2;
  const portraitH = 470;
  const posterW = (colW - 40 - 3 * 12) / 4;
  const posterH = posterW * 1.5;

  const [mePhoto, themPhoto, ...posters] = await Promise.all([
    loadImage(portraitSrc(input.me, 900, portraitH / colW)),
    loadImage(portraitSrc(input.them, 900, portraitH / colW)),
    ...[...input.me.favorites.slice(0, 4), ...input.them.favorites.slice(0, 4)].map((f) => loadImage(f.posterUrl && sizedImage(f.posterUrl, Math.round(posterW * 2)))),
  ]);

  const [c, ctx] = canvas();

  // Masthead
  ctx.fillStyle = PAPER;
  ctx.font = `800 56px ${DISPLAY}`;
  ctx.fillText("MEETBOXD", M, 92);
  ctx.textAlign = "right";
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(`${upper(first(input.me.displayName), personLang(input.me.displayName))} × ${upper(first(input.them.displayName), personLang(input.them.displayName))}`, CARD_W - M, 86);
  ctx.textAlign = "left";
  rule(ctx, 0, 124, CARD_W, 2);

  // Portraits, two cells
  const top = 124 + 2 + 32;
  [mePhoto, themPhoto].forEach((img, i) => {
    const x = M + i * colW + (i === 1 ? 20 : 0);
    const w = colW - 20;
    ctx.fillStyle = CELL;
    ctx.fillRect(x, top, w, portraitH);
    if (img) drawCover(ctx, img, x, top, w, portraitH);
    ctx.fillStyle = PAPER;
    ctx.font = `500 22px ${MONO}`;
    const p = i === 0 ? input.me : input.them;
    const name = upper(first(p.displayName), personLang(p.displayName));
    ctx.fillText(i === 0 ? `01 / ${upper(input.youLabel, locale)} · ${name}` : `02 / ${name}`, x, top + portraitH + 38);
  });
  rule(ctx, CARD_W / 2 - 1, 126, 2, portraitH + 32 + 60);

  // Title + cobalt score band
  const bandY = top + portraitH + 64;
  rule(ctx, 0, bandY - 2, CARD_W, 2);
  ctx.fillStyle = PAPER;
  const title = upper(input.title, locale);
  fitFont(ctx, title, CARD_W - M * 2, 96, 40);
  ctx.fillText(title, M, bandY + 92);
  ctx.fillStyle = COBALT;
  ctx.fillRect(0, bandY + 118, CARD_W, 112);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 92px ${DISPLAY}`;
  ctx.fillText(`${input.percent} ${upper(input.footer, locale)}`, M, bandY + 118 + 88);

  // Shared films, as one mono line inside the band
  if (input.shared?.length) {
    ctx.textAlign = "right";
    ctx.font = `500 20px ${MONO}`;
    const label = `${upper(input.sharedLabel ?? "Shared", locale)} // ${input.shared
      .slice(0, 2)
      .map((f) => upper(f.title, "en"))
      .join(" · ")}`;
    fitFont(ctx, label, CARD_W / 2 - M, 20, 13, MONO, 500);
    ctx.fillText(label, CARD_W - M, bandY + 118 + 66);
    ctx.textAlign = "left";
  }

  // Four Favorites, side by side
  const rowY = bandY + 118 + 112 + 36;
  [input.me, input.them].forEach((p, gi) => {
    const gx = M + gi * colW + (gi === 1 ? 20 : 0);
    p.favorites.slice(0, 4).forEach((f, i) => {
      const x = gx + i * (posterW + 12);
      const img = posters[gi * 4 + i];
      if (img) drawCover(ctx, img, x, rowY, posterW, posterH, 0.5);
      else slate(ctx, f, x, rowY, posterW, posterH);
    });
  });

  // Footer
  rule(ctx, 0, CARD_H - 72, CARD_W, 2);
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(upper(input.fourLabel ?? "Four Favorites", locale), M, CARD_H - 30);
  ctx.textAlign = "right";
  ctx.fillText("MEETBOXD", CARD_W - M, CARD_H - 30);
  ctx.textAlign = "left";

  return c;
}

// ---------------------------------------------------------------------------
// Personal Taste Dossier card

export interface DossierCardInput {
  profile: Profile;
  locale: Locale;
  labels: {
    dossier: string;
    fourFavorites: string;
    auteurs: string;
    hotTake: string;
    tagline: string;
    /** "Istanbul · Film Buddy / Date" */
    meta: string;
  };
  hotTake?: string;
}

export async function renderDossierCard({ profile, locale, labels, hotTake }: DossierCardInput): Promise<HTMLCanvasElement> {
  await fontsReady();
  const M = 48;
  const inner = CARD_W - M * 2;
  const portraitW = 400;
  const portraitH = 500;
  const posterW = (inner - 3 * 16) / 4;
  const posterH = posterW * 1.5;
  const directors = profile.directors.slice(0, 3);

  const [photo, ...rest] = await Promise.all([
    loadImage(portraitSrc(profile, 800, portraitH / portraitW)),
    ...profile.favorites.slice(0, 4).map((f) => loadImage(f.posterUrl && sizedImage(f.posterUrl, Math.round(posterW * 2)))),
    ...directors.map((d) => loadImage(directorByName(d)?.photo && sizedImage(directorByName(d)!.photo!, 240, { ratio: 1 }))),
  ]);
  const posters = rest.slice(0, 4);
  const faces = rest.slice(4);

  const [c, ctx] = canvas();

  // Masthead: MEETBOXD // DOSSIER ............ @username
  ctx.fillStyle = PAPER;
  ctx.font = `800 56px ${DISPLAY}`;
  ctx.fillText("MEETBOXD", M, 92);
  const mw = ctx.measureText("MEETBOXD").width;
  ctx.fillStyle = MIST;
  ctx.font = `500 24px ${MONO}`;
  ctx.fillText(`// ${upper(labels.dossier, locale)}`, M + mw + 18, 88);
  ctx.textAlign = "right";
  ctx.fillText(`@${upper(profile.username, "en")}`, CARD_W - M, 88);
  ctx.textAlign = "left";
  rule(ctx, 0, 124, CARD_W, 2);

  // Portrait | name, meta, hot take
  const top = 158;
  ctx.fillStyle = CELL;
  ctx.fillRect(M, top, portraitW, portraitH);
  if (photo) drawCover(ctx, photo, M, top, portraitW, portraitH);
  rule(ctx, M + portraitW + 32, 126, 2, portraitH + 64);

  const tx = M + portraitW + 66;
  const tw = CARD_W - M - tx;
  const nameLang = personLang(profile.displayName);
  ctx.fillStyle = PAPER;
  ctx.font = `800 92px ${DISPLAY}`;
  let y = wrap(ctx, `${upper(profile.displayName, nameLang)}, ${profile.age}`, tx, top + 76, tw, 84, 2);
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  y = wrap(ctx, upper(labels.meta, locale), tx, y + 6, tw, 30, 2);
  if (hotTake) {
    rule(ctx, tx, y + 14, tw, 2);
    ctx.fillStyle = MIST;
    ctx.font = `500 20px ${MONO}`;
    ctx.fillText(upper(labels.hotTake, locale), tx, y + 58);
    ctx.fillStyle = PAPER;
    ctx.font = `500 34px ${SANS}`;
    wrap(ctx, `“${hotTake}”`, tx, y + 108, tw, 44, Math.max(2, Math.floor((top + portraitH - (y + 108)) / 44) + 1));
  }

  // Four Favorites
  const fy = top + portraitH + 32;
  rule(ctx, 0, fy, CARD_W, 2);
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(upper(labels.fourFavorites, locale), M, fy + 44);
  const py = fy + 66;
  profile.favorites.slice(0, 4).forEach((f, i) => {
    const x = M + i * (posterW + 16);
    const img = posters[i];
    if (img) drawCover(ctx, img, x, py, posterW, posterH, 0.5);
    else slate(ctx, f, x, py, posterW, posterH);
    ctx.fillStyle = MIST;
    ctx.font = `500 17px ${MONO}`;
    const cap = f.director ? `${upper(f.director, personLang(f.director))} · ${f.year}` : String(f.year);
    fitFont(ctx, cap, posterW, 17, 11, MONO, 500);
    ctx.fillText(cap, x, py + posterH + 28);
  });

  // Auteurs
  const ay = py + posterH + 52;
  rule(ctx, 0, ay, CARD_W, 2);
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(upper(labels.auteurs, locale), M, ay + 36);
  const cellW = (inner - 2 * 24) / 3;
  const face = 72;
  directors.forEach((d, i) => {
    const x = M + i * (cellW + 24);
    const fyy = ay + 50;
    const img = faces[i];
    ctx.fillStyle = CELL;
    ctx.fillRect(x, fyy, face, face);
    if (img) drawCover(ctx, img, x, fyy, face, face, 0.2, true);
    ctx.fillStyle = PAPER;
    ctx.font = `500 20px ${MONO}`;
    wrap(ctx, upper(d, personLang(d)), x + face + 16, fyy + 26, cellW - face - 16, 24, 2);
  });

  // Footer: a cobalt block
  ctx.fillStyle = COBALT;
  ctx.fillRect(0, CARD_H - 64, CARD_W, 64);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `500 21px ${MONO}`;
  ctx.fillText(upper(labels.tagline, locale), M, CARD_H - 25);
  ctx.textAlign = "right";
  ctx.font = `800 34px ${DISPLAY}`;
  ctx.fillText("MEETBOXD", CARD_W - M, CARD_H - 21);
  ctx.textAlign = "left";

  return c;
}

// ---------------------------------------------------------------------------

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

/** Share (where the platform can) or download a rendered card. */
export async function saveCanvas(canvas: HTMLCanvasElement, filename: string, text?: string): Promise<void> {
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ files: [file], text });
      return;
    } catch {
      /* cancelled: fall through to download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
