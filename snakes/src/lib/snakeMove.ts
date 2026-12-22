import {V3, easeInOut, lerp, smooth} from './util';

/** Head path through keyframes [time, x, y, z], smooth (catmull-like) with linear extrapolation both ends. */
export const makePath = (keys: [number, number, number, number][]) => {
  const n = keys.length;
  const pt = (i: number): V3 => [keys[i][1], keys[i][2], keys[i][3]];
  return (tau: number): V3 => {
    if (tau <= keys[0][0]) {
      const v = vel(0);
      const dt = tau - keys[0][0];
      const p = pt(0);
      return [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt];
    }
    if (tau >= keys[n - 1][0]) {
      const v = vel(n - 1);
      const dt = tau - keys[n - 1][0];
      const p = pt(n - 1);
      return [p[0] + v[0] * dt, p[1] + v[1] * dt, p[2] + v[2] * dt];
    }
    let i = 0;
    while (tau > keys[i + 1][0]) i++;
    const t0 = keys[i][0];
    const t1 = keys[i + 1][0];
    const u = (tau - t0) / (t1 - t0);
    const p0 = pt(i);
    const p1 = pt(i + 1);
    const m0 = vel(i);
    const m1 = vel(i + 1);
    const h = t1 - t0;
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    return [0, 1, 2].map((k) => h00 * p0[k] + h10 * h * m0[k] + h01 * p1[k] + h11 * h * m1[k]) as V3;
  };
  function vel(i: number): V3 {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const dt = keys[b][0] - keys[a][0] || 1;
    return [(keys[b][1] - keys[a][1]) / dt, (keys[b][2] - keys[a][2]) / dt, (keys[b][3] - keys[a][3]) / dt];
  }
};

export type SlitherOpts = {
  len: number;
  n?: number;
  speed: number; // metres/second the body trails the head
  amp?: number; // sideways wave amplitude (m)
  wl?: number; // wavelength (m)
  rate?: number; // wave phase speed (rad/s)
  y0?: number; // added to y (ground clearance), for ground snakes use the body radius
  ampTail?: number; // 0..1 wave strength toward tail
};

/** Body that follows the head's trail by arc length (no bunching when the head slows/stops) with a travelling S-wave. Index 0 = head. */
export const slither = (path: (tau: number) => V3, t: number, o: SlitherOpts): V3[] => {
  const n = o.n ?? 70;
  const amp = o.amp ?? o.len * 0.05;
  const wl = o.wl ?? o.len * 0.35;
  const rate = o.rate ?? 6;
  // trail: head position at past times, with cumulative arc length
  const pts: V3[] = [path(t)];
  const cum: number[] = [0];
  const dt = 0.04;
  let tau = t;
  let L = 0;
  const maxBack = 14;
  while (L < o.len * 1.02 && t - tau < maxBack) {
    tau -= dt;
    const p = path(tau);
    const q = pts[pts.length - 1];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (d > 1e-4) {
      L += d;
      pts.push(p);
      cum.push(L);
    }
  }
  // direction to extend backwards if the trail is too short
  let ex: V3;
  if (pts.length >= 2) {
    const a = pts[pts.length - 1];
    const b = pts[Math.max(0, pts.length - 4)];
    const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
    ex = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, (a[2] - b[2]) / l];
  } else {
    const a = path(t), b = path(t + 0.2);
    const l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
    ex = l > 1e-5 ? [(a[0] - b[0]) / l, (a[1] - b[1]) / l, (a[2] - b[2]) / l] : [-1, 0, 0];
  }
  const at = (d: number): V3 => {
    if (d >= L) {
      const last = pts[pts.length - 1];
      const e = d - L;
      return [last[0] + ex[0] * e, last[1] + ex[1] * e, last[2] + ex[2] * e];
    }
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const c0 = cum[i - 1], c1 = cum[i];
    const k = c1 > c0 ? (d - c0) / (c1 - c0) : 0;
    const p0 = pts[i - 1], p1 = pts[i];
    return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k, p0[2] + (p1[2] - p0[2]) * k];
  };
  const base: V3[] = [];
  for (let i = 0; i <= n; i++) base.push(at((i / n) * o.len));
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * o.len;
    const a = base[Math.max(0, i - 1)];
    const b = base[Math.min(n, i + 1)];
    let dx = a[0] - b[0];
    let dz = a[2] - b[2];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const env = smooth(d / (o.len * 0.18)) * (1 - (1 - (o.ampTail ?? 0.6)) * smooth((d / o.len - 0.55) / 0.45));
    const w = Math.sin((d / wl) * Math.PI * 2 - t * rate) * amp * env;
    const p = base[i];
    out.push([p[0] - dz * w, p[1] + (o.y0 ?? 0), p[2] + dx * w]);
  }
  return out;
};

