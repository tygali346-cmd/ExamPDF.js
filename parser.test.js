import test from "node:test";
import assert from "node:assert/strict";
import { parseExam } from "./index.js";
const stem = "1. Şəkildə nə var?\nA) bir B) iki C) üç D) dörd E) beş";
for (const title of ["Cavab açarı", "Cevap anahtarı", "Answer key"]) {
  test(title, () => {
    const [q] = parseExam(stem + "\n" + title + ": 1-C").questions;
    assert.equal(q.answer, "C");
    assert.equal(q.options.C, "üç");
    assert.deepEqual(q.review, []);
    assert.ok(q.visualHint);
  });
}
test("missing key", () =>
  assert.equal(parseExam(stem).questions[0].answer, null));
test("duplicate number", () =>
  assert.ok(
    parseExam(stem + "\n" + stem).questions[0].review.includes("Təkrar nömrə"),
  ));
test("conflicting key", () =>
  assert.equal(parseExam(stem + "\nAnswers 1A 1B").questions[0].answer, null));
test("page tracking", () =>
  assert.equal(parseExam("Intro\f" + stem).questions[0].page, 2));
test("continuation", () =>
  assert.equal(
    parseExam(stem + "\ndavam").questions[0].options.E,
    "beş davam",
  ));
test("25 items", () => {
  const r = parseExam(
    Array.from({ length: 25 }, (_, i) => stem.replace("1.", i + 1 + ".")).join(
      "\n",
    ) +
      "\nCavablar\n" +
      Array.from({ length: 25 }, (_, i) => i + 1 + "A").join(" "),
  );
  assert.equal(r.questions.filter((q) => q.answer === "A").length, 25);
});
