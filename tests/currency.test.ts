import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RatesResponse, convert, toRates } from "@/lib/currency";

// A trimmed copy of a real reply from open.er-api.com (13 Dec 2026).
const sample = {
  result: "success",
  base_code: "USD",
  time_last_update_unix: 1797120152,
  rates: {
    USD: 1,
    INR: 92.55053,
    EUR: 0.926458,
    GBP: 0.773791,
    JPY: 161.323582,
    AUD: 1.533816,
    CAD: 1.436977,
    SGD: 1.296333,
    AED: 3.6725,
    CNY: 6.6956,
    CHF: 0.86,
  },
};

describe("RatesResponse (the rates service's reply)", () => {
  it("accepts a real reply", () => {
    assert.equal(RatesResponse.safeParse(sample).success, true);
  });

  it("rejects a failed or incomplete reply", () => {
    assert.equal(
      RatesResponse.safeParse({ ...sample, result: "error" }).success,
      false,
    );
    const { AED: _aed, ...noAed } = sample.rates;
    void _aed;
    assert.equal(
      RatesResponse.safeParse({ ...sample, rates: noAed }).success,
      false,
    );
    assert.equal(
      RatesResponse.safeParse({
        ...sample,
        rates: { ...sample.rates, INR: -1 },
      }).success,
      false,
    );
  });

  it("keeps only our 10 currencies, with an ISO update time", () => {
    const rates = toRates(RatesResponse.parse(sample));
    assert.equal(Object.keys(rates.rates).length, 10);
    assert.equal("CHF" in rates.rates, false);
    assert.match(rates.updated, /^\d{4}-\d\d-\d\dT/);
  });
});

describe("convert", () => {
  const { rates } = toRates(RatesResponse.parse(sample));

  it("leaves an amount alone in the same currency", () => {
    assert.equal(convert(250, "EUR", "EUR", rates), 250);
  });

  it("converts from and to the base currency", () => {
    assert.equal(convert(100, "USD", "INR", rates), 9255.053);
    assert.ok(Math.abs(convert(9255.053, "INR", "USD", rates) - 100) < 1e-9);
  });

  it("converts between two other currencies via USD", () => {
    const yen = convert(100, "EUR", "JPY", rates);
    assert.ok(Math.abs(yen - (100 / 0.926458) * 161.323582) < 1e-9);
  });

  it("gives NaN for a missing or broken amount", () => {
    assert.ok(Number.isNaN(convert(undefined, "USD", "EUR", rates)));
    assert.ok(Number.isNaN(convert(Number.NaN, "USD", "EUR", rates)));
  });
});
