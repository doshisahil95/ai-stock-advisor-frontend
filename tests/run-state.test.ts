import assert from "node:assert/strict";
import { test } from "node:test";

import {
    isRunActive,
    shouldAnnounceCompletion,
} from "../lib/run-state.ts";

test("server running activates only the matching direction", () => {
    assert.equal(isRunActive(true, false, undefined, "buy"), true);
    assert.equal(isRunActive(false, false, undefined, "sell"), false);
});

test("pending mutation activates only its requested direction", () => {
    assert.equal(isRunActive(false, true, "buy", "buy"), true);
    assert.equal(isRunActive(false, true, "buy", "sell"), false);
    assert.equal(isRunActive(false, false, "buy", "buy"), false);
});

test("completion requires a known running-to-idle transition", () => {
    assert.equal(shouldAnnounceCompletion(true, false), true);
    assert.equal(shouldAnnounceCompletion(false, false), false);
    assert.equal(shouldAnnounceCompletion(true, true), false);
});
