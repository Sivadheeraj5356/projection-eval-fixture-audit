import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditFixtures } from "../audit.mjs";

const good = readFileSync(new URL("../fixtures/good.jsonl", import.meta.url), "utf8").trim().split("\n");

test("well-formed fixture set passes", () => {
  assert.deepEqual(auditFixtures(good), []);
});

test("duplicate id is flagged", () => {
  assert.ok(auditFixtures([good[0], good[0]]).some((e) => e.includes("duplicate id")));
});

test("unknown grader type is flagged", () => {
  const r = JSON.parse(good[0]);
  r.grader = { type: "vibes" };
  assert.ok(auditFixtures([JSON.stringify(r)]).some((e) => e.includes("grader.type")));
});

test("regex that does not compile is flagged", () => {
  const r = JSON.parse(good[1]);
  r.grader.pattern = "([unclosed";
  assert.ok(auditFixtures([JSON.stringify(r)]).some((e) => e.includes("does not compile")));
});

test("answer failing its own exact_match grader is flagged", () => {
  const r = JSON.parse(good[0]);
  r.answer = "something else entirely";
  assert.ok(auditFixtures([JSON.stringify(r)]).some((e) => e.includes("fails its own exact_match")));
});

test("answer failing its own regex grader is flagged", () => {
  const r = JSON.parse(good[1]);
  r.answer = "no digits here";
  assert.ok(auditFixtures([JSON.stringify(r)]).some((e) => e.includes("fails its own regex")));
});

test("train prompt leaking into test split is flagged", () => {
  const leak = JSON.parse(good[0]);
  leak.id = "leak-1";
  leak.split = "test";
  assert.ok(auditFixtures([...good, JSON.stringify(leak)]).some((e) => e.includes("leaks into test")));
});

test("missing held-out split is flagged", () => {
  const trainOnly = good.filter((l) => JSON.parse(l).split === "train");
  assert.ok(auditFixtures(trainOnly).some((e) => e.includes("no test split")));
});

test("short prompt is flagged", () => {
  const r = JSON.parse(good[0]);
  r.prompt = "too short";
  assert.ok(auditFixtures([JSON.stringify(r)]).some((e) => e.includes("too short")));
});

test("invalid JSON line is flagged", () => {
  assert.ok(auditFixtures(["{nope"]).some((e) => e.includes("not valid JSON")));
});
