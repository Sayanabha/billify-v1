const path = require("path");

// Walk up from __dirname to find node_modules
function findModule(name) {
  const locations = [
    path.join(__dirname, "node_modules", name),
    path.join("/var/task", "node_modules", name),
    path.join(process.cwd(), "node_modules", name),
    name,
  ];

  for (const loc of locations) {
    try {
      return require(loc);
    } catch {
      continue;
    }
  }

  throw new Error(`Cannot find module: ${name}`);
}

const Tesseract = findModule("tesseract.js");
const imagePath = process.argv[2];

if (!imagePath) {
  process.stderr.write("No image path provided\n");
  process.exit(1);
}

Tesseract.recognize(imagePath, "eng", {
  cachePath: "/tmp",
  logger: (m) => {
    if (m.status === "recognizing text") {
      process.stderr.write(`OCR progress: ${Math.round(m.progress * 100)}%\n`);
    }
  },
})
  .then((result) => {
    process.stdout.write(result.data.text);
    process.exit(0);
  })
  .catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  });