/**
 * Generates BonzaiWork's app icons into resources/icons/ (docs/bonzaiwork/README.md, "Branding").
 * One design for every platform, from one vector:
 *   - the white bonsai glyph from public/favicon.svg (the single source of the art);
 *   - the light theme's --primary from src/styles.css;
 *   - Apple's macOS icon grid, as upstream's icon: a 824 px body at (100,100) on a 1024 canvas,
 *     continuous corners and a faint drop shadow.
 * Every size is rendered from that vector in headless Chromium (playwright-core), never scaled down
 * from a bitmap. The script writes the icns and ico containers itself.
 *
 *   node ./scripts/make-icons.mjs          regenerate (needs Chromium; commit the output)
 *   node ./scripts/make-icons.mjs --check  check the committed files, no browser needed (CI)
 *
 * Packaging never runs this: apps/desktop/electron-builder.bonzaiwork.mjs uses the committed files,
 * so a Mac build needs no Chromium. Rerunning with the same Chromium build gives identical bytes.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(appRoot, "resources/icons");
const faviconPath = join(appRoot, "public/favicon.svg");
const stylesPath = join(appRoot, "src/styles.css");

const CANVAS = 1024;
// Apple's macOS grid; upstream's OpenWork icon has the same body (824 px at 100).
const BODY = { at: 100, size: 824 };
// Small sizes, optically adjusted: the body snaps to whole pixels (inset in pixels of that size)
// and the glyph gets a white outline (in favicon units), because the 1-unit trunk is under a pixel
// there. At 16 px the body fills more of the square so the bonsai keeps a few pixels more.
const SMALL = new Map([[16, { inset: 1, outline: 1.1 }], [24, { inset: 2, outline: 0.7 }], [32, { inset: 3, outline: 0.5 }]]);
// Continuous corners: each corner is a superellipse quadrant that meets the straight edges with zero
// curvature, close to Apple's continuous-corner rounded rectangle for a 185.4 px radius (22.5% of the
// body). The curve starts 1.528 x 185.4 px from the corner and crosses the diagonal where a circular
// 185.4 px corner would. Scales with the body.
const CORNER = { extent: 283.4 / 824, exponent: 3.25, steps: 48 };
const SHADOW = { dy: 10, blur: 12, opacity: 0.28 };
// The favicon's 32-unit art fills the body as it fills the favicon, nudged up (favicon units) so the
// bonsai sits in the optical centre; the favicon keeps it 0.75 units low.
const GLYPH_DY = -0.55;

// The entries upstream's icon.icns has. Finder list views use ic04/ic05 (16/32 px, ARGB); there is no
// icp4/icp5/icp6, because PNG data in those can show scrambled. The others hold PNG.
const ICNS = [["ic04", 16, "argb"], ["ic05", 32, "argb"], ["ic11", 32], ["ic12", 64], ["ic07", 128], ["ic13", 256],
  ["ic08", 256], ["ic14", 512], ["ic09", 512], ["ic10", 1024]];
const ICO = [16, 24, 32, 48, 64, 128, 256];
// The file names upstream ships in apps/desktop/resources/icons/linux and linux-desktop-integration.mjs copies.
const LINUX = [16, 24, 32, 48, 64, 96, 128, 256, 512];
// Windows' runtime icon (window, notifications, shortcut), as upstream's icon.png.
const RUNTIME = 512;
// Every size the script renders, smallest first.
const SIZES = [...new Set([...ICNS.map(([, size]) => size), ...ICO, ...LINUX, RUNTIME])].sort((a, b) => a - b);

const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
const linuxName = (size) => `${size}x${size}.png`;
const fail = (message) => {
  throw new Error(message);
};

function readGlyph() {
  if (!existsSync(faviconPath)) fail(`${faviconPath} is missing; it is the source of the icon art`);
  const glyph = readFileSync(faviconPath, "utf8").match(/<g fill="#fff(?:fff)?">[\s\S]*?<\/g>/i)?.[0];
  if (!glyph) fail(`no white glyph group (<g fill="#ffffff">…</g>) in ${faviconPath}`);
  return glyph;
}

/** The light theme's --primary, following var() references inside the first :root block. */
function readPrimary() {
  const root = readFileSync(stylesPath, "utf8").match(/^:root\s*\{([\s\S]*?)^\}/m)?.[1];
  if (!root) fail(`no :root block in ${stylesPath}`);
  let name = "primary";
  for (let depth = 0; depth < 5; depth += 1) {
    const value = root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();
    if (!value) fail(`--${name} is not set in the :root block of ${stylesPath}`);
    const reference = value.match(/^var\(--([\w-]+)\)$/)?.[1];
    if (!reference) {
      if (!/^#[0-9a-f]{6}$/i.test(value)) fail(`--primary resolves to ${value}, not a #rrggbb colour`);
      return value.toLowerCase();
    }
    name = reference;
  }
  return fail("--primary has too many var() hops");
}

const round = (value) => Number(value.toFixed(2));

/** The body square for one rendered size, in canvas units. */
function bodyFor(size) {
  const small = SMALL.get(size);
  if (!small) return { ...BODY, outline: 0 };
  const at = (small.inset * CANVAS) / size;
  return { at, size: CANVAS - 2 * at, outline: small.outline };
}

/** The body outline: straight edges and four superelliptic corners. */
function bodyPath({ at, size }) {
  const { exponent, steps } = CORNER;
  const extent = CORNER.extent * size;
  // One quadrant from the left edge to the top edge, relative to the top-left corner.
  const quadrant = Array.from({ length: steps + 1 }, (_, step) => {
    const angle = (step / steps) * (Math.PI / 2);
    return [extent * (1 - Math.cos(angle) ** (2 / exponent)), extent * (1 - Math.sin(angle) ** (2 / exponent))];
  });
  const end = at + size;
  const corners = [
    quadrant.map(([x, y]) => [at + x, at + y]),
    quadrant.map(([x, y]) => [end - y, at + x]),
    quadrant.map(([x, y]) => [end - x, end - y]),
    quadrant.map(([x, y]) => [at + y, end - x]),
  ];
  const points = corners.flat().map(([x, y]) => `${round(x)} ${round(y)}`);
  return `M${points[0]}L${points.slice(1).join("L")}Z`;
}

/** The icon as SVG, drawn for one pixel size (the master is the 1024 one), with optional extra comment lines. */
function iconSvg(size = CANVAS, notes = []) {
  const body = bodyFor(size);
  const scale = body.size / 32;
  const glyph = readGlyph();
  const outlined = body.outline > 0
    ? glyph.replace(/^<g /, `<g stroke="#ffffff" stroke-width="${body.outline}" stroke-linejoin="round" `)
    : glyph;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${CANVAS} ${CANVAS}">`,
    `<!-- Generated by apps/bonzaiwork/scripts/make-icons.mjs from public/favicon.svg; do not edit. -->`,
    ...notes.map((note) => `<!-- ${note} -->`),
    `<defs><filter id="shadow" x="-10%" y="-10%" width="120%" height="125%">`,
    `<feDropShadow dx="0" dy="${SHADOW.dy}" stdDeviation="${SHADOW.blur}" flood-color="#000000" flood-opacity="${SHADOW.opacity}"/>`,
    `</filter></defs>`,
    `<path d="${bodyPath(body)}" fill="${readPrimary()}" filter="url(#shadow)"/>`,
    `<g transform="translate(${round(body.at)} ${round(body.at + GLYPH_DY * scale)}) scale(${round(scale)})">${outlined}</g>`,
    `</svg>`,
    "",
  ].join("\n");
}

