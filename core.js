const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const SETS = {
  classic: " .:-=+*#%@",
  dense: "[(fcqdmMNW",
  blocks: " ░▒▓█",
  binary: "01",
};

async function toCells(file, cols, ramp, opts) {
  const input = sharp(file).rotate(); // respect phone photo orientation
  const { data: upright, info } = await input.png().toBuffer({ resolveWithObject: true });
  const rows = Math.max(1, Math.round((info.height / info.width) * cols * 0.5));
  const data = await sharp(upright)
    .resize(cols, rows, { fit: "fill" })
    .flatten({ background: "#000" })
    .toColourspace("srgb")
    .raw()
    .toBuffer();

  // apply contrast (around mid-grey) and brightness to every channel
  const px = Float64Array.from(data, (v) =>
    Math.min(255, Math.max(0, (v - 128) * opts.contrast + 128 + opts.brightness))
  );
  const lumAt = (x, y) => {
    const i = (Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))) * 3;
    return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  };

  // Sobel filter: returns a line character where brightness changes sharply
  const edgeChar = (x, y) => {
    const l = (dx, dy) => lumAt(x + dx, y + dy);
    const gx = l(1, -1) + 2 * l(1, 0) + l(1, 1) - l(-1, -1) - 2 * l(-1, 0) - l(-1, 1);
    // halved because terminal cells are about twice as tall as wide
    const gy = (l(-1, 1) + 2 * l(0, 1) + l(1, 1) - l(-1, -1) - 2 * l(0, -1) - l(1, -1)) / 2;
    if (Math.hypot(gx, gy) < 120) return null;
    const angle = ((Math.atan2(gy, gx) * 180) / Math.PI + 180) % 180;
    if (angle < 22.5 || angle >= 157.5) return "|";
    if (angle < 67.5) return "/";
    if (angle < 112.5) return "-";
    return "\\";
  };

  return Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      const i = (y * cols + x) * 3;
      const rgb = [px[i], px[i + 1], px[i + 2]].map(Math.round);
      let n = Math.min(ramp.length - 1, Math.floor((lumAt(x, y) / 256) * ramp.length));
      if (opts.invert) n = ramp.length - 1 - n;
      const color = opts.mono ? [220, 220, 220] : rgb.map((v) => Math.max(v, 30));
      return { ch: (opts.edges && edgeChar(x, y)) || ramp[n], color };
    })
  );
}

const toText = (cells) => cells.map((r) => r.map((c) => c.ch).join("")).join("\n") + "\n";

const toAnsi = (cells, mono) =>
  mono
    ? toText(cells)
    : cells.map((r) => r.map((c) => `\x1b[38;2;${c.color.join(";")}m${c.ch}`).join("") + "\x1b[0m").join("\n") + "\n";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function toHtml(cells) {
  const body = cells
    .map((r) => r.map((c) => `<span style="color:rgb(${c.color})">${esc(c.ch)}</span>`).join(""))
    .join("\n");
  return `<!doctype html><meta charset="utf-8"><title>ASCII art</title>
<body style="background:#000"><pre style="font:10px/12px Consolas,monospace">${body}</pre></body>`;
}

function toSvg(cells) {
  const cw = 6, lh = 12;
  const w = cells[0].length * cw, h = cells.length * lh;
  const text = cells
    .flatMap((r, y) =>
      r.map((c, x) => (c.ch === " " ? "" : `<text x="${x * cw}" y="${y * lh + 10}" fill="rgb(${c.color})">${esc(c.ch)}</text>`))
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Consolas, monospace" font-size="10"><rect width="100%" height="100%" fill="#000"/>${text}</svg>`;
}

const toPng = (cells) =>
  sharp(Buffer.from(toSvg(cells)), { limitInputPixels: false }).png().toBuffer();

async function exportTo(cells, file, mono) {
  const writers = {
    ".txt": () => toText(cells),
    ".ans": () => toAnsi(cells, mono),
    ".html": () => toHtml(cells),
    ".svg": () => toSvg(cells),
    ".png": () => toPng(cells),
  };
  const ext = path.extname(file).toLowerCase();
  if (!writers[ext]) throw new Error("Output must end in .txt .ans .html .svg or .png");
  fs.writeFileSync(file, await writers[ext]());
}

module.exports = { SETS, toCells, toAnsi, toPng, exportTo };