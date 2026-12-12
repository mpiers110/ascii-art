# ascii-art

Turn any image into coloured ASCII art in your terminal, or export it.

## Requirements

- [Node.js](https://nodejs.org) 20 or newer (includes npm)
- A truecolor terminal, such as Windows Terminal

## Install

```powershell
git clone https://github.com/YOUR-USERNAME/ascii-art.git
cd ascii-art
pnpm install
```

## Run

```powershell
node ascii.js photo.jpg
node ascii.js photo.jpg -w 180
node ascii.js photo.jpg -c blocks -o art.png
node ascii.js photo.jpg -o art.html
```

## Options

| Option | Meaning |
| --- | --- |
| `-w, --width` | Columns, 1-500 (default: fits terminal, max 120) |
| `-c, --charset` | `dense` (default), `classic`, `blocks`, `binary` |
| `-o, --out` | Export to `.txt`, `.ans`, `.html`, `.svg`, `.png` |
| `-e, --edges` | Draw outlines with line characters |
| `--contrast` | 0.1-5 (default 1) |
| `--brightness` | -255 to 255 (default 0); write negatives as `--brightness=-30` |
| `-i, --invert` | Reverse the brightness ramp |
| `-m, --mono` | No colour |
| `-h, --help` | Show help |

## Outlines and tone

```powershell
node ascii.js photo.jpg -e --contrast 1.4 --brightness 20
```

## Desktop app (NodeGui)

After the root `pnpm install`:

```powershell
cd gui
pnpm install
pnpm start
```

Choose an image, adjust the settings, click **Update preview**, then **Export**.

NodeGui downloads Qt during install. If it has to compile from source, you also need [CMake](https://cmake.org/download/) and Visual Studio Build Tools with the C++ workload.

## Tips

- Zoom out (`Ctrl` + `-`) to fit wider output.
- High-contrast images work best.
- `.txt` has no colour. View `.ans` files with `Get-Content art.ans -Encoding utf8`.