/**
 * The master icon.svg (1024 px) that --check compares with this script. Its comment carries the sha256
 * of the SVG drawn for every size, so a change to the small-size drawing (SMALL) also makes it stale.
 */
function masterSvg() {
  const digest = createHash("sha256").update(SIZES.map((size) => iconSvg(size)).join("")).digest("hex");
  return iconSvg(CANVAS, [`sha256 of the SVG per size (${SIZES.join(", ")} px): ${digest}`]);
}

// --- PNG --------------------------------------------------------------------------------------

function readPng(buffer, label) {
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) fail(`${label} is not a PNG`);
  const chunks = [];
  let header = null;
  for (let offset = 8; offset + 12 <= buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("latin1", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      header = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), bitDepth: data[8], colorType: data[9], interlace: data[12] };
    } else if (type === "IDAT") {
      chunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  if (!header) fail(`${label} has no IHDR`);
  // Chromium writes 8-bit RGBA without interlacing; the icons need the alpha channel.
  if (header.bitDepth !== 8 || header.colorType !== 6 || header.interlace !== 0) {
    fail(`${label} is not an 8-bit RGBA PNG (depth ${header.bitDepth}, colour type ${header.colorType})`);
  }
  return { ...header, data: Buffer.concat(chunks) };
}

/** Straight (not premultiplied) RGBA pixels of a PNG read by readPng. */
function pngPixels({ width, height, data }) {
  const stride = width * 4;
  const raw = inflateSync(data);
  if (raw.length !== (stride + 1) * height) fail(`PNG data is ${raw.length} bytes, expected ${(stride + 1) * height}`);
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const estimate = left + up - upLeft;
        const [toLeft, toUp, toUpLeft] = [Math.abs(estimate - left), Math.abs(estimate - up), Math.abs(estimate - upLeft)];
        predictor = toLeft <= toUp && toLeft <= toUpLeft ? left : toUp <= toUpLeft ? up : upLeft;
      } else if (filter !== 0) fail(`unknown PNG filter ${filter}`);
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }
  return pixels;
}

