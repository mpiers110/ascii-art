const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const {
  QMainWindow, QWidget, QBoxLayout, Direction, QLabel, QPushButton, QLineEdit,
  QSpinBox, QDoubleSpinBox, QComboBox, QCheckBox, QScrollArea, QPixmap,
  QFileDialog, FileMode, AcceptMode, QDialog, QIcon,
} = require("@nodegui/nodegui");
const { SETS, toCells, toPng, exportTo } = require("../core");

// change these to your own name and link
const AUTHOR = "Tech Tafari";
const AUTHOR_URL = "https://github.com/mpiers110/ascii-art";

const FORMATS = [
  ["png", "PNG image"],
  ["html", "HTML page"],
  ["svg", "SVG vector"],
  ["txt", "Plain text (no colour)"],
  ["ans", "ANSI (for terminals)"],
];

const win = new QMainWindow();
win.setWindowTitle("ASCII Art");
win.resize(1100, 780);

const root = new QWidget();
const rootLayout = new QBoxLayout(Direction.LeftToRight);
root.setLayout(rootLayout);

const panel = new QWidget();
panel.setMinimumSize(280, 700);
panel.setMaximumSize(280, 16777215);
const controls = new QBoxLayout(Direction.TopToBottom);
panel.setLayout(controls);

function add(widget, label) {
  if (label) {
    const caption = new QLabel();
    caption.setText(label);
    controls.addWidget(caption);
  }
  controls.addWidget(widget);
  return widget;
}
function button(text, onClick) {
  const b = new QPushButton();
  b.setText(text);
  b.addEventListener("clicked", () => onClick().catch(showError));
  return add(b);
}
function spin(Type, label, min, max, value, step) {
  const s = new Type();
  s.setRange(min, max);
  s.setSingleStep(step);
  s.setValue(value);
  return add(s, label);
}
function check(text) {
  const c = new QCheckBox();
  c.setText(text);
  return add(c);
}

button("Choose image...", chooseImage);
const filePath = add(new QLineEdit(), "File path");
filePath.setReadOnly(true);

const width = spin(QSpinBox, "Width (columns)", 20, 300, 120, 10);
const charset = add(new QComboBox(), "Character set");
const names = Object.keys(SETS);
names.forEach((name) => charset.addItem(undefined, name));
charset.setCurrentIndex(names.indexOf("dense"));
const contrast = spin(QDoubleSpinBox, "Contrast", 0.1, 5, 1, 0.1);
const brightness = spin(QSpinBox, "Brightness", -255, 255, 0, 10);
const edges = check("Edge outlines");
const invert = check("Invert");
const mono = check("Monochrome");

const previewButton = button("Update preview", updatePreview);
const exportButton = button("Export...", exportArt);
const status = add(new QLabel());
status.setWordWrap(true);
controls.addStretch(1);
const credit = add(new QLabel());
credit.setOpenExternalLinks(true); // opens in the default browser
credit.setText(`Made by <a href="${AUTHOR_URL}">${AUTHOR}</a>`);

const preview = new QLabel();
preview.setText("Choose an image to begin");
const scroll = new QScrollArea();
scroll.setWidget(preview);

rootLayout.addWidget(panel);
rootLayout.addWidget(scroll, 1);
win.setCentralWidget(root);

function showError(err) {
  status.setText(`Error: ${err.message}`);
}

function setBusy(busy) {
  previewButton.setEnabled(!busy);
  exportButton.setEnabled(!busy);
  if (busy) status.setText("Working...");
}

function render() {
  if (!filePath.text()) throw new Error("Choose an image first");
  return toCells(filePath.text(), width.value(), SETS[names[charset.currentIndex()]], {
    contrast: contrast.value(),
    brightness: brightness.value(),
    edges: edges.isChecked(),
    invert: invert.isChecked(),
    mono: mono.isChecked(),
  });
}

async function chooseImage() {
  const dialog = new QFileDialog(win, "Choose an image");
  dialog.setFileMode(FileMode.ExistingFile);
  dialog.setNameFilter("Images (*.png *.jpg *.jpeg *.webp *.gif)");
  if (!dialog.exec()) return; // cancelled
  filePath.setText(dialog.selectedFiles()[0]);
  preview.clear();
  preview.setText("Click Update preview");
  preview.resize(280, 40);
  status.setText("Image selected");
}

async function updatePreview() {
  const cells = await render();
  setBusy(true);
  try {
    const image = new QPixmap();
    image.loadFromData(await toPng(cells), "PNG");
    preview.setPixmap(image);
    preview.resize(image.width(), image.height());
    status.setText(`${cells[0].length} x ${cells.length} characters`);
  } finally {
    setBusy(false);
  }
}

// returns the chosen extension, or null if the dialog was closed
function pickFormat() {
  const dialog = new QDialog(win);
  dialog.setWindowTitle("Export as");
  const layout = new QBoxLayout(Direction.TopToBottom);
  dialog.setLayout(layout);

  let chosen = null;
  for (const [ext, name] of FORMATS) {
    const b = new QPushButton();
    b.setText(`${name}  (.${ext})`);
    b.addEventListener("clicked", () => {
      chosen = ext;
      dialog.accept();
    });
    layout.addWidget(b);
  }
  dialog.exec();
  return chosen;
}

async function exportArt() {
  const cells = await render();
  const ext = pickFormat();
  if (!ext) return;

  const dialog = new QFileDialog(win, "Save as");
  dialog.setFileMode(FileMode.AnyFile);
  dialog.setAcceptMode(AcceptMode.AcceptSave);
  dialog.setNameFilter(`${ext.toUpperCase()} (*.${ext})`);
  dialog.setDefaultSuffix(ext);
  if (!dialog.exec()) return;
  let file = dialog.selectedFiles()[0];
  if (path.extname(file).toLowerCase() !== `.${ext}`) file += `.${ext}`;

  setBusy(true);
  try {
    await exportTo(cells, file, mono.isChecked());
    status.setText(`Saved ${path.basename(file)}`);
  } finally {
    setBusy(false);
  }
}

// Qt gets a PNG, rendered from the SVG logo
async function loadLogo() {
  const png = await sharp(fs.readFileSync(path.join(__dirname, "assets/logo.svg"))).png().toBuffer();
  const full = new QPixmap();
  full.loadFromData(png, "PNG");
  win.setWindowIcon(new QIcon(full));
  const small = new QPixmap();
  small.loadFromData(await sharp(png).resize(64, 64).png().toBuffer(), "PNG");
}
loadLogo().catch(showError);

win.show();
global.win = win; // keep the window from being garbage-collected
