import React, { useState, useEffect, useRef } from "react";
import { MapPin, Stethoscope, CalendarCheck2, Pause, Play } from "lucide-react";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import { land, borders, samplePoints } from "./territories/earth";
import example from "./territories/sample.json";

const tx = example.find((x) => x.name === "Texas");
const scenes = [
  [MapPin, "Map the territory", "Dallas · ZIP " + tx.zip + " → Texas"],
  [
    Stethoscope,
    "Identify priority doctors",
    tx.hcps +
      " doctors · " +
      tx.trx.toLocaleString("en-US") +
      " prescriptions in Texas",
  ],
  [
    CalendarCheck2,
    "Plan a field visit",
    tx.rep + " → Request a visit in Dallas",
  ],
];
const cities = [
  [-96.8, 32.8],
  [-122, 37.8],
  [-122, 47.6],
  [-104, 39],
  [-87, 41.8],
  [-74, 40.7],
  [-80, 26],
  [-84, 34],
  [-112, 33],
];
const project = geoOrthographic()
  .translate([360, 268])
  .scale(222)
  .rotate([99, -32, -12]);
const points = cities.map(project);
function paint(canvas) {
  const c = canvas.getContext("2d"),
    path = geoPath(project, c);
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 720, 590);
  const gradient = (x, y, r, colors) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    colors.forEach(([s, color]) => g.addColorStop(s, color));
    return g;
  };
  const disk = (r, fill) => {
    c.beginPath();
    c.arc(360, 268, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  };
  disk(
    268,
    gradient(360, 268, 268, [
      [0, "#4fefe600"],
      [0.81, "#3ef9ed94"],
      [0.85, "#00d4ca44"],
      [1, "#00d4ca00"],
    ]),
  );
  c.save();
  disk(
    222,
    gradient(240, 95, 415, [
      [0, "#19afbb"],
      [0.38, "#07586d"],
      [0.75, "#042238"],
      [1, "#021024"],
    ]),
  );
  c.clip();
  c.beginPath();
  path(geoGraticule10());
  c.strokeStyle = "#98fbff35";
  c.lineWidth = 0.6;
  c.stroke();
  c.beginPath();
  path(land);
  c.fillStyle = gradient(235, 90, 435, [
    [0, "#a4fff1"],
    [0.36, "#29baa9"],
    [0.72, "#0a666f"],
    [1, "#073649"],
  ]);
  c.fill();
  c.strokeStyle = "#b8ffff9c";
  c.lineWidth = 0.75;
  c.stroke();
  c.beginPath();
  path(borders);
  c.strokeStyle = "#b9fff798";
  c.lineWidth = 0.85;
  c.stroke();
  c.fillStyle = "#b2fff6aa";
  for (const [x, y, z] of samplePoints()) {
    const lon = (Math.atan2(y, x) * 180) / Math.PI,
      lat = (Math.asin(z) * 180) / Math.PI;
    const a = ((lon + 99) * Math.PI) / 180,
      b = (32 * Math.PI) / 180;
    if (Math.cos(a) * Math.cos(b) * Math.hypot(x, y) + Math.sin(b) * z < 0)
      continue;
    const [u, v] = project([lon, lat]);
    c.fillRect(u, v, 1.22, 1.22);
  }
  disk(
    222,
    gradient(360, 268, 222, [
      [0, "#00142700"],
      [0.78, "#00142711"],
      [0.94, "#02284450"],
      [0.992, "#1ee5e599"],
      [1, "#caffff"],
    ]),
  );
  c.restore();
}
export default function Orbit() {
  const canvas = useRef(),
    root = useRef();
  const [step, set] = useState(0),
    [play, toggle] = useState(
      () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [visible, show] = useState(false);
  useEffect(() => {
    paint(canvas.current);
    const observer = new IntersectionObserver(([e]) => show(e.isIntersecting));
    observer.observe(root.current);
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function stop() {
      if (media.matches) toggle(false);
    }
    media.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", stop);
    };
  }, []);
  const running = play && visible;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      if (!document.hidden) set((s) => (s + 1) % 3);
    }, 5500);
    return () => clearInterval(t);
  }, [running]);
  const [Icon, title, detail] = scenes[step],
    [x, y] = points[0];
  return (
    <div
      className={"orbit " + (running ? "moving" : "")}
      ref={root}
      role="group"
      aria-label="A sample territory journey"
    >
      <div className="planet" aria-hidden="true" data-scene={step}>
        <svg viewBox="0 0 720 590">
          {[0, 1, 2].map((i) => (
            <ellipse
              key={i}
              cx="360"
              cy="268"
              rx={340 - i * 17}
              ry={105 + i * 39}
              transform={"rotate(" + [-20, 26, -43][i] + " 360 268)"}
              fill="none"
              stroke="currentColor"
              strokeWidth=".85"
              opacity=".38"
            />
          ))}
        </svg>
        <canvas width="1440" height="1180" ref={canvas} />
        <svg viewBox="0 0 720 590">
          <g transform="rotate(-20 360 268)">
            <path
              id="orbit-path"
              d="M20 268a340 105 0 0 0 680 0"
              fill="none"
              stroke="currentColor"
              opacity=".7"
            />
            <use
              href="#orbit-path"
              stroke="#84fff4"
              strokeWidth="2"
              strokeDasharray="40 850"
              className="satellite"
            />
            <circle
              cx="56"
              cy="315"
              r="5"
              fill="#15cdc2"
              stroke="white"
              strokeWidth="2"
            />
          </g>
          {points.slice(1).map(([u, v], i) => {
            const d =
              "M" +
              x +
              " " +
              y +
              " Q" +
              (x + u) / 2 +
              " " +
              (Math.min(y, v) - 42 - i * 5) +
              " " +
              u +
              " " +
              v;
            return (
              <g key={i} opacity={step === 2 && i !== 3 ? 0.17 : 1}>
                <path
                  d={d}
                  fill="none"
                  stroke="#d1fff4"
                  strokeWidth="1.1"
                  opacity=".72"
                />
                <path
                  className={step === 1 ? "signal toHub" : "signal"}
                  d={d}
                  fill="none"
                  stroke={step === 1 ? "#ffdf91" : "#fff"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray="6 94"
                  style={{ animationDelay: -i * 0.39 + "s" }}
                />
                <circle
                  cx={u}
                  cy={v}
                  r={step === 1 ? 6 : 4}
                  fill="#e2fffc"
                  stroke="#00cbb2"
                  strokeWidth="2"
                />
              </g>
            );
          })}
          <circle
            className="ripple"
            cx={x}
            cy={y}
            r="22"
            fill="none"
            stroke="#ffe9a7"
            strokeWidth="2"
          />
          <circle
            cx={x}
            cy={y}
            r="8"
            fill="#ffd277"
            stroke="white"
            strokeWidth="3"
          />
          <path
            d={"M" + x + " " + (y + 10) + "v54l26 25"}
            stroke="white"
            fill="none"
          />
          <g className="mapTag" key={step}>
            <rect
              x={x + 20}
              y={y + 70}
              rx="15"
              width={step === 0 ? 85 : 124}
              height="30"
              fill="#042639"
              stroke="#79fff0"
            />
            <text
              x={x + 32}
              y={y + 90}
              fontSize="15"
              fontWeight="600"
              fill="white"
            >
              {["Dallas, TX", tx.hcps + " doctors", "Visit request"][step]}
            </text>
          </g>
        </svg>
      </div>
      <div className="chapter">
        <div key={step} className="chapterText">
          <Icon />
          <div>
            <small>Sample journey · 0{step + 1} / 03</small>
            <strong>{title}</strong>
            <span>{detail}</span>
          </div>
        </div>
        <div className="chapterNav">
          {scenes.map(([, name], i) => (
            <button
              key={name}
              aria-label={name}
              aria-pressed={i === step}
              onClick={() => {
                toggle(false);
                set(i);
              }}
            />
          ))}
          <button
            aria-label={play ? "Pause journey" : "Play journey"}
            onClick={() => toggle(!play)}
          >
            {play ? <Pause /> : <Play />}
          </button>
        </div>
      </div>
    </div>
  );
}