// --- icns -------------------------------------------------------------------------------------

/** icns RLE of one channel: n < 128 copies the next n + 1 bytes, n >= 128 repeats the next byte n - 125 times. */
function encodeRle(channel) {
  const out = [];
  for (let index = 0; index < channel.length;) {
    let run = 1;
    while (index + run < channel.length && run < 130 && channel[index + run] === channel[index]) run += 1;
    if (run >= 3) {
      out.push(run + 125, channel[index]);
      index += run;
      continue;
    }
    const start = index;
    while (index < channel.length && index - start < 128) {
      if (index + 2 < channel.length && channel[index] === channel[index + 1] && channel[index] === channel[index + 2]) break;
      index += 1;
    }
    out.push(index - start - 1, ...channel.subarray(start, index));
  }
  return Buffer.from(out);
}

function decodeRle(data, length, label) {
  const out = Buffer.alloc(length);
  let read = 0;
  let written = 0;
  while (written < length) {
    if (read >= data.length) fail(`${label}: RLE data ends after ${written} of ${length} bytes`);
    const code = data[read];
    read += 1;
    const count = code < 0x80 ? code + 1 : code - 125;
    if (written + count > length || read + (code < 0x80 ? count : 1) > data.length) fail(`${label}: RLE run overflows`);
    if (code < 0x80) {
      data.copy(out, written, read, read + count);
      read += count;
    } else {
      out.fill(data[read], written, written + count);
      read += 1;
    }
    written += count;
  }
  if (read !== data.length) fail(`${label}: ${data.length - read} bytes after the RLE data`);
  return out;
}

/** "ARGB" and the RLE of the A, R, G and B planes (straight alpha). */
function argbEntry(rgba, size) {
  const planes = [3, 0, 1, 2].map((channel) => Buffer.from(Array.from({ length: size * size }, (_, pixel) => rgba[pixel * 4 + channel])));
  return Buffer.concat([Buffer.from("ARGB", "latin1"), ...planes.map(encodeRle)]);
}

function argbPixels(entry, size, label) {
  if (entry.toString("latin1", 0, 4) !== "ARGB") fail(`${label} does not start with ARGB`);
  const planes = decodeRle(entry.subarray(4), 4 * size * size, label);
  const rgba = Buffer.alloc(4 * size * size);
  for (let pixel = 0; pixel < size * size; pixel += 1) {
    [1, 2, 3, 0].forEach((plane, channel) => {
      rgba[pixel * 4 + channel] = planes[plane * size * size + pixel];
    });
  }
  return rgba;
}