/** A snake resting on the ground along an S/curve from the head position, heading `yaw`. */
export const rest = (head: V3, yaw: number, o: {len: number; n?: number; curl?: number; amp?: number; wl?: number; t?: number; breath?: number}): V3[] => {
  const n = o.n ?? 60;
  const out: V3[] = [];
  const curl = o.curl ?? 0;
  let x = head[0];
  let z = head[2];
  let ang = yaw + Math.PI; // body goes behind the head
  const step = o.len / n;
  for (let i = 0; i <= n; i++) {
    const d = i * step;
    const wob = Math.sin((d / (o.wl ?? o.len * 0.3)) * Math.PI * 2) * (o.amp ?? 0.6);
    out.push([x, head[1] + (o.breath ?? 0) * Math.sin((o.t ?? 0) * 2 - d * 2) * 0.003, z]);
    ang += (wob * 0.08 + curl * 0.03) * (i > 0 ? 1 : 0);
    x += Math.sin(ang) * step;
    z += Math.cos(ang) * step;
  }
  return out;
};

/** Coil around a vertical axis: head at the top end. cx,cz centre; R radius; turns; yBase start height. */
export const coil = (
  cx: number,
  cz: number,
  o: {len: number; n?: number; R: number; turns: number; r: number; headUp?: number; yaw?: number; tighten?: number; t?: number; headDir?: [number, number]},
): V3[] => {
  const n = o.n ?? 90;
  const out: V3[] = [];
  const rise = o.r * 1.9;
  // tail is the coil base; build from tail to head then reverse
  const total = o.turns * 2 * Math.PI;
  const path: V3[] = [];
  const bodyLen = o.len * 0.75;
  for (let i = 0; i <= n; i++) {
    const s = i / n; // 0 head .. 1 tail
    const d = s * o.len;
    if (d < o.len * 0.25) {
      // neck/head rises from the top of the coil
      const k = d / (o.len * 0.25);
      const topA = (o.yaw ?? 0);
      const topY = o.turns * rise + o.r;
      const topX = cx + Math.cos(topA) * o.R;
      const topZ = cz + Math.sin(topA) * o.R;
      const hu = (o.headUp ?? 0.7) * o.len * 0.25;
      const hd = o.headDir ?? [Math.cos(topA + 1.2), Math.sin(topA + 1.2)];
      const sag = Math.sin(k * Math.PI) * 0.15 * o.len * 0.25;
      path.push([topX + hd[0] * (1 - k) * o.len * 0.12 + 0 * sag, topY + (1 - k) * hu * Math.sin((1 - k) * 1.6 + 0.2), topZ + hd[1] * (1 - k) * o.len * 0.12]);
    } else {
      const k = (d - o.len * 0.25) / bodyLen; // 0 top .. 1 bottom
      const a = (o.yaw ?? 0) + k * total;
      const R = o.R * (1 + (o.tighten ?? 0) * Math.sin((o.t ?? 0) * 1.5 - k * 3));
      path.push([cx + Math.cos(a) * R, o.turns * rise * (1 - k) + o.r, cz + Math.sin(a) * R]);
    }
  }
  return path;
};

/** Simple 2-stage ease helper for scenes. */
export const ramp = (t: number, a: number, b: number) => easeInOut((t - a) / (b - a));
export const mix = lerp;
