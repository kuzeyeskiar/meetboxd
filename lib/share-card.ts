/**
 * Renders the shareable "Double Feature" match card to a 1080×1350 canvas
 * (Instagram portrait) with the real portraits and posters. Every image host
 * we use (IMDb/Amazon, TMDB, Unsplash) sends `Access-Control-Allow-Origin: *`,
 * so with `crossOrigin = "anonymous"` the canvas stays exportable. Any image
 * that fails is drawn as a quiet title slate instead, so the card always renders.
 */
import { sizedImage } from "./images";
import type { Film, Profile } from "./types";

const W = 1080;
const H = 1350;
const INK = "#0B0E11";
const CARD = "#1A2026";
const PAPER = "#F5F1E8";
const MIST = "#8E9BA8";
const AMBER = "#E8923A";

interface CardInput {
  me: Profile;
  them: Profile;
  score: number;
  title: string;
  youLabel: string;
  footer: string;
  /** Localised "91%" / "%91" */
  percent: string;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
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

/** object-fit: cover into (x, y, w, h), clipped to a rounded rect. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number, focusY = 0.3) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * focusY, dw, dh);
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}

function drawSlate(ctx: CanvasRenderingContext2D, f: Film, x: number, y: number, w: number, h: number) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = CARD;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.font = `400 ${Math.round(w * 0.15)}px "Instrument Serif", Georgia, serif`;
  const lines = wrap(ctx, f.title, w - 20, 3);
  lines.forEach((l, i) => ctx.fillText(l, x + 10, y + h - 14 - (lines.length - 1 - i) * w * 0.15));
  ctx.restore();
}

function hairline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r);
  ctx.stroke();
}

export async function renderShareCard(input: CardInput): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([
      document.fonts.load('400 120px "Instrument Serif"'),
      document.fonts.load('italic 400 120px "Instrument Serif"'),
      document.fonts.load('500 40px "Geist Variable"'),
    ]).catch(() => undefined);
  }

  const portraitW = 360;
  const portraitH = 470;
  const posterW = 108;
  const posterH = 162;
  const [mePhoto, themPhoto, ...posters] = await Promise.all([
    loadImage(input.me.photo ? sizedImage(input.me.photo, portraitW * 2, { ratio: 1.3 }) : input.me.favorites[0]?.posterUrl && sizedImage(input.me.favorites[0].posterUrl, portraitW * 2)),
    loadImage(input.them.photo ? sizedImage(input.them.photo, portraitW * 2, { ratio: 1.3 }) : input.them.favorites[0]?.posterUrl && sizedImage(input.them.favorites[0].posterUrl, portraitW * 2)),
    ...[...input.me.favorites.slice(0, 4), ...input.them.favorites.slice(0, 4)].map((f) => loadImage(f.posterUrl && sizedImage(f.posterUrl, posterW * 2))),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Darkroom background with one warm light from above
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, -120, 0, W / 2, -120, 900);
  glow.addColorStop(0, "rgba(232,146,58,0.16)");
  glow.addColorStop(1, "rgba(232,146,58,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Wordmark
  ctx.fillStyle = AMBER;
  roundRect(ctx, 72, 66, 22, 32, 4);
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2.5;
  roundRect(ctx, 101, 68, 20, 29, 3);
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = '400 42px "Instrument Serif", Georgia, serif';
  ctx.fillText("Meetboxd", 136, 96);

  // Portraits, slightly turned toward each other
  const drawPortrait = (img: HTMLImageElement | null, cx: number, angle: number) => {
    ctx.save();
    ctx.translate(cx, 150 + portraitH / 2);
    ctx.rotate(angle);
    const x = -portraitW / 2;
    const y = -portraitH / 2;
    ctx.shadowColor = "rgba(2,4,7,0.7)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 24;
    roundRect(ctx, x, y, portraitW, portraitH, 30);
    ctx.fillStyle = CARD;
    ctx.fill();
    ctx.shadowColor = "transparent";
    if (img) drawCover(ctx, img, x, y, portraitW, portraitH, 30);
    hairline(ctx, x, y, portraitW, portraitH, 30);
    ctx.restore();
  };
  drawPortrait(mePhoto, W / 2 - 170, -0.07);
  drawPortrait(themPhoto, W / 2 + 170, 0.07);

  // Title + score
  ctx.textAlign = "center";
  ctx.fillStyle = PAPER;
  ctx.font = 'italic 400 96px "Instrument Serif", Georgia, serif';
  ctx.fillText(input.title, W / 2, 770);
  ctx.font = '400 84px "Instrument Serif", Georgia, serif';
  ctx.fillStyle = AMBER;
  const scoreW = ctx.measureText(input.percent).width;
  ctx.font = '500 30px "Geist Variable", system-ui, sans-serif';
  const footW = ctx.measureText(input.footer).width;
  const total = scoreW + 18 + footW;
  ctx.textAlign = "left";
  ctx.font = '400 84px "Instrument Serif", Georgia, serif';
  ctx.fillText(input.percent, W / 2 - total / 2, 880);
  ctx.font = '500 30px "Geist Variable", system-ui, sans-serif';
  ctx.fillStyle = MIST;
  ctx.fillText(input.footer, W / 2 - total / 2 + scoreW + 18, 872);

  // Four Favorites, side by side
  const gap = 12;
  const groupW = posterW * 4 + gap * 3;
  const groupGap = 56;
  const startX = (W - (groupW * 2 + groupGap)) / 2;
  const rowY = 1010;
  const groups: [Profile, string, number][] = [
    [input.me, `${input.youLabel} · ${input.me.displayName.split(" ")[0]}`, startX],
    [input.them, input.them.displayName.split(" ")[0]!, startX + groupW + groupGap],
  ];
  groups.forEach(([p, label, gx], gi) => {
    ctx.fillStyle = MIST;
    ctx.font = '500 24px "Geist Variable", system-ui, sans-serif';
    ctx.fillText(label, gx, rowY - 22);
    p.favorites.slice(0, 4).forEach((f, i) => {
      const x = gx + i * (posterW + gap);
      const img = posters[gi * 4 + i];
      if (img) drawCover(ctx, img, x, rowY, posterW, posterH, 10, 0.5);
      else drawSlate(ctx, f, x, rowY, posterW, posterH);
      hairline(ctx, x, rowY, posterW, posterH, 10);
    });
  });

  // Footer rule
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(72, H - 110, W - 144, 2);
  ctx.fillStyle = MIST;
  ctx.font = '500 24px "Geist Variable", system-ui, sans-serif';
  ctx.fillText("meetboxd", 72, H - 62);
  ctx.textAlign = "right";
  ctx.fillText(`${input.me.displayName.split(" ")[0]} × ${input.them.displayName.split(" ")[0]}`, W - 72, H - 62);

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