function writeIcns(entries) {
  const chunks = entries.map(({ type, data }) => {
    const head = Buffer.alloc(8);
    head.write(type, 0, "latin1");
    head.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([head, data]);
  });
  const head = Buffer.alloc(8);
  head.write("icns", 0, "latin1");
  head.writeUInt32BE(8 + chunks.reduce((total, chunk) => total + chunk.length, 0), 4);
  return Buffer.concat([head, ...chunks]);
}

function readIcns(buffer) {
  if (buffer.toString("latin1", 0, 4) !== "icns") fail("icon.icns does not start with 'icns'");
  if (buffer.readUInt32BE(4) !== buffer.length) fail(`icon.icns says ${buffer.readUInt32BE(4)} bytes, the file has ${buffer.length}`);
  const entries = [];
  for (let offset = 8; offset < buffer.length;) {
    const length = buffer.readUInt32BE(offset + 4);
    if (length < 8 || offset + length > buffer.length) fail(`icon.icns entry at ${offset} has a bad length`);
    entries.push({ type: buffer.toString("latin1", offset, offset + 4), data: buffer.subarray(offset + 8, offset + length) });
    offset += length;
  }
  return entries;
}

// --- ico --------------------------------------------------------------------------------------

/** PNG entries, in the layout of apps/desktop/electron/brand-icon-windows.mjs. */
function writeIco(images) {
  const directory = Buffer.alloc(6 + 16 * images.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;
  images.forEach(({ size, png }, index) => {
    const at = 6 + 16 * index;
    directory.writeUInt8(size === 256 ? 0 : size, at);
    directory.writeUInt8(size === 256 ? 0 : size, at + 1);
    directory.writeUInt16LE(1, at + 4);
    directory.writeUInt16LE(32, at + 6);
    directory.writeUInt32LE(png.length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([directory, ...images.map(({ png }) => png)]);
}

function readIco(buffer) {
  if (buffer.length < 6 || buffer.readUInt16LE(0) !== 0 || buffer.readUInt16LE(2) !== 1) fail("icon.ico has no icon header");
  return Array.from({ length: buffer.readUInt16LE(4) }, (_, index) => {
    const at = 6 + 16 * index;
    const length = buffer.readUInt32LE(at + 8);
    const offset = buffer.readUInt32LE(at + 12);
    if (offset + length > buffer.length) fail(`icon.ico entry ${index} runs past the end of the file`);
    return { width: buffer[at] || 256, height: buffer[at + 1] || 256, bitCount: buffer.readUInt16LE(at + 6), png: buffer.subarray(offset, offset + length) };
  });
}

// --- generate ---------------------------------------------------------------------------------

async function generate() {
  const require = createRequire(import.meta.url);
  const { chromium } = require("playwright-core");
  let browser;
  try {
    // A fixed sRGB profile: the pixels must not depend on the machine's display profile.
    browser = await chromium.launch({ args: ["--force-color-profile=srgb"] });
  } catch (error) {
    console.error("make-icons needs Chromium: pnpm --filter @bonzaiwork/app exec playwright-core install chromium,");
    console.error("or point PLAYWRIGHT_BROWSERS_PATH at an installed one.");
    throw error;
  }
  const rendered = new Map();
  try {
    const page = await browser.newPage({ viewport: { width: CANVAS, height: CANVAS }, deviceScaleFactor: 1 });
    for (const size of SIZES) {
      const svg = iconSvg(size);
      await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true, type: "png" });
      readPng(png, `render ${size}`);
      rendered.set(size, png);
    }
  } finally {
    await browser.close();
  }
  const png = (size) => rendered.get(size) ?? fail(`no render at ${size} px`);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, "linux"), { recursive: true });
  writeFileSync(join(outDir, "icon.svg"), masterSvg());
  writeFileSync(join(outDir, "icon.icns"), writeIcns(ICNS.map(([type, size, format]) => ({
    type,
    data: format === "argb" ? argbEntry(pngPixels(readPng(png(size), `${size} px`)), size) : png(size),
  }))));
  writeFileSync(join(outDir, "icon.ico"), writeIco(ICO.map((size) => ({ size, png: png(size) }))));
  writeFileSync(join(outDir, "icon.png"), png(RUNTIME));
  for (const size of LINUX) writeFileSync(join(outDir, "linux", linuxName(size)), png(size));
  console.log(`make-icons: wrote ${outDir}`);
}

