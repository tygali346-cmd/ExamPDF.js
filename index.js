// One question per numbered block. Never infer an answer from its position.
export function parseExam(text) {
  const questions = [],
    keys = new Map(),
    warnings = [];
  let keyMode = false,
    q,
    field,
    page = 1;
  for (const raw of text
    .normalize("NFC")
    .replace(/\f/g, "\n\f\n")
    .split(/\r?\n/)) {
    if (raw === "\f") {
      page++;
      continue;
    }
    let line = raw.trim();
    if (!line) continue;
    const heading =
      /^(?:cavablar|cavab açarı|cevap anahtarı|cevaplar|answer key|answers)(?=\s|:|$)\s*:?\s*/iu;
    if (heading.test(line)) {
      keyMode = true;
      line = line.replace(heading, "");
    }
    if (keyMode) {
      for (const [, n, v] of line.matchAll(
        /(?:^|[\s,;])(\d{1,4})\s*[.):–-]?\s*([A-E])(?=$|[\s,;])/gi,
      )) {
        const id = Number(n),
          value = v.toUpperCase();
        if (keys.has(id) && keys.get(id) !== value) {
          warnings.push("Ziddiyyətli açar №" + id);
          keys.set(id, null);
        } else keys.set(id, value);
      }
      continue;
    }
    const start = line.match(
      /^(?:(?:sual|soru|question)\s*)?(\d{1,4})[.)](?!\d)\s*/i,
    );
    if (start) {
      q = {
        id: +start[1],
        page,
        stem: "",
        options: {},
        answer: null,
        review: [],
      };
      questions.push(q);
      field = null;
      line = line.slice(start[0].length);
    }
    if (!q) continue;
    const parts = line.split(/(?:^|\s+)([A-E])[.)]\s*/u);
    for (let i = 0; i < parts.length; i += 2) {
      if (i) {
        field = parts[i - 1];
        if (field in q.options) q.review.push("Təkrar variant " + field);
      }
      const obj = field ? q.options : q,
        k = field || "stem";
      obj[k] = [obj[k], parts[i]].filter(Boolean).join(" ").trim();
    }
  }
  const ids = new Map();
  for (const item of questions) ids.set(item.id, (ids.get(item.id) || 0) + 1);
  for (const item of questions) {
    const { id, options, review, stem } = item;
    if (ids.get(id) > 1) review.push("Təkrar nömrə");
    else item.answer = keys.get(id) ?? null;
    if (!stem) review.push("Mətn yoxdur");
    if (![..."ABCDE"].every((k) => options[k]))
      review.push("Variantları yoxla");
    if (!item.answer || !options[item.answer]) review.push("Açarı yoxla");
    item.visualHint =
      /diaqram|şəkil|qrafik|grafik|şekil|chart|diagram|figure|graph/iu.test(
        stem,
      );
  }
  for (const id of keys.keys())
    if (!ids.has(id)) warnings.push("Sual tapılmadı №" + id);
  return { questions, warnings };
}

export async function readExam(
  pdf,
  { ocr, force = false, progress = () => {} } = {},
) {
  const pages = [],
    graphics = [],
    scans = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    progress(n, pdf.numPages);
    const p = await pdf.getPage(n);
    const { items } = await p.getTextContent();
    let text = "",
      last;
    for (const t of items) {
      if (!t.str?.trim()) continue;
      const y = t.transform[5];
      text +=
        (last != null && Math.abs(last - y) > Math.max(3, t.height * 0.5)
          ? "\n"
          : " ") + t.str;
      last = y;
    }
    if (force || text.trim().length < 12) {
      scans.push(n);
      if (ocr) text = await ocr(p);
    }
    const ops = await p.getOperatorList();
    // PDF.js OPS constructPath, paintImageXObject, paintInlineImageXObject.
    if (ops.fnArray.some((x) => [91, 85, 86].includes(x))) graphics.push(n);
    pages.push(text);
    p.cleanup();
  }
  const text = pages.join("\f");
  return { ...parseExam(text), graphics, scans, text };
}
