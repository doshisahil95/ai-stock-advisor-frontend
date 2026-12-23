import assert from "node:assert/strict";
import { test } from "node:test";

import {
    paiseToRupees,
    rupeesToPaise,
    sumRupeesToPaise,
} from "../lib/money.ts";

test("parses rupee strings exactly to paise", () => {
    assert.equal(rupeesToPaise("1.10"), 110);
    assert.equal(rupeesToPaise("-0.01"), -1);
    assert.equal(rupeesToPaise("81337"), 8133700);
    assert.equal(rupeesToPaise("+2.5"), 250);
});

test("rejects malformed and over-precise amounts", () => {
    assert.equal(rupeesToPaise(""), null);
    assert.equal(rupeesToPaise("1.001"), null);
    assert.equal(rupeesToPaise("abc"), null);
    assert.equal(rupeesToPaise(".50"), null);
    assert.equal(rupeesToPaise("1,000.00"), null);
});

test("sums without binary floating-point drift", () => {
    const total = sumRupeesToPaise(["0.10", "0.20", "-0.05"]);
    assert.equal(total, 25);
    assert.equal(paiseToRupees(total!), "0.25");
});

test("returns null when any amount in the sum is invalid", () => {
    assert.equal(sumRupeesToPaise(["1.00", "1.001"]), null);
});

test("round-trips a tax-sized adjustment sum exactly", () => {
    const amounts = ["55900.12", "-25000.07", "125.50"];
    const total = sumRupeesToPaise(amounts);
    assert.equal(total, 3102555);
    assert.equal(paiseToRupees(total!), "31025.55");
});