export function aggregate(data, region, months) {
  const dates = [...new Set(data.sales.map((s) => s.period))].slice(
    -months * 2,
  );
  const territories = data.territories.filter(
    (t) => region === "All regions" || t.region === region,
  );
  const ids = new Set(territories.map((t) => t.id));
  const sales = data.sales.filter(
    (s) => ids.has(s.territory_id) && dates.includes(s.period),
  );
  function sum(list) {
    const add = (k) => list.reduce((a, b) => a + b[k], 0);
    const retail = add("retail"),
      institutional = add("institutional"),
      nrx = add("nrx"),
      refills = add("refills");
    return {
      retail,
      institutional,
      sales: retail + institutional,
      nrx,
      refills,
      trx: nrx + refills,
    };
  }
  const totals = dates.map((d) => sum(sales.filter((s) => s.period === d)));
  const rows = territories
    .map((t) => {
      const stats = sum(
        sales.filter(
          (s) => s.territory_id === t.id && s.period >= dates[months],
        ),
      );
      const attain = (stats.sales / (t.goal * months)) * 100;
      return {
        ...t,
        ...stats,
        attain,
        payout:
          t.rep === "Unassigned"
            ? 0
            : Math.min(1.5, attain / 100) * 500 * months,
      };
    })
    .sort((a, b) => b.sales - a.sales);
  return {
    rows,
    dates: dates.slice(months),
    series: totals.slice(months),
    prior: totals.slice(0, months),
    accounts: data.customers.filter(
      (c) => ids.has(c.territory_id) || region === "All regions",
    ),
  };
}
export async function request(path, body, token, method = "POST") {
  const response = await fetch(
    "/api/" + path,
    body
      ? {
          method,
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": token,
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  if ([401, 402, 403].includes(response.status)) {
    location.hash = "account";
    location.reload();
  }
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "ZIP already assigned or record changed. Refresh and check the assignment."
        : response.status === 400
          ? "Check the fields and try again."
          : "Request failed. Refresh and try again.",
    );
  const text = await response.text();
  return text && JSON.parse(text);
}
export function download(rows, name) {
  const quote = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const blob = new Blob(
    [
      [Object.keys(rows[0]), ...rows.map((r) => Object.values(r))]
        .map((r) => r.map(quote).join(","))
        .join("\r\n"),
    ],
    { type: "text/csv" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "TerraDecile-" + name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
