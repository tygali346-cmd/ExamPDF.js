import { build } from "esbuild";
import { readFileSync as read, writeFileSync } from "node:fs";
const asset = (p) => read("node_modules/" + p, "utf8");
const data = Object.fromEntries(
  ["aze", "eng", "tur"].map((l) => [
    l,
    read(
      "node_modules/@tesseract.js-data/" +
        l +
        "/4.0.0_best_int/" +
        l +
        ".traineddata.gz",
    ).toString("base64"),
  ]),
);
const result = await build({
  entryPoints: ["app.js"],
  bundle: true,
  format: "esm",
  write: false,
  minify: true,
  define: {
    LANGS: JSON.stringify(data),
    PDF_WORKER: JSON.stringify(asset("pdfjs-dist/legacy/build/pdf.worker.min.mjs")),
    OCR_WORKER: JSON.stringify(asset("tesseract.js/dist/worker.min.js")),
    CORE: JSON.stringify(
      asset("tesseract.js-core/tesseract-core-lstm.wasm.js"),
    ),
  },
});
writeFileSync(
  "ExamPDF.html",
  read("template.html", "utf8").replace("/*APP*/", () =>
    result.outputFiles[0].text.replaceAll(/<\/script/gi, "<\\/script"),
  ),
);
