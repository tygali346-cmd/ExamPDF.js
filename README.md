# ExamPDF.js

[Try the browser demo](https://tygali346-cmd.github.io/ExamPDF.js/) · [Report a parsing issue](https://github.com/tygali346-cmd/ExamPDF.js/issues/new)

Try the built-in sample without uploading an exam. Select **Nümunəni sına**, check the three extracted answers (B, C, A), then choose **JSON endir**.

An offline browser tool and ES module for reviewing numbered multiple-choice exams in Azerbaijani, Turkish and English.

**Başlanğıc** — ExamPDF.html faylını müasir Chrome brauzerində açın. PDF seçin, skan dilini göstərin və çıxarılan sualları yoxlayın. Düzəliş üçün mətn bölməsini açın, sonra yenidən təhlil edib JSON endirin. Səhifə sərhədlərini saxlamaq üçün mövcud səhifə ayırıcılarını silməyin.

## Build and run

With Node 24 run `npm ci`, `npm test`, then `npm run build`. Open ExamPDF.html directly. Dependencies and three OCR models are embedded at build time. No API key, telemetry or server. Use a recent browser with module workers and WebAssembly. Mobile devices can run out of memory on long scans.

## API

```js
import { parseExam, readExam } from './index.js'
const exam = parseExam('1. Which is even?\nA) 3 B) 4 C) 5 D) 7 E) 9\nAnswer key\n1-B')
console.log(exam.questions[0].answer) // B
// With a PDF.js document and optional async OCR callback returning page text
// const result = await readExam(pdfDocument, {ocr, force:false, progress:console.log})
```

Each question has id, page (one-based), stem, options, answer, review and visualHint. Use form feeds between pages. readExam also returns text, graphics (possible image/vector pages), scans (pages selected for OCR). Demo export excludes raw text. A missing or conflicting key yields null. Review warnings before grading.

## Input limits

Single-column print, one numbered question start per line, uppercase A) through E) or A. through E. Put a heading such as Cavablar, Cevap anahtarı or Answer key before numbered answers like 1-B 2C. Numbered sublists, tables, repeated headers and multi-column pages can be misread. OCR runs below 12 trimmed characters per page unless forced. Graphics detection includes decorative lines and scanned pages. Check the original preview manually. No automatic diagram cropping or interpretation.

## Contributing

Report an issue with a minimal synthetic example, expected JSON and actual output. Add a regression test for fixes. Never attach private exams, answer banks, credentials or student records. Report sensitive bugs privately to the maintainer before sharing details.

## Distribution

Original ExamPDF.js code is licensed under the [GNU GPL version 3 only](LICENSE) (SPDX GPL-3.0-only). Third-party components retain their respective licenses. See THIRD_PARTY.txt for dependencies.

