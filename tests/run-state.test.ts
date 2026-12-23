import assert from "node:assert/strict";
import { test } from "node:test";

import {
    isDirectionRunning,
    setDirectionRunning,
    shouldAnnounceCompletion,
    shouldMarkRunning,
} from "../lib/run-state.ts";

const initial = { buy: false, sell: false };

test("running state is direction-scoped", () => {
    const next = setDirectionRunning(initial, "buy", true);
    assert.equal(isDirectionRunning(next, "buy"), true);
    assert.equal(isDirectionRunning(next, "sell"), false);
});

test("buy completion does not clear or announce sell", () => {
    const buyRunning = setDirectionRunning(initial, "buy", true);
    assert.equal(shouldAnnounceCompletion(buyRunning, "buy", false), true);
    assert.equal(shouldAnnounceCompletion(buyRunning, "sell", false), false);
    const sellRunning = setDirectionRunning(buyRunning, "sell", true);
    assert.equal(shouldAnnounceCompletion(sellRunning, "sell", false), true);
    assert.equal(shouldAnnounceCompletion(sellRunning, "buy", false), true);
});

test("updates only the target direction", () => {
    const next = setDirectionRunning(initial, "buy", true);
    assert.deepEqual(next, { buy: true, sell: false });
});

test("only a stopped direction transitions to running", () => {
    const sellRunning = setDirectionRunning(initial, "sell", true);
    assert.equal(shouldMarkRunning(sellRunning, "buy", true), true);
    assert.equal(shouldMarkRunning(sellRunning, "sell", true), false);
});