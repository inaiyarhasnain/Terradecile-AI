import {
  geoCentroid,
  geoEquirectangular,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { feature, mesh } from "topojson-client";
import world from "world-atlas/land-110m.json";
import usa from "us-atlas/states-10m.json";

const land = feature(world, world.objects.land),
  grid = geoGraticule10();
const states = feature(usa, usa.objects.states).features;
const centers = new Map(states.map((s) => [s.properties.name, geoCentroid(s)]));
const borders = mesh(usa, usa.objects.states);
const rad = Math.PI / 180;
const diff = (a, b) => ((((a - b + 540) % 360) + 360) % 360) - 180;
let dots;
// Sample the atlas once. Each point is projected from a fixed geographic position.
function sampleLand() {
  const mask = document.createElement("canvas");
  mask.width = 720;
  mask.height = 360;
  const ctx = mask.getContext("2d");
  geoPath(
    geoEquirectangular()
      .translate([360, 180])
      .scale(360 / Math.PI),
    ctx,
  )(land);
  ctx.fill();
  const map = ctx.getImageData(0, 0, 720, 360).data,
    points = [];
  for (let lat = -75; lat < 85; lat += 1.13) {
    const cos = Math.cos(lat * rad);
    for (let lon = -180; lon < 180; lon += 1.13 / cos) {
      if (
        map[
          (Math.floor(180 - lat * 2) * 720 + Math.floor(lon * 2 + 360)) * 4 + 3
        ] > 100
      )
        points.push([
          cos * Math.cos(lon * rad),
          cos * Math.sin(lon * rad),
          Math.sin(lat * rad),
        ]);
    }
  }
  return points;
}
export function makeEarth(canvas, onSelect) {
  const ctx = canvas.getContext("2d"),
    projection = geoOrthographic().precision(0.5),
    path = geoPath(projection, ctx);
  let yaw = -35,
    lat = 24,
    target = -99,
    pitch = 38,
    rows = [],
    focus,
    playing = false,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    elapsed = 0,
    hit = [],
    drag = null,
    manual = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const container = canvas.parentElement;
  function resize() {
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paint();
  }
  function choose(row, instant = false) {
    if (!row) return;
    focus = row;
    const [lon, latitude] = centers.get(row.name);
    target = -98 + diff(lon, -98) * 0.66;
    pitch = 37 + (latitude - 37) * 0.6;
    manual = false;
    elapsed = 0;
    if (instant || motion.matches) {
      yaw = target;
      lat = pitch;
    }
  }
  function paint() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || !focus || !visible) return;
    dots ??= sampleLand();
    ctx.clearRect(0, 0, w, h);
    const x = w * 0.5,
      y = h * 0.55,
      R = Math.min(w * 0.465, h * 0.735);
    projection.translate([x, y]).scale(R).rotate([-yaw, -lat]);
    const alpha = yaw * rad,
      beta = lat * rad,
      c = Math.cos(alpha),
      s = Math.sin(alpha),
      cp = Math.cos(beta),
      sp = Math.sin(beta);
    function sphere() {
      ctx.beginPath();
      ctx.arc(x, y, R, 0, 2 * Math.PI);
    }
    function stroke(obj, color, width) {
      ctx.beginPath();
      path(obj);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.save();
    sphere();
    const ocean = ctx.createRadialGradient(
      x - R * 0.38,
      y - R * 0.62,
      R * 0.12,
      x,
      y,
      R,
    );
    ocean.addColorStop(0, "#115054");
    ocean.addColorStop(0.72, "#07323e");
    ocean.addColorStop(0.97, "#0d4651");
    ocean.addColorStop(1, "#277e83");
    ctx.shadowBlur = 40;
    ctx.shadowColor = "#28d1bd57";
    ctx.fillStyle = ocean;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#7effea92";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();
    stroke(grid, "#75e3d622", 0.7);
    ctx.beginPath();
    path(land);
    ctx.fillStyle = "#17616488";
    ctx.fill();
    ctx.fillStyle = "#6ddacb63";
    const size = Math.max(1.25, R * 0.0065);
    for (const [a, b, d] of dots) {
      const forward = a * c + b * s;
      if (forward * cp + d * sp <= 0.06) continue;
      ctx.fillRect(
        x + R * (b * c - a * s),
        y - R * (d * cp - forward * sp),
        size,
        size,
      );
    }
    stroke(borders, "#73e4ce70", 0.85);
    const state = states.find((t) => t.properties.name === focus.name);
    ctx.beginPath();
    path(state);
    ctx.fillStyle = "#4cdac991";
    ctx.fill();
    ctx.strokeStyle = "#9bffdf";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
    hit = [];
    for (const row of rows) {
      const coord = centers.get(row.name),
        [px, py] = projection(coord);
      const z =
        Math.cos(diff(coord[0], yaw) * rad) * Math.cos(coord[1] * rad) * cp +
        Math.sin(coord[1] * rad) * sp;
      if (z > 0.04) hit.push({ row, px, py });
    }
    const hub = hit.find((n) => n.row === focus);
    if (hub) {
      hit
        .filter((n) => n !== hub)
        .slice(0, 7)
        .forEach(({ px, py }, i) => {
          const dx = px - hub.px,
            dy = py - hub.py,
            len = Math.hypot(dx, dy);
          const cx = (px + hub.px) / 2 + dy * 0.18,
            cy =
              (py + hub.py) / 2 -
              Math.min(R * 0.77, len * 0.69 + R * 0.26 + (i % 3) * R * 0.065);
          const at = (t) => [
            (1 - t) ** 2 * hub.px + 2 * t * (1 - t) * cx + t * t * px,
            (1 - t) ** 2 * hub.py + 2 * t * (1 - t) * cy + t * t * py,
          ];
          ctx.beginPath();
          ctx.moveTo(hub.px, hub.py);
          ctx.quadraticCurveTo(cx, cy, px, py);
          ctx.lineWidth = 1.45;
          ctx.strokeStyle = "#75f9dfc2";
          ctx.shadowBlur = 6;
          ctx.shadowColor = "#00ffd5";
          ctx.stroke();
          ctx.shadowBlur = 0;
          const t = (time / (2500 + i * 150) + i * 0.23) % 1;
          for (let j = 0; j < 13; j++) {
            if (t < j * 0.008) break;
            const [a, b] = at(t - j * 0.008);
            ctx.fillStyle = "rgba(228,255,238," + (1 - j / 13) + ")";
            ctx.beginPath();
            ctx.arc(a, b, j ? 1.6 : 3, 0, Math.PI * 2);
            ctx.fill();
          }
        });
    }
    for (const { px, py, row } of hit) {
      ctx.fillStyle = row.rep === "Unassigned" ? "#ffbd69" : "#72fbdb";
      ctx.beginPath();
      ctx.arc(px, py, rows.indexOf(row) < 8 ? 3 : 1.85, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!hub) return;
    const { px, py } = hub;
    const phase = (time % 2200) / 2200;
    ctx.beginPath();
    ctx.arc(px, py, 9 + phase * 18, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(152,255,225," + (1 - phase) + ")";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.strokeStyle = "#09b996";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '600 13px "Inter Variable",sans-serif';
    const label = focus.name,
      tw = ctx.measureText(label).width + 24;
    const tx = Math.min(w - tw - 5, Math.max(5, px - tw / 2)),
      ty = py + 75 < h ? py + 35 : Math.max(4, py - 68);
    ctx.beginPath();
    ctx.moveTo(px, py + (ty > py ? 7 : -7));
    ctx.lineTo(px, ty > py ? ty : ty + 27);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, 28, 7);
    ctx.fillStyle = "#edfffa";
    ctx.fill();
    ctx.fillStyle = "#063c3e";
    ctx.textBaseline = "middle";
    ctx.fillText(label, tx + 12, ty + 14);
  }
  function loop(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (now - last < 32) {
      frame = requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(now - last, 65);
    last = now;
    if (playing && !drag) {
      time += dt;
      elapsed += dt;
      if (elapsed >= 6100 && rows.length > 1) {
        const next = rows[(rows.indexOf(focus) + 1) % rows.length];
        choose(next);
        onSelect(next, false);
      }
    }
    const ease = 1 - Math.exp(-dt / 440);
    yaw += diff(target, yaw) * ease;
    lat += (pitch - lat) * ease;
    if (playing && !manual && rows.length > 1) target += dt * 0.0018;
    paint();
    if (
      playing ||
      Math.abs(diff(target, yaw)) > 0.05 ||
      Math.abs(pitch - lat) > 0.05
    )
      frame = requestAnimationFrame(loop);
  }
  function wake() {
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(loop);
  }
  const observer = new IntersectionObserver(([v]) => {
    visible = v.isIntersecting;
    wake();
  });
  observer.observe(canvas);
  const size = new ResizeObserver(resize);
  size.observe(container);
  document.addEventListener("visibilitychange", wake);
  const pick = (e) =>
    hit
      .map((n) => [n.row, Math.hypot(e.offsetX - n.px, e.offsetY - n.py)])
      .sort((a, b) => a[1] - b[1])
      .find((n) => n[1] < 15)?.[0];
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, yaw, lat];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) {
      const r = pick(e);
      canvas.title = r?.name || "Drag to rotate";
      canvas.style.cursor = r ? "pointer" : "grab";
      return;
    }
    const dx = e.clientX - drag[0],
      dy = e.clientY - drag[1];
    if (Math.hypot(dx, dy) < 4) return;
    if (!manual || playing) {
      manual = true;
      playing = false;
      onSelect(focus, true);
    }
    target = yaw = drag[2] - dx * 0.26;
    pitch = lat = Math.max(-70, Math.min(80, drag[3] + dy * 0.22));
    paint();
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5) {
      const row = pick(e);
      if (row) {
        choose(row);
        playing = false;
        onSelect(row, true);
        wake();
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  return {
    update(items, id, run) {
      rows = items.filter((r) => centers.has(r.name));
      const selected = rows.find((r) => r.id === id) || rows[0];
      if (!selected) return;
      if (focus?.id !== selected.id || (!playing && run))
        choose(selected, !focus && !run);
      else focus = selected;
      playing = run;
      wake();
    },
    center() {
      choose(focus);
      wake();
    },
    destroy() {
      observer.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", wake);
      canvas.onpointerup =
        canvas.onpointermove =
        canvas.onpointerdown =
        canvas.onpointercancel =
          null;
    },
  };
}

export { land, borders };
export function samplePoints() {
  return (dots ??= sampleLand());
}
