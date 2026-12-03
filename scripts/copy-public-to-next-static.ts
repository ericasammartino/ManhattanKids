/**
 * After `next build`, copy raster files from public/ into
 * `.next/static/media/lcl-public/` so they ship with build artifacts.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const DEST_ROOT = path.join(ROOT, ".next/static/media/lcl-public");
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);

function walk(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (IMAGE_EXT.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full);
    }
  }
  return acc;
}

if (!fs.existsSync(path.join(ROOT, ".next/static"))) {
  console.error("Missing .next/static — run next build first");
  process.exit(1);
}

fs.rmSync(DEST_ROOT, { recursive: true, force: true });
fs.mkdirSync(DEST_ROOT, { recursive: true });

const files = walk(PUBLIC_DIR);
let copied = 0;
for (const file of files) {
  const rel = path.relative(PUBLIC_DIR, file);
  const dest = path.join(DEST_ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(file, dest);
  copied += 1;
}

console.log(`Copied ${copied} public images → ${path.relative(ROOT, DEST_ROOT)}`);
