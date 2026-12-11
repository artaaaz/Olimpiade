import test from "node:test";
import assert from "node:assert/strict";
import { freeRequirements } from "../src/lib/sample/event.ts";

test("FREE evidence requirements follow the requested order and minimum file counts", () => {
  assert.deepEqual(freeRequirements.map((item) => item.title), [
    "Follow Instagram",
    "Upload Twibbon",
    "Komen dan ajak minimal tag 5 teman di komentar",
    "Share poster ke Instagram Story",
    "Share poster ke 3 grup",
  ]);
  assert.deepEqual(freeRequirements.map((item) => item.minFiles), [1, 1, 1, 1, 3]);
  assert.ok(freeRequirements.every((item) => item.desc.trim().length > 0));
});
