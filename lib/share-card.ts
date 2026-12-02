/**
 * Renders the shareable "Double Feature" match card to a PNG (1080×1350,
 * Instagram portrait). Uses only editorial posters so the canvas is never
 * tainted by cross-origin images and always renders.
 */
import type { Film, Profile } from "./types";

const W = 1080;
const H = 1350;

interface CardInput {
  me: Profile;
  them: Profile;
  score: number;
  title: string;
  youLabel: string;
  footer: string;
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

function drawPoster(ctx: CanvasRenderingContext2D, f: Film, x: number, y: number, w: number, h: number) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = f.palette.bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = f.palette.accent;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.33, w * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.palette.fg;
  ctx.font = `400 ${Math.round(w * 0.14)}px "Instrument Serif", Georgia, serif`;
  const lines = wrap(ctx, f.title, w - 28, 3);
  lines.forEach((l, i) => ctx.fillText(l, x + 14, y + h - 22 - (lines.length - 1 - i) * w * 0.14));
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export async function renderShareCard(input: CardInput): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([
      document.fonts.load('400 120px "Instrument Serif"'),
      document.fonts.load('italic 400 120px "Instrument Serif"'),
      document.fonts.load('600 40px "Inter Variable"'),
    ]).catch(() => undefined);
  }
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Background
  ctx.fillStyle = "#111519";
  ctx.fillRect(0, 0, W, H);
  const glowA = ctx.createRadialGradient(140, 180, 0, 140, 180, 700);
  glowA.addColorStop(0, `${input.me.accent}55`);
  glowA.addColorStop(1, "transparent");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);
  const glowB = ctx.createRadialGradient(W - 140, H - 200, 0, W - 140, H - 200, 700);
  glowB.addColorStop(0, `${input.them.accent}55`);
  glowB.addColorStop(1, "transparent");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, W, H);

  // Film perforations
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let x = 30; x < W; x += 60) {
    roundRect(ctx, x, 28, 30, 18, 4);
    ctx.fill();
    roundRect(ctx, x, H - 46, 30, 18, 4);
    ctx.fill();
  }

  // Wordmark
  const dots: [string, number][] = [["#FF8000", 80], ["#40BCF4", 104]];
  dots.forEach(([c, x]) => {
    ctx.fillStyle = c;
    roundRect(ctx, x, 96, 22, 30, 5);
    ctx.fill();
  });
  ctx.fillStyle = "#00E054";
  roundRect(ctx, 97, 104, 12, 12, 6);
  ctx.fill();
  ctx.fillStyle = "#F4F1EA";
  ctx.font = '400 46px "Instrument Serif", Georgia, serif';
  ctx.fillText("Meetboxd", 142, 126);

  // Title
  ctx.font = 'italic 400 112px "Instrument Serif", Georgia, serif';
  ctx.fillStyle = "#F4F1EA";
  const titleLines = wrap(ctx, input.title, W - 160, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, 80, 270 + i * 110));
  const afterTitle = 270 + (titleLines.length - 1) * 110 + 70;

  // Rows of posters
  const pw = 200;
  const ph = 300;
  const gap = 24;
  const rowX = 80;
  const drawRow = (p: Profile, label: string, y: number) => {
    ctx.fillStyle = "#9AB0C4";
    ctx.font = '600 26px "Inter Variable", Inter, sans-serif';
    ctx.fillText(label.toUpperCase(), rowX, y - 18);
    p.favorites.slice(0, 4).forEach((f, i) => drawPoster(ctx, f, rowX + i * (pw + gap), y, pw, ph));
  };
  drawRow(input.me, `${input.youLabel} · ${input.me.displayName}`, afterTitle + 40);
  drawRow(input.them, input.them.displayName, afterTitle + 40 + ph + 90);

  // Score
  const scoreY = H - 110;
  ctx.font = '700 92px "Inter Variable", Inter, sans-serif';
  ctx.fillStyle = input.score >= 75 ? "#00E054" : input.score >= 50 ? "#40BCF4" : "#FF8000";
  const scoreText = `${input.score}%`;
  ctx.fillText(scoreText, 80, scoreY);
  const sw = ctx.measureText(scoreText).width;
  ctx.font = '500 28px "Inter Variable", Inter, sans-serif';
  ctx.fillStyle = "#9AB0C4";
  ctx.fillText(input.footer, 80 + sw + 28, scoreY - 12);

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
