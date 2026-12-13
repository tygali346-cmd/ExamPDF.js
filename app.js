import {
  getDocument,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { createWorker } from "tesseract.js";
import { parseExam, readExam } from "./index.js";
const $ = (s) => document.querySelector(s),
  message = (s) => ($("#status").textContent = s);
const blob = (s) =>
  URL.createObjectURL(new Blob([s], { type: "text/javascript" }));
GlobalWorkerOptions.workerSrc = blob(PDF_WORKER);
// Serve the embedded language model inside the isolated OCR worker.
function modelWorker(code) {
  return blob(
    CORE +
      "\n;" +
      OCR_WORKER +
      '\n;const original=self.fetch.bind(self);self.fetch=async(u,o)=>String(u).includes(".traineddata")?new Response(Uint8Array.from(atob("' +
      LANGS[code] +
      '"),c=>c.charCodeAt(0))):original(u,o);',
  );
}
let pdf,
  result,
  graphics = [],
  scans = [];
function display() {
  const { questions, warnings } = (result = parseExam($("#raw").value));
  Object.assign(result, { graphics, scans });
  $("main").replaceChildren();
  $("#stats").textContent = [
    questions.length + " sual",
    questions.filter((q) => q.answer).length + " cavab",
    questions.filter((q) => q.review.length).length + " yoxlanmalı",
    ...warnings,
  ].join(" · ");
  $("#save").disabled = !questions.length;
  for (const q of questions) {
    const a = document.createElement("article");
    const add = (tag, t) => {
      const e = document.createElement(tag);
      e.textContent = t;
      a.append(e);
    };
    add("strong", q.id + ". " + q.stem);
    for (const [k, v] of Object.entries(q.options))
      add("p", (q.answer === k ? "✓ " : "") + k + ") " + v);
    if (q.review.length) a.className = "warn";
    add(
      "small",
      ["Səh. " + q.page, ...q.review, q.visualHint ? "Diaqramı yoxla" : ""]
        .filter(Boolean)
        .join(" · "),
    );
    $("main").append(a);
  }
}
async function render(p, c, scale) {
  const v = p.getViewport({ scale: 1 });
  const viewport = p.getViewport({
    scale: Math.min(
      scale,
      Math.sqrt(6000000 / (v.width * v.height)),
      4096 / Math.max(v.width, v.height),
    ),
  });
  c.width = viewport.width;
  c.height = viewport.height;
  await p.render({ canvasContext: c.getContext("2d"), viewport }).promise;
  return c;
}
async function preview() {
  if (!pdf || !$("#preview").open) return;
  const n = +$("#pages").value,
    doc = pdf;
  const c = await render(
    await doc.getPage(n),
    document.createElement("canvas"),
    1.5,
  );
  if (doc === pdf && n === +$("#pages").value) $("canvas").replaceWith(c);
}
$("#preview").ontoggle = $("#pages").onchange = preview;
function reset() {
  pdf?.destroy();
  pdf = null;
  graphics = [];
  scans = [];
  $("#preview").hidden = true;
  $("#preview").open = false;
  $("#raw").value = "";
  display();
}
$("#pick").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  reset();
  let worker;
  const code = $("#lang").value;
  const controls = document.querySelectorAll("button,textarea,select,input");
  controls.forEach((x) => (x.disabled = true));
  try {
    message("PDF açılır…");
    pdf = await getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
    }).promise;
    const r = await readExam(pdf, {
      force: $("#force").checked,
      progress: (n, total) => message("Səhifə " + n + " / " + total),
      ocr: async (p) => {
        message("OCR · səhifə " + p.pageNumber);
        worker ??= await createWorker(code, 1, {
          workerPath: modelWorker(code),
          workerBlobURL: false,
          cacheMethod: "none",
          errorHandler: (err) => message(String(err)),
        });
        return (
          await worker.recognize(
            await render(p, document.createElement("canvas"), 2.6),
          )
        ).data.text;
      },
    });
    graphics = r.graphics;
    scans = r.scans;
    $("#raw").value = r.text;
    $("#pages").replaceChildren(
      ...Array.from(
        { length: pdf.numPages },
        (_, i) => new Option("Səhifə " + (i + 1), i + 1),
      ),
    );
    $("#preview").hidden = false;
    message(
      file.name +
        " · OCR səhifələri " +
        (scans.join(", ") || "—") +
        " · Qrafika ehtimalı " +
        (graphics.join(", ") || "—"),
    );
  } catch (err) {
    message("Emal xətası — " + err.message);
  } finally {
    await worker?.terminate();
    controls.forEach((x) => (x.disabled = false));
    display();
  }
};
$("#parse").onclick = display;
$("#sample").onclick = () => {
  reset();
  message("Nümunə · AZ / TR / EN");
  $("#raw").value =
    "1. Bakı hansı ölkənin paytaxtıdır?\nA) Türkiyə B) Azərbaycan C) Gürcüstan D) İtaliya E) İspaniya\n2. 5 + 3 kaç eder?\nA) 7 B) 6 C) 8 D) 9 E) 10\n3. Which number is even?\nA) 2 B) 5 C) 7 D) 9 E) 11\nCavablar\n1-B 2-C 3-A";
  display();
};
$("#save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
  );
  a.download = "exam.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
