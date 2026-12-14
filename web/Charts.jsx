import React, { useState } from "react";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import states from "us-atlas/states-10m.json";
import { Plus, Minus, Maximize2, TrendingUp, TrendingDown } from "lucide-react";
const usa = feature(states, states.objects.states);
const draw = geoPath(
  geoAlbersUsa().fitExtent(
    [
      [6, 5],
      [604, 365],
    ],
    usa,
  ),
);
const shapes = usa.features
  .map((f) => [f.properties.name, draw(f)])
  .filter((x) => x[1]);
const colors = ["#c6f2eb", "#84dcd2", "#39b6b0", "#13858a", "#06566b"];
export const num = (n) => Math.round(n).toLocaleString("en-US");
export const short = (n) =>
  n >= 1e6
    ? (n / 1e6).toFixed(2) + "M"
    : n >= 1000
      ? +(n / 1000).toFixed(1) + "K"
      : num(n);
export function MapPanel({ rows, open, expand }) {
  const [zoom, setZoom] = useState(1),
    [metric, set] = useState("sales"),
    [hover, h] = useState(null),
    [pos, move] = useState([0, 0]);
  const max = Math.max(1, ...rows.map((x) => x[metric]));
  return (
    <section className="map panel">
      <div className="line">
        <h3>Territory map</h3>
        <div className="flex">
          <select
            aria-label="Map measure"
            value={metric}
            onChange={(e) => set(e.target.value)}
          >
            <option value="sales">Total sales</option>
            <option value="trx">Total Rx</option>
            <option value="attain">Attainment</option>
          </select>
          <button className="icon border" title="Expand map" onClick={expand}>
            <Maximize2 />
          </button>
        </div>
      </div>
      <div className="mapview" onMouseLeave={() => h(null)}>
        <svg
          viewBox="0 0 610 370"
          style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
        >
          {shapes.map(([name, path]) => {
            const t = rows.find((x) => x.name === name);
            return (
              <path
                key={name}
                d={path}
                fill={
                  t
                    ? colors[Math.min(4, Math.floor((5 * t[metric]) / max))]
                    : "#e7edf6"
                }
                stroke="white"
                strokeWidth="1.35"
                onMouseMove={(e) => {
                  h(t);
                  move([e.clientX, e.clientY]);
                }}
                onClick={() => t && open(t)}
              >
                <title>{name}</title>
              </path>
            );
          })}
        </svg>
      </div>
      {hover && (
        <div
          className="tip"
          style={{
            position: "fixed",
            left: Math.min(innerWidth - 170, pos[0] + 12),
            top: pos[1] - 60,
          }}
        >
          {hover.name}
          <br />
          {metric === "sales" ? "$" : ""}
          {num(hover[metric])}
          {metric === "attain" ? "%" : ""}
        </div>
      )}
      <div className="zoom">
        <button
          title="Zoom in"
          onClick={() => setZoom(Math.min(3, zoom + 0.5))}
        >
          <Plus />
        </button>
        <button
          title="Zoom out"
          onClick={() => setZoom(Math.max(1, zoom - 0.5))}
        >
          <Minus />
        </button>
      </div>
      <div className="legend">
        Low{" "}
        <span>
          {colors.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </span>{" "}
        High
      </div>
    </section>
  );
}
function curve(points) {
  return points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [a, b] = points[i - 1],
        m = (x + a) / 2;
      return "C" + m + " " + b + " " + m + " " + y + " " + x + " " + y;
    })
    .join("");
}
export function Stat({ title, value, values, delta, color, icon: Icon, id }) {
  const min = Math.min(...values),
    range = Math.max(...values) - min || 1;
  const d = curve(
    values.map((v, i) => [
      (i * 99) / (values.length - 1),
      38 - ((v - min) * 32) / range,
    ]),
  );
  return (
    <section className="panel stat" style={{ "--color": color }}>
      <div className="flex">
        <span className="badge">
          <Icon />
        </span>
        {title}
      </div>
      <div className="line">
        <strong>{value}</strong>
        <svg viewBox="0 0 100 46">
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor={color} stopOpacity=".23" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={d + " L99 46H0Z"} fill={"url(#" + id + ")"} />
          <path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth="2.3"
            className="trace"
            pathLength="1"
          />
        </svg>
      </div>
      <small>
        <b className={delta < 0 ? "down" : "up"}>
          {delta < 0 ? <TrendingDown /> : <TrendingUp />}
          {Math.abs(delta).toFixed(1)}%
        </b>{" "}
        vs previous period
      </small>
    </section>
  );
}
export function Trend({ series, prior, dates }) {
  const [index, set] = useState(null),
    [metric, change] = useState("sales");
  const money = metric === "sales" ? "$" : "",
    n = series.length;
  const vals = series.map((x) => x[metric]),
    old = prior.map((x) => x[metric]);
  const peak = Math.max(1, ...vals, ...old),
    step = 10 ** Math.floor(Math.log10(peak / 4)),
    max = Math.ceil(peak / 4 / step) * 4 * step;
  const x = (i) => (i * 440) / (n - 1),
    y = (v) => 206 - (200 * v) / max;
  const line = (data) => curve(data.map((v, i) => [x(i), y(v)]));
  return (
    <section className="panel trend">
      <div className="line">
        <h3>{metric === "sales" ? "Sales" : "Prescription"} trend</h3>
        <select
          aria-label="Trend measure"
          value={metric}
          onChange={(e) => change(e.target.value)}
        >
          <option value="sales">Total sales</option>
          <option value="trx">Total Rx</option>
          <option value="nrx">New Rx</option>
        </select>
      </div>
      <div className="keys">
        <i />
        Current period
        <i />
        Previous period
      </div>
      <div
        className="plot"
        onMouseLeave={() => set(null)}
        onMouseMove={(e) => {
          let b = e.currentTarget.getBoundingClientRect();
          set(Math.round(((e.clientX - b.left) / b.width) * (n - 1)));
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="gridline"
            style={{ top: (6 + i * 50) / 2.12 + "%" }}
          >
            <span>
              {money}
              {short((max * (4 - i)) / 4)}
            </span>
          </div>
        ))}
        <svg viewBox="0 0 440 212" preserveAspectRatio="none">
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="var(--aqua)" stopOpacity=".25" />
              <stop offset="1" stopColor="var(--aqua)" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path d={line(vals) + " V206 H0 Z"} fill="url(#area)" />
          <path
            d={line(old)}
            fill="none"
            stroke="#9badc5"
            strokeWidth="2"
            strokeDasharray="6 5"
          />
          <path
            className="trace"
            pathLength="1"
            d={line(vals)}
            fill="none"
            stroke="var(--aqua)"
            strokeWidth="3"
          />
        </svg>
        {dates.map((d, i) => (
          <React.Fragment key={d}>
            <span className="tick" style={{ left: x(i) / 4.4 + "%" }}>
              {new Date(d).toLocaleString("en-US", {
                month: "short",
                timeZone: "UTC",
              })}
            </span>
            <i
              className="point"
              style={{ left: x(i) / 4.4 + "%", top: y(vals[i]) / 2.12 + "%" }}
            />
          </React.Fragment>
        ))}
        {index != null && vals[index] != null && (
          <div
            className="tip"
            style={{
              left: Math.min(72, (index / (n - 1)) * 100) + "%",
              top: "10%",
            }}
          >
            {dates[index].slice(0, 7)}
            <br />
            {money}
            {num(vals[index])}
            <br />
            Prior {money}
            {num(old[index])}
          </div>
        )}
      </div>
    </section>
  );
}
