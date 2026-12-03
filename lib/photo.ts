/**
 * Turn an uploaded photo into a compact portrait: center-cropped to 4:5,
 * at most 1080px tall, re-encoded as JPEG. Keeps localStorage small
 * (~150–250 KB) and strips EXIF (location data) in the process.
 */
export async function preparePortrait(file: File, maxHeight = 1080): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("not-an-image");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const ratio = 4 / 5;
  let sw = bitmap.width;
  let sh = bitmap.height;
  let sx = 0;
  let sy = 0;
  if (sw / sh > ratio) {
    sw = Math.round(sh * ratio);
    sx = Math.round((bitmap.width - sw) / 2);
  } else {
    sh = Math.round(sw / ratio);
    sy = Math.round((bitmap.height - sh) * 0.3); // keep faces: bias the crop toward the top
  }
  const h = Math.min(maxHeight, sh);
  const w = Math.round(h * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
