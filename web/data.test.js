import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregate } from "./data.js";
const data = {
  territories: [
    { id: "a", region: "West", goal: 100, rep: "Elena" },
    { id: "b", region: "East", goal: 20, rep: "Unassigned" },
  ],
  customers: [
    { territory_id: "a" },
    { territory_id: "b" },
    { territory_id: null },
  ],
  sales: Array.from({ length: 24 }, (_, i) =>
    new Date(Date.UTC(2025, i, 1)).toISOString().slice(0, 10),
  ).flatMap((period, i) =>
    ["a", "b"].map((territory_id) => ({
      territory_id,
      period,
      nrx: 4,
      refills: 8,
      retail: i < 12 ? 20 : 165,
      institutional: 35,
    })),
  ),
};
test("monthly channels and Rx reconcile, including prior year", () => {
  const { series, prior, rows, accounts } = aggregate(data, "West", 12);
  assert.equal(prior[0].sales, 55);
  assert.equal(series[0].sales, 200);
  assert.equal(rows[0].trx, 144);
  assert.equal(rows[0].attain, 200);
  assert.equal(rows[0].payout, 9000);
  assert.equal(accounts.length, 1);
});
test("vacancies earn zero, national directory retains unassigned accounts", () => {
  const { rows, dates, accounts } = aggregate(data, "All regions", 3);
  assert.equal(rows.find((r) => r.id === "b").payout, 0);
  assert.equal(accounts.length, 3);
  assert.deepEqual(dates, ["2026-10-01", "2026-11-01", "2026-12-01"]);
});
