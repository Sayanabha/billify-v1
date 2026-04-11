const path = require("path");

// Explicitly resolve tesseract.js from the same directory as this script
const Tesseract = require(path.join(__dirname, "node_modules", "tesseract.js"));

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