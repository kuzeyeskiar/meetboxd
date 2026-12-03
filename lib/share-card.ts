/**
 * Renders the shareable "Double Feature" match card to a 1080×1350 canvas
 * (Instagram portrait) in the Swiss grid: flat carbon, 1px rules, one cobalt
 * block, condensed display + mono metadata, the real portraits and posters.
 * Every image host we use (IMDb/Amazon, TMDB, Unsplash) sends
 * `Access-Control-Allow-Origin: *`, so with `crossOrigin = "anonymous"` the
 * canvas stays exportable. A failed image is drawn as a title slate.
 */
import { sizedImage } from "./images";
import type { Film, Profile } from "./types";

const W = 1080;
const H = 1350;
const INK = "#090909";
const CELL = "#141414";
const LINE = "#262626";
const PAPER = "#F5F5F3";
const MIST = "#8A8A8E";
const COBALT = "#0038FF";
const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif';
const MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';

interface CardInput {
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
}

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
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, focusY = 0.3) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * focusY, dw, dh);
  ctx.restore();
}

function slate(ctx: CanvasRenderingContext2D, f: Film, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = CELL;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAPER;
  ctx.font = `800 ${Math.round(w * 0.17)}px ${DISPLAY}`;
  ctx.fillText(f.title.toUpperCase().slice(0, 14), x + 8, y + h - 12);
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = LINE;
  ctx.fillRect(x, y, w, h);
}

const first = (name: string) => name.split(" ")[0]!.toUpperCase();

export async function renderShareCard(input: CardInput): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([document.fonts.load(`800 120px ${DISPLAY}`), document.fonts.load(`500 28px ${MONO}`)]).catch(() => undefined);
  }

  const M = 48; // outer margin
  const colW = (W - M * 2) / 2;
  const portraitH = 520;
  const posterW = (colW - 40 - 3 * 12) / 4;
  const posterH = posterW * 1.5;

  const photo = (p: Profile) => (p.photo ? sizedImage(p.photo, 900, { ratio: portraitH / colW }) : p.favorites[0]?.posterUrl && sizedImage(p.favorites[0].posterUrl, 900));
  const [mePhoto, themPhoto, ...posters] = await Promise.all([
    loadImage(photo(input.me)),
    loadImage(photo(input.them)),
    ...[...input.me.favorites.slice(0, 4), ...input.them.favorites.slice(0, 4)].map((f) => loadImage(f.posterUrl && sizedImage(f.posterUrl, Math.round(posterW * 2)))),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // Masthead
  ctx.fillStyle = PAPER;
  ctx.font = `800 56px ${DISPLAY}`;
  ctx.fillText("MEETBOXD", M, 92);
  ctx.textAlign = "right";
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(`${first(input.me.displayName)} × ${first(input.them.displayName)}`, W - M, 86);
  ctx.textAlign = "left";
  rule(ctx, 0, 124, W, 2);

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
    const label = i === 0 ? `01 / ${input.youLabel.toUpperCase()} · ${first(input.me.displayName)}` : `02 / ${first(input.them.displayName)}`;
    ctx.fillText(label, x, top + portraitH + 40);
  });
  rule(ctx, W / 2 - 1, 126, 2, portraitH + 32 + 64);

  // Title + cobalt score band
  const bandY = top + portraitH + 72;
  rule(ctx, 0, bandY - 2, W, 2);
  ctx.fillStyle = PAPER;
  ctx.font = `800 104px ${DISPLAY}`;
  let size = 104;
  while (ctx.measureText(input.title.toUpperCase()).width > W - M * 2 && size > 40) {
    size -= 4;
    ctx.font = `800 ${size}px ${DISPLAY}`;
  }
  ctx.fillText(input.title.toUpperCase(), M, bandY + 104);
  ctx.fillStyle = COBALT;
  ctx.fillRect(0, bandY + 136, W, 120);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 96px ${DISPLAY}`;
  ctx.fillText(`${input.percent} ${input.footer.toUpperCase()}`, M, bandY + 136 + 92);

  // Four Favorites, side by side
  const rowY = bandY + 136 + 120 + 40;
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
  rule(ctx, 0, H - 72, W, 2);
  ctx.fillStyle = MIST;
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText((input.fourLabel ?? "FOUR FAVORITES").toUpperCase(), M, H - 30);
  ctx.textAlign = "right";
  ctx.fillText("MEETBOXD", W - M, H - 30);

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
