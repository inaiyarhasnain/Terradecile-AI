import { TerritoryViews } from "./territories/Network";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

import "./style.css";
import {
  LayoutDashboard,
  Map,
  Users,
  Contact,
  CalendarDays,
  ChartNoAxesCombined,
  Trophy,
  History,
  PanelLeft,
  ChevronRight,
  Search,
  Bell,
  Download,
  Globe2,
  Sparkles,
  ArrowRight,
  X,
  Send,
  Check,
  MapPin,
  ChevronDown,
  Wallet,
  Pill,
  FilePlus2,
  Repeat2,
  ChevronsUpDown,
  CircleHelp,
  ArrowUpRight,
} from "lucide-react";
import { MapPanel, Trend, Stat, num, short } from "./Charts";
import { aggregate, request, download } from "./data";
const pages = [
  "Overview",
  "Territories",
  "Field force",
  "HCPs & HCOs",
  "Call planning",
  "Sales analytics",
  "Incentives",
  "Activity log",
];
const icons = [
  LayoutDashboard,
  Map,
  Users,
  Contact,
  CalendarDays,
  ChartNoAxesCombined,
  Trophy,
  History,
];
const labels = [
  "Total sales",
  "Total prescriptions",
  "New prescriptions",
  "Refill prescriptions",
];
const color = ["#2563eb", "#8055ed", "#079f86", "#ed8c21"];
const measures = ["sales", "trx", "nrx", "refills"];
const initials = (name) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("");
const dollars = (v) => "$" + num(v);
import { Portal } from "./Portal";
import { Theme } from "./Theme";
import "./market.css";
import "./experience.css";
import "./cosmic.css";
async function getWorkspace() {
  const [base, sales] = await Promise.all([
    request("workspace?split=true"),
    request("sales"),
  ]);
  return { ...base, sales };
}
const events = {
  "user.registered": "A member joined the workspace",
  "calls.updated": "Call plan updated",
  "doctor.visit.requested": "A representative requested a visit",
  "doctor.visit.closed": "Visit request closed",
  "doctor.visit.responded": "A doctor responded to a visit",
  "account.aligned": "Account alignment changed",
  "territory.assigned": "Territory assignment updated",
  "subscription.updated": "Subscription status updated",
};
function EventFeed() {
  const [items, set] = useState(null);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      request("notifications")
        .then((data) => {
          if (active) set(data);
        })
        .catch(() => {
          if (active) set(false);
        });
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <section className="eventFeed">
      <h3>Workspace updates</h3>
      {items === false ? (
        <p>Updates unavailable. Retrying shortly.</p>
      ) : !items ? (
        <p>Loading updates…</p>
      ) : items.length === 0 ? (
        <p>No recent events.</p>
      ) : (
        items.map((item) => (
          <div key={item.id}>
            {events[item.kind] || "Workspace changed"}
            <small>{new Date(item.created_at).toLocaleString()}</small>
          </div>
        ))
      )}
    </section>
  );
}
function App({ user }) {
  const [data, load] = useState(),
    [error, fail] = useState("");
  useEffect(() => {
    getWorkspace()
      .then(load)
      .catch((e) => fail(e.message));
  }, []);
  if (!data || new Set(data.sales.map((s) => s.period)).size < 24)
    return (
      <div className="center">
        <img width="50" src="/logo.svg?v=td2" alt="TerraDecile" />
        {error ||
          (data
            ? "Load territories and 24 months of sales to enable period comparisons."
            : "Loading TerraDecile…")}
      </div>
    );
  return <Dashboard data={data} load={load} user={user} />;
}
function Dashboard({ data, load, user }) {
  const [page, P] = useState(0),
    [modal, M] = useState(""),
    [region, R] = useState("All regions"),
    [months, D] = useState(12),
    [collapsed, C] = useState(false),
    [filter, F] = useState(""),
    [sort, S] = useState(["sales", -1]),
    [toast, T] = useState(""),
    [query, Q] = useState(""),
    [busy, B] = useState(false),
    [messages, H] = useState([]),
    [draft, A] = useState({}),
    [priority, Y] = useState(false),
    [selected, U] = useState([]),
    [err, E] = useState(""),
    [budget, G] = useState(500);
  const end = useRef();
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, modal]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") M("");
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        M("Search");
        Q("");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => T(""), 3000);
      return () => clearTimeout(id);
    }
  }, [toast]);
  useEffect(() => E(""), [modal]);
  const { rows, series, dates, prior, accounts } = React.useMemo(
    () => aggregate(data, region, months),
    [data, region, months],
  );
  const total = (list, k) => list.reduce((v, x) => v + x[k], 0);
  const name = (id) =>
    data.territories.find((t) => t.id === id)?.name || "Unassigned";
  const gaps = rows.filter((t) => t.rep === "Unassigned");
  const plan = accounts
    .filter(
      (c) =>
        c.kind === "HCP" &&
        c.decile >= 9 &&
        !c.planned &&
        rows.some((t) => t.id === c.territory_id && t.rep !== "Unassigned"),
    )
    .slice(0, 10);
  const match = (x, q) =>
    String(x).toLowerCase().includes(q.toLowerCase().trim());
  function goto(p) {
    P(p);
    M("");
    F("");
    Y(false);
    if (innerWidth < 900) C(false);
    window.scrollTo(0, 0);
  }
  function open(t) {
    A({ ...t });
    M("Territory alignment");
  }
  async function save(path, body, method = "PUT") {
    B(true);
    E("");
    try {
      await request(path, body, data.token, method);
      load(await getWorkspace());
      M("");
      T("Changes saved to the activity log");
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  function review() {
    U(plan);
    M("Review call plan");
  }
  const chat = () => {
    M("Terra AI");
    Q("");
  };
  async function ask(message) {
    if (busy || !message.trim()) return;
    Q("");
    B(true);
    H((m) => [...m, { user: true, text: message }]);
    try {
      const shortcut = new globalThis.Map([
        ["Show top territories", "TOP"],
        ["Find coverage gaps", "GAPS"],
        ["Plan priority calls", "PLAN"],
        ["Summarize sales", "SUMMARY"],
      ]);
      const intent =
        shortcut.get(message) ??
        (await request("assistant", { message }, data.token)).intent;
      const t = [...rows]
        .sort((a, b) => b.name.length - a.name.length)
        .find((t) => match(message, t.name) || match(message, t.id));
      const scope = t ? [t] : rows;
      const [text, action] = {
        SUMMARY: [
          (t?.name || region) +
            " · " +
            months +
            " months\n" +
            dollars(total(scope, "sales")) +
            " in sales from retail and non-retail channels. " +
            num(total(scope, "trx")) +
            " total Rx, including " +
            num(total(scope, "nrx")) +
            " new prescriptions.",
          "Sales analytics",
        ],
        TOP: [
          "Top territories by sales\n" +
            rows
              .slice(0, 5)
              .map((x, i) => i + 1 + ". " + x.name + "   " + dollars(x.sales))
              .join("\n"),
          "Territories",
        ],
        PLAN: [
          plan.length
            ? "I found " +
              plan.length +
              " available HCPs in deciles 9–10 with assigned reps. Review the highest potential accounts before adding them to the call plan."
            : "There are no more eligible priority calls in this region.",
          plan.length ? "Review calls" : "Call planning",
        ],
        ALIGN: [
          t
            ? "Review the current assignment for " +
              t.name +
              " and edit the rep, product or ZIP."
            : "Select a territory to update its assignment.",
          t ? "Edit " + t.name : "Territories",
        ],
        GAPS: [
          gaps.length
            ? gaps.length +
              " territories need a rep.\n" +
              gaps.map((x) => x.name).join(", ")
            : "Every territory in this selection has a rep.",
          gaps.length ? "Show vacancies" : "Field force",
        ],
        DECILE: [
          "Accounts are ranked by potential in ten equal groups. Decile 10 is the top 10%. The call planner prioritizes deciles 9 and 10.",
          "HCPs & HCOs",
        ],
        INCENTIVES: [
          "Estimated performance payout at $500 per month at target is " +
            dollars(total(scope, "payout")) +
            ". Unstaffed territories are excluded.",
          "Incentives",
        ],
        HELP: [
          "I can summarize sales, rank territories, find staffing gaps, explain deciles or prepare calls. Try “Edit California” to review an alignment.",
        ],
      }[intent];
      H((m) => [...m, { text, action, id: t?.id }]);
    } catch (e) {
      H((m) => [...m, { text: e.message }]);
    } finally {
      B(false);
    }
  }
  function action(a, id) {
    if (a === "Review calls") return review();
    if (a.startsWith("Edit "))
      return open(data.territories.find((t) => t.id === id));
    if (a === "Show vacancies") {
      goto(2);
      F("Unassigned");
      return;
    }
    goto(pages.indexOf(a));
  }
  const customers = page === 3 || page === 4;
  const list = customers
    ? accounts.filter(
        (c) =>
          (page === 3 || c.planned) &&
          (!priority || c.decile >= 9) &&
          match([c.name, c.kind, c.zip, name(c.territory_id)], filter),
      )
    : page === 7
      ? data.history.filter((h) => match(h.detail, filter))
      : rows
          .filter((x) =>
            match(
              [x.name, x.id, x.rep, x.region, x.brand, x.zip, x.division],
              filter,
            ),
          )
          .sort(
            (a, b) =>
              sort[1] *
              (typeof a[sort[0]] === "string"
                ? a[sort[0]].localeCompare(b[sort[0]])
                : a[sort[0]] - b[sort[0]]),
          );
  const columns =
    page === 1
      ? ["name", "region", "division", "zip", "brand", "rep"]
      : page === 2
        ? ["rep", "name", "region", "brand", "effective"]
        : page === 5
          ? [
              "name",
              "retail",
              "institutional",
              "nrx",
              "refills",
              "trx",
              "sales",
            ]
          : page === 6
            ? ["name", "rep", "goal", "sales", "attain", "payout"]
            : ["name", "rep", "sales", "trx", "attain"];
  const titles = {
    name: "Territory",
    rep: "Representative",
    region: "Region",
    division: "Division",
    zip: "ZIP code",
    brand: "Brand",
    sales: "Total sales",
    trx: "Total Rx",
    nrx: "New Rx",
    refills: "Refills",
    attain: "Goal attainment",
    retail: "Retail",
    institutional: "Non-retail",
    effective: "Effective date",
    payout: "Est. payout",
    goal: "Period goal",
  };
  function cell(t, k) {
    const v = t[k];
    if (k === "name") return <b>{v}</b>;
    if (k === "rep")
      return v === "Unassigned" ? (
        <b className="vacant">{v}</b>
      ) : (
        <span className="flex">
          <span className={"avatar c" + (t.id.slice(-1) % 4)}>
            {initials(v)}
          </span>
          {v}
        </span>
      );
    if (k === "attain")
      return (
        <span className="flex">
          <em>
            <i
              style={{
                width: Math.min(100, v) + "%",
                background: v >= 100 ? "#13b390" : "#3276ee",
              }}
            />
          </em>
          {v.toFixed(1)}%
        </span>
      );
    if (k === "goal") return dollars(v * months);
    if (k === "payout") return dollars((v * budget) / 500);
    if (["sales", "retail", "institutional"].includes(k)) return dollars(v);
    return typeof v === "number" ? num(v) : v;
  }
  const period = dates[0]?.slice(0, 7) + " – " + dates.at(-1)?.slice(0, 7);
  const stats = (
    <div className="stats">
      {measures.map((k, i) => {
        let v = total(series, k),
          prev = total(prior, k);
        return (
          <Stat
            key={k}
            id={k}
            icon={[Wallet, Pill, FilePlus2, Repeat2][i]}
            title={labels[i]}
            color={color[i]}
            value={(i ? "" : "$") + short(v)}
            values={series.map((x) => x[k])}
            delta={prev ? ((v - prev) * 100) / prev : 0}
          />
        );
      })}
    </div>
  );
  const map = (
    <MapPanel rows={rows} open={open} expand={() => M("Territory map")} />
  );
  const trend = <Trend series={series} dates={dates} prior={prior} />;
  const input = (
    <label className="search">
      <Search />
      <input
        placeholder="Filter results…"
        value={filter}
        onChange={(e) => F(e.target.value)}
      />
    </label>
  );
  const customer = (c) => {
    A(c);
    M("Account alignment");
  };
  return (
    <div className={collapsed ? "app toggle" : "app"}>
      <aside>
        <div className="brand">
          <img src="/logo.svg?v=td2" alt="" />
          TerraDecile
        </div>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <React.Fragment key={p}>
                {[0, 1, 5, 7].includes(i) && (
                  <small>
                    {
                      {
                        0: "Workspace",
                        1: "Alignment",
                        5: "Performance",
                        7: "System",
                      }[i]
                    }
                  </small>
                )}
                <button
                  className={page === i ? "active" : ""}
                  onClick={() => goto(i)}
                >
                  <Icon />
                  {p}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="asideBottom">
          <a href="#account" rel="noreferrer" className="profile">
            <span className="avatar">{initials(user.name)}</span>
            <div>
              {user.name.slice(0, 16)}
              <small>{user.role}</small>
            </div>
            <ArrowUpRight />
          </a>
        </div>
      </aside>
      {collapsed && <div className="navshade" onClick={() => C(false)} />}
      <main>
        <header>
          <button
            className="icon"
            title="Toggle sidebar"
            onClick={() => C(!collapsed)}
          >
            <PanelLeft />
          </button>
          <span className="crumb">
            Workspace <ChevronRight />
          </span>
          <b>{pages[page]}</b>
          {data.demo && <small className="demo">Sample data</small>}
          <div className="spacer" />
          <Theme />
          <a className="link" href="#account">
            Account
          </a>
          <button
            className="search"
            onClick={() => {
              Q("");
              M("Search");
            }}
          >
            <Search />
            Search anything… <kbd>Ctrl K</kbd>
          </button>
          <button
            className="icon bell"
            title="Notifications"
            onClick={() => M("Notifications")}
          >
            <Bell />
            {gaps.length > 0 && <i />}
          </button>
          <button
            className="icon help"
            title="Help"
            onClick={() => M("About TerraDecile")}
          >
            <CircleHelp />
          </button>
        </header>
        <article key={page}>
          <div className="heading line">
            <h1>{page === 0 ? "Commercial overview" : pages[page]}</h1>
            <div className="controls flex">
              {page !== 7 && (
                <>
                  <label className="picker">
                    <Globe2 />
                    {region}
                    <ChevronDown />
                    <select
                      aria-label="Region"
                      value={region}
                      onChange={(e) => R(e.target.value)}
                    >
                      {[
                        "All regions",
                        ...new Set(data.territories.map((t) => t.region)),
                      ].map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label className="picker" title={period}>
                    <CalendarDays />
                    Last {months} months
                    <ChevronDown />
                    <select
                      aria-label="Reporting period"
                      value={months}
                      onChange={(e) => D(+e.target.value)}
                    >
                      {[12, 6, 3].map((n) => (
                        <option key={n} value={n}>
                          Last {n} months
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <button
                className="primary"
                disabled={!list.length}
                onClick={() =>
                  download(
                    customers || page === 7
                      ? list
                      : list.map((t) => ({
                          ...t,
                          period,
                          goal: t.goal * months,
                          payout:
                            (t.payout * (page === 6 ? budget : 500)) / 500,
                        })),
                    pages[page],
                  )
                }
              >
                <Download />
                Export
              </button>
            </div>
          </div>
          {(page === 0 || page === 5) && (
            <>
              {stats}
              <div className="charts">
                {page === 0 ? map : trend}
                {page === 0 ? (
                  trend
                ) : (
                  <section className="panel channel">
                    <h3>Sales channels</h3>
                    {["retail", "institutional"].map((k, i) => (
                      <div key={k}>
                        <div className="line">
                          {i ? "Non-retail" : "Retail"}
                          <b>{dollars(total(series, k))}</b>
                        </div>
                        <em>
                          <i
                            style={{
                              width:
                                (total(series, k) * 100) /
                                  Math.max(1, total(series, "sales")) +
                                "%",
                            }}
                          />
                        </em>
                      </div>
                    ))}
                    <p>
                      {period} · {region}
                    </p>
                  </section>
                )}
              </div>
            </>
          )}
          {page === 1 && (
            <TerritoryViews
              rows={rows}
              accounts={accounts}
              open={open}
              period={period}
            >
              {map}
            </TerritoryViews>
          )}
          {page === 6 && (
            <section className="panel note">
              <h3>Performance to pay</h3>
              <p>
                Monthly target bonus × months × attainment, capped at 150%.
                Vacant territories receive $0. Estimates only.
              </p>
              <label>
                Monthly target bonus ($){" "}
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={budget}
                  onChange={(e) =>
                    G(Math.max(0, Math.min(100000, +e.target.value)))
                  }
                />
              </label>
            </section>
          )}
          <section className="panel table">
            <div className="line">
              <h3>
                {page === 0
                  ? "Territory performance"
                  : customers
                    ? page === 3
                      ? "Account directory"
                      : "Planned calls"
                    : page === 7
                      ? "Recent changes"
                      : page === 2
                        ? "Rep assignments"
                        : page === 6
                          ? "Payout estimates"
                          : "Territory details"}
              </h3>
              {page === 0 ? (
                <button className="link" onClick={() => goto(1)}>
                  View all territories <ArrowRight />
                </button>
              ) : (
                <div className="flex">
                  {input}
                  {page === 3 && (
                    <button
                      className={priority ? "primary" : "border"}
                      onClick={() => Y(!priority)}
                    >
                      Deciles 9–10
                    </button>
                  )}
                  {page === 4 && (
                    <button className="primary" onClick={review}>
                      <Sparkles />
                      Plan priority calls
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {(customers
                      ? [
                          "Account",
                          "Type",
                          "Territory",
                          "Alignment",
                          "Decile",
                          "Call plan",
                        ]
                      : page === 7
                        ? ["When", "Planner", "Change"]
                        : columns
                    ).map((k) => (
                      <th key={k}>
                        {titles[k] ? (
                          <button
                            onClick={() => S([k, sort[0] === k ? -sort[1] : 1])}
                          >
                            {titles[k]}
                            <ChevronsUpDown />
                          </button>
                        ) : (
                          k
                        )}
                      </th>
                    ))}
                    {!customers && page !== 7 && <th />}
                  </tr>
                </thead>
                <tbody>
                  {list.slice(0, page === 0 ? 5 : undefined).map((x) =>
                    page === 7 ? (
                      <tr key={x.id}>
                        <td>{new Date(x.happened).toLocaleString()}</td>
                        <td>{x.actor}</td>
                        <td className="wrap">{x.detail}</td>
                      </tr>
                    ) : customers ? (
                      <tr key={x.id}>
                        <td>
                          <button className="link" onClick={() => customer(x)}>
                            {x.name}
                          </button>
                        </td>
                        <td>{x.kind}</td>
                        <td>{name(x.territory_id)}</td>
                        <td>{x.direct ? "Direct" : x.zip}</td>
                        <td>{x.decile}</td>
                        <td>
                          {x.planned && <small>{x.response} </small>}
                          <button
                            className="border"
                            disabled={busy}
                            onClick={() =>
                              save(
                                "calls",
                                { ids: [x.id], planned: !x.planned },
                                "POST",
                              )
                            }
                          >
                            {x.planned ? "Remove" : "+ Add call"}
                          </button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={x.id} onClick={() => open(x)}>
                        {columns.map((k) => (
                          <td key={k}>{cell(x, k)}</td>
                        ))}
                        <td>
                          <button className="icon" title={"Edit " + x.name}>
                            <ChevronRight />
                          </button>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
            {!list.length && (
              <p className="empty">
                {page === 4
                  ? "No matching calls. Add HCPs from the directory or plan priority calls."
                  : page === 7
                    ? "No matching changes yet."
                    : "No results for this filter."}
              </p>
            )}
          </section>
          <footer>
            {period} · {rows.length} territories{" "}
            <a href="https://inaiyarhasnain.me">Naiyar Hasnain ↗</a>
          </footer>
        </article>
      </main>
      {!modal && (
        <div className="guide">
          <button
            className="floatBot"
            aria-label="Open workspace chatbot"
            onClick={chat}
          >
            <Sparkles />
            <span>Ask Terra AI</span>
          </button>
        </div>
      )}
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => e.target === e.currentTarget && M("")}
        >
          <section
            className={"drawer " + (modal === "Territory map" ? "wide" : "")}
            role="dialog"
            aria-label={modal}
            aria-modal="true"
          >
            <div className="line">
              <h2>
                {modal === "Terra AI" && <Sparkles />}
                {modal}
              </h2>
              <button className="icon" title="Close" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {modal === "Search" && (
              <>
                <input
                  autoFocus
                  placeholder="Territory, rep, ZIP, brand or account"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                {data.territories
                  .filter((t) =>
                    match([t.name, t.rep, t.id, t.zip, t.brand], query),
                  )
                  .map((t) => (
                    <button
                      className="result"
                      key={t.id}
                      onClick={() => open(t)}
                    >
                      <MapPin />
                      {t.name}
                      <small>{t.rep}</small>
                    </button>
                  ))}
                {query &&
                  data.customers
                    .filter((c) => match(c.name, query))
                    .map((c) => (
                      <button
                        key={c.id}
                        className="result"
                        onClick={() => customer(c)}
                      >
                        {c.name}
                        <small>{name(c.territory_id)}</small>
                      </button>
                    ))}
                {query &&
                  !data.territories.some((t) =>
                    match([t.name, t.rep, t.id, t.zip, t.brand], query),
                  ) &&
                  !data.customers.some((c) => match(c.name, query)) && (
                    <p>No matches found.</p>
                  )}
              </>
            )}
            {modal === "About TerraDecile" && (
              <>
                <h3>Commercial operations</h3>
                <p>
                  Click a state to manage its rep, ZIP and brand. Account
                  assignments follow ZIP codes unless a direct override is set.
                  Open HCPs & HCOs to change one.
                </p>
                <p>
                  Reporting period ends {dates.at(-1)?.slice(0, 7)}. Total Rx
                  includes new and refill prescriptions. Map colors show equal
                  intervals from zero to the highest visible value.
                </p>
                <p>
                  Use commercial data only. Keep patient information out of this
                  workspace.
                </p>
                <a href="https://inaiyarhasnain.me">
                  Built by Naiyar Hasnain ↗
                </a>
              </>
            )}
            {modal === "Notifications" && (
              <>
                <p>
                  {gaps.length} territories without an assigned rep · {region}
                </p>
                {gaps.map((t) => (
                  <button className="result" key={t.id} onClick={() => open(t)}>
                    {t.name}
                    <span>Assign rep →</span>
                  </button>
                ))}
                <button className="result" onClick={() => goto(4)}>
                  {accounts.filter((c) => c.planned).length} planned calls{" "}
                  <ChevronRight />
                </button>
                <EventFeed />
              </>
            )}
            {modal === "Territory map" && map}
            {modal === "Territory alignment" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const { rep, brand, zip, revision } = draft;
                  save("territories/" + draft.id, {
                    rep,
                    brand,
                    zip,
                    revision,
                  });
                }}
              >
                <h3>
                  {draft.name} · {draft.id}
                </h3>
                <p>
                  USA › {draft.region} › {draft.division} › {draft.name}
                </p>
                <p>Effective since {draft.effective}</p>
                {["rep", "brand", "zip"].map((k) => (
                  <label key={k}>
                    {titles[k]}
                    <input
                      value={draft[k]}
                      maxLength={k === "zip" ? 5 : k === "rep" ? 80 : 60}
                      pattern={k === "zip" ? "[0-9]{5}" : undefined}
                      required
                      onChange={(e) => A({ ...draft, [k]: e.target.value })}
                    />
                  </label>
                ))}
                <p>
                  Saving takes effect today. Changing a ZIP can leave accounts
                  unassigned. Direct assignments stay in place.
                </p>
                <button className="primary" disabled={busy}>
                  <Check />
                  Save alignment
                </button>
              </form>
            )}
            {modal === "Account alignment" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save("customers/" + draft.id, {
                    direct: draft.direct || null,
                  });
                }}
              >
                <h3>{draft.name}</h3>
                <p>
                  {draft.kind} #{draft.id} · ZIP {draft.zip} · Decile{" "}
                  {draft.decile}
                </p>
                <label>
                  Territory override
                  <select
                    value={draft.direct || ""}
                    onChange={(e) => A({ ...draft, direct: e.target.value })}
                  >
                    <option value="">Follow ZIP code</option>
                    {data.territories.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="primary" disabled={busy}>
                  Save assignment
                </button>
              </form>
            )}
            {modal === "Review call plan" && (
              <>
                <p>
                  {plan.length
                    ? "Select priority HCPs to add. The list includes up to 10 unplanned accounts in deciles 9 and 10 with assigned reps."
                    : "No eligible priority calls remain in this region."}
                </p>
                {plan.map((c) => (
                  <label className="result" key={c.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(c)}
                      onChange={(e) =>
                        U(
                          e.target.checked
                            ? [...selected, c]
                            : selected.filter((x) => x !== c),
                        )
                      }
                    />
                    {c.name}
                    <small>{name(c.territory_id)}</small>
                  </label>
                ))}
                <button
                  className="primary"
                  disabled={!selected.length || busy}
                  onClick={() =>
                    save(
                      "calls",
                      { ids: selected.map((c) => c.id), planned: true },
                      "POST",
                    )
                  }
                >
                  Confirm {selected.length} calls
                </button>
              </>
            )}
            {modal === "Terra AI" && (
              <>
                <small>
                  {data.ai
                    ? "AI enabled · Messages sent to OpenAI"
                    : "Local commands"}{" "}
                  · No patient information
                </small>
                <div className="conversation">
                  <h3>How can I help, {user.name.split(" ")[0]}?</h3>
                  <p>
                    {region} · {period}
                  </p>
                  {[
                    "Show top territories",
                    "Find coverage gaps",
                    "Plan priority calls",
                    "Summarize sales",
                  ].map((s) => (
                    <button className="suggest" key={s} onClick={() => ask(s)}>
                      {s}
                      <ArrowRight />
                    </button>
                  ))}
                  {messages.map((m, i) => (
                    <div key={i} className={m.user ? "bubble user" : "bubble"}>
                      {m.text}
                      {m.action && (
                        <button
                          className="link"
                          onClick={() => action(m.action, m.id)}
                        >
                          {m.action}
                          <ArrowRight />
                        </button>
                      )}
                    </div>
                  ))}
                  {busy && <p>Working…</p>}
                  <div ref={end} />
                </div>
                <form
                  className="flex"
                  onSubmit={(e) => {
                    e.preventDefault();
                    ask(query);
                  }}
                >
                  <input
                    autoFocus
                    value={query}
                    maxLength={500}
                    onChange={(e) => Q(e.target.value)}
                    placeholder="Ask about your territories…"
                  />
                  <button disabled={busy} className="primary" title="Send">
                    <Send />
                  </button>
                </form>
              </>
            )}
            {err && <p role="alert">{err}</p>}
          </section>
        </div>
      )}
      {(toast || (!modal && err)) && (
        <div
          className="toast"
          onClick={() => {
            T("");
            E("");
          }}
        >
          {err || toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Portal Dashboard={App} />);
