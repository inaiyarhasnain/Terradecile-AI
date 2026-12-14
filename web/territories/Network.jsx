import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Globe2,
  Map as MapIcon,
  ChevronDown,
} from "lucide-react";
import { makeEarth } from "./earth";
import example from "./sample.json";
import "./network.css";

const format = (n) => n.toLocaleString("en-US");
export function Network({
  rows = example,
  accounts,
  open,
  period = "Jan – Dec 2026",
  start,
}) {
  const ref = useRef(),
    engine = useRef();
  const [id, select] = useState(rows[0]?.id);
  const [run, play] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const row = rows.find((x) => x.id === id) || rows[0];
  const index = rows.indexOf(row);
  const hcps = accounts?.filter(
    (a) => a.territory_id === row?.id && a.kind === "HCP",
  );
  useEffect(() => {
    if (!ref.current) return;
    const globe = makeEarth(ref.current, (item, stop) => {
      select(item.id);
      if (stop) play(false);
    });
    engine.current = globe;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function change() {
      if (reduce.matches) play(false);
    }
    reduce.addEventListener("change", change);
    return () => {
      globe.destroy();
      reduce.removeEventListener("change", change);
    };
  }, [!!row]);
  useEffect(() => {
    engine.current?.update(rows, row?.id, run);
  }, [rows, row?.id, run]);
  function pick(value) {
    play(false);
    select(value);
    if (value === row.id) engine.current.center();
  }
  function step(by) {
    pick(rows[(index + by + rows.length) % rows.length].id);
  }
  if (!row) return <p>No territories match this region.</p>;
  return (
    <div className="network">
      <div className="earth">
        <canvas
          ref={ref}
          aria-label="Rotating territory comparison. Drag to rotate or use the territory selector."
        />
        <div className="earthbar">
          <b>
            <Globe2 />
            {rows.length} territories
          </b>
          <button
            title="Center selected territory"
            onClick={() => engine.current.center()}
          >
            <LocateFixed />
          </button>
          <button
            title={run ? "Pause rotation" : "Play rotation"}
            onClick={() => play(!run)}
          >
            {run ? <Pause /> : <Play />}
          </button>
        </div>
        <div className="earthkey">
          <span />
          Staffed
          <span />
          Vacant
        </div>
      </div>
      <div className="readout">
        <div className="networkLabel">
          {start ? "Sample data" : "Reporting period"} · {period}
        </div>
        <div className="choose">
          <label>
            {row.name}
            <ChevronDown />
            <select
              aria-label="Explore territory"
              value={row.id}
              onChange={(e) => pick(e.target.value)}
            >
              {[...rows]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </label>
          <button title="Previous territory" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <button title="Next territory" onClick={() => step(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="netInfo" key={row.id}>
          <div>
            {row.region} · ZIP {row.zip} · {row.brand}
          </div>
          <div className="netStats">
            {[
              ["HCPs", hcps?.length ?? row.hcps],
              ["Total Rx", row.trx],
              ["New Rx", row.nrx],
            ].map(([name, value]) => (
              <div key={name}>
                <small>{name}</small>
                <strong>{format(value)}</strong>
              </div>
            ))}
          </div>
          <div className="netRep">
            <span>
              {row.rep
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <small>Representative</small>
              <b>{row.rep}</b>
            </div>
            {open && (
              <button className="editTer" onClick={() => open(row)}>
                Edit alignment <ArrowRight />
              </button>
            )}
          </div>
        </div>
        <div className="netNote">
          Arcs compare the selected territory with sales leaders in this view.
        </div>
        {start && (
          <a className="netLink" href={start}>
            {start === "#trial" ? "Start free trial" : "Open workspace"}{" "}
            <ArrowRight />
          </a>
        )}
      </div>
    </div>
  );
}
export function TerritoryViews({ rows, accounts, open, period, children }) {
  const [flat, change] = useState(false);
  return (
    <div className="fullmap">
      <div className="viewTabs">
        <button aria-pressed={!flat} onClick={() => change(false)}>
          <Globe2 />
          Network
        </button>
        <button aria-pressed={flat} onClick={() => change(true)}>
          <MapIcon />
          State map
        </button>
      </div>
      {flat ? (
        children
      ) : (
        <Network rows={rows} accounts={accounts} open={open} period={period} />
      )}
    </div>
  );
}
