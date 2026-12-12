#!/usr/bin/env node
const { parseArgs } = require("util");
const { SETS, toCells, toAnsi, exportTo } = require("./core.js");

const HELP = `Usage: node ascii.js <image> [options]

  -w, --width <n>    columns, 1-500 (default: fit terminal, max 120)
  -c, --charset <s>  ${Object.keys(SETS).join(" | ")} (default: dense)
  -o, --out <file>   export as .txt .ans .html .svg or .png
  -e, --edges        draw outlines with | / - \\
      --contrast <n>   0.1-5 (default: 1)
      --brightness <n> -255 to 255 (default: 0)
  -i, --invert       reverse the brightness ramp
  -m, --mono         no colour
  -h, --help         show this help`;

async function main() {
  const { values: o, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      width: { type: "string", short: "w" },
      charset: { type: "string", short: "c", default: "dense" },
      out: { type: "string", short: "o" },
      invert: { type: "boolean", short: "i" },
      edges: { type: "boolean", short: "e" },
      contrast: { type: "string", default: "1" },
      brightness: { type: "string", default: "0" },
      mono: { type: "boolean", short: "m" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (o.help || !positionals[0]) return console.log(HELP);

  const cols = o.width ? Number(o.width) : Math.min(process.stdout.columns || 120, 120);
  if (!Number.isInteger(cols) || cols < 1 || cols > 500) throw new Error("--width must be a whole number from 1 to 500");
  if (!Object.hasOwn(SETS, o.charset)) throw new Error(`Unknown charset "${o.charset}"`);

  o.contrast = Number(o.contrast);
  o.brightness = Number(o.brightness);
  if (!(o.contrast >= 0.1 && o.contrast <= 5)) throw new Error("--contrast must be from 0.1 to 5");
  if (!(o.brightness >= -255 && o.brightness <= 255)) throw new Error("--brightness must be from -255 to 255");

  const cells = await toCells(positionals[0], cols, SETS[o.charset], o);
  if (!o.out) return process.stdout.write(toAnsi(cells, o.mono));

  await exportTo(cells, o.out, o.mono);
  console.log(`Saved ${o.out}`);
}

main().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exitCode = 1;
});