// --- check ------------------------------------------------------------------------------------

function check() {
  const problems = [];
  const expect = (ok, message) => {
    if (!ok) problems.push(message);
  };
  const read = (name) => {
    const path = join(outDir, name);
    if (!existsSync(path)) {
      problems.push(`${name} is missing`);
      return null;
    }
    return readFileSync(path);
  };
  const attempt = (label, action) => {
    try {
      action();
    } catch (error) {
      problems.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  // Every container holds the same render per size.
  const bySize = new Map();
  const pngOfSize = (png, size, label) => {
    const header = readPng(png, label);
    expect(header.width === size && header.height === size, `${label} is ${header.width}x${header.height}, expected ${size}x${size}`);
    const seen = bySize.get(size);
    if (seen) expect(seen.equals(png), `${label} differs from the other ${size} px images`);
    else bySize.set(size, png);
  };

  const svg = read("icon.svg");
  // The bitmaps are only checked against each other below; icon.svg is what ties them to the source.
  if (svg) attempt("icon.svg", () => expect(svg.toString("utf8") === masterSvg(),
    "icon.svg no longer matches public/favicon.svg, --primary or the drawing in this script: run pnpm --filter @bonzaiwork/app icons"));

  const linux = existsSync(join(outDir, "linux")) ? readdirSync(join(outDir, "linux")).sort() : [];
  expect(linux.join() === LINUX.map(linuxName).sort().join(), `linux/ holds ${linux.join(", ") || "nothing"}, expected ${LINUX.map(linuxName).join(", ")}`);
  for (const size of LINUX) {
    const png = read(`linux/${linuxName(size)}`);
    if (png) attempt(`linux/${linuxName(size)}`, () => pngOfSize(png, size, `linux/${linuxName(size)}`));
  }
  const runtime = read("icon.png");
  if (runtime) attempt("icon.png", () => pngOfSize(runtime, RUNTIME, "icon.png"));

  const ico = read("icon.ico");
  if (ico) attempt("icon.ico", () => {
    const entries = readIco(ico);
    expect(entries.map(({ width }) => width).join() === ICO.join(), `icon.ico has sizes ${entries.map(({ width }) => width).join(", ")}, expected ${ICO.join(", ")}`);
    for (const { width, height, bitCount, png } of entries) {
      expect(width === height && bitCount === 32, `icon.ico entry ${width}x${height} is not square 32-bit`);
      pngOfSize(png, width, `icon.ico ${width} px`);
    }
  });

  const icns = read("icon.icns");
  if (icns) attempt("icon.icns", () => {
    const entries = readIcns(icns);
    expect(entries.map(({ type }) => type).join() === ICNS.map(([type]) => type).join(),
      `icon.icns has ${entries.map(({ type }) => type).join(", ")}, expected ${ICNS.map(([type]) => type).join(", ")}`);
    for (const [type, size, format] of ICNS) {
      const entry = entries.find((candidate) => candidate.type === type);
      if (!entry) continue;
      if (format !== "argb") {
        pngOfSize(entry.data, size, `icon.icns ${type}`);
        continue;
      }
      const pixels = argbPixels(entry.data, size, `icon.icns ${type}`);
      const reference = bySize.get(size);
      if (reference) expect(pixels.equals(pngPixels(readPng(reference, `${size} px`))), `icon.icns ${type} differs from the ${size} px PNG`);
    }
  });

  if (problems.length) {
    for (const problem of problems) console.error(`make-icons --check: ${problem}`);
    process.exit(1);
  }
  console.log(`make-icons --check: ${outDir} is complete and matches its source`);
}

try {
  if (process.argv.includes("--check")) check();
  else await generate();
} catch (error) {
  console.error(`make-icons: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
