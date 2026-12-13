import { panel, cord } from "./mesh.mjs";
const { PI, sin, cos, abs, sqrt, max } = Math;
// A row of individual raised threads with both ends buried in the seam.
export function stitch(name, fn, count, r = 0.0032) {
  for (let i = 0; i < count; i++) {
    const points = [0.02, 0.47, 0.88].map((w, j) => {
      const p = fn((i + w) / count);
      p[2] += Math.sign(p[2]) * (j === 1 ? r * 0.98 : -r * 0.45);
      return p;
    });
    cord(name, points, r, 2);
  }
}
export function turn(name, fn, w, depth) {
  panel(
    name,
    w,
    5,
    (u, v) => {
      const p = fn(u);
      return [
        p[0] * (1 - depth * v),
        p[1] - 0.004 * sin(PI * v),
        p[2] * (1 - depth * v),
      ];
    },
    () => 0.73,
  );
}
// Front and back panels terminate on a common curved scye. Use the same
// angular parameterization for the sleeve head and the two body edges.
export function cut(name, s, body, low, high, radius, ao, res = 108) {
  const edge = (t) =>
    radius * sqrt(max(0, 1 - ((2 * t - high - low) / (high - low)) ** 2));
  for (const back of [false, true]) {
    const f = (u, t) =>
      body(
        s * (back ? PI - (1 - u) * (PI / 2 - edge(t)) : u * (PI / 2 - edge(t))),
        t,
      );
    panel(name, 47, res, f, ao, s < 0);
  }
}
export function setSleeve(name, s, body, arm, low, high, radius, pad = 0) {
  const join = (u, t) => {
    const a = u * PI * 2,
      side = s * sin(a),
      height = low + (high - low) * (0.5 + 0.5 * side);
    const target = body(s * (PI / 2 - radius * cos(a)), height);
    const start = 0.455 + 0.075 * side;
    if (t <= 0.45) return arm(u, (t * start) / 0.45);
    const v = (t - 0.45) / 0.55,
      base = arm(u, start),
      slope = arm(u, start - 0.015);
    const q = v * v * (2 - v);
    const bend = v + 0.084 * sin(PI * v),
      flare = sin(PI * v);
    const strain = 0.012 * sin(5 * a + v * 8 + s) + 0.008 * cos(8 * a - 5 * v);
    const fullness = (0.004 + pad) * max(0, side) + 0.021 + strain;
    return [
      base[0] * (1 - q) + target[0] * q + s * flare * (fullness + 0.008 * side),
      base[1] * (1 - bend) + target[1] * bend + 0.018 * flare * sin(3 * a + s),
      base[2] * (1 - q) +
        target[2] * q +
        flare * (0.028 + strain + pad * 0.5) * cos(a) +
        (base[2] - slope[2]) * v * (1 - v),
    ];
  };
  panel(
    name,
    88,
    86,
    join,
    (x) => 1 - 0.18 * Math.exp(-(((abs(x) - 0.9) / 0.16) ** 2)),
  );
  cord(
    name,
    Array.from({ length: 89 }, (_, i) => join(i / 88, 1)),
    0.007,
    88,
  );
  stitch(name, (u) => join(u, 0.941), 88);
}
