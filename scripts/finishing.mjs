import { turn, stitch } from "./sewing.mjs";
import * as T from "three";
import { add, panel, cord } from "./mesh.mjs";
export function stud(name, p, r = 0.028) {
  const m = new T.CylinderGeometry(r * 0.92, r, 0.014, 18).rotateX(Math.PI / 2);
  add(name, m.translate(...p));
}
const row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// Follow the base panel including its small folds. Turn in both lower corners.
export function patch(name, point) {
  const fn = (u, v) => {
    const p = point(
      u,
      v +
        0.066 *
          Math.max(0, 1 - v * 12) *
          Math.max(0, 1 - 10 * Math.min(u, 1 - u)),
    );
    p[2] +=
      0.014 +
      0.016 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) +
      0.008 * Math.cos(v * 6);
    return p;
  };
  panel(name, 24, 28, fn, () => 0.94);
  for (const u of [0.05, 0.95]) stitch(name, (v) => fn(u, v), 22);
  stitch(name, (u) => fn(u, 0.88), 23);
  for (const u of [0.025, 0.975])
    cord(
      name,
      row(30, (v) => fn(u, v)),
      0.004,
      30,
    );
  for (const v of [0.026, 0.837, 0.99])
    cord(
      name,
      row(31, (u) => fn(u, v)),
      v === 0.99 ? 0.007 : 0.0035,
      31,
    );
}
export function spreadCollar(width = 1) {
  for (const s of [-1, 1]) {
    const fold = (u, v) => {
      const a = u * Math.PI * 0.968 + 0.1;
      return [
        s *
          width *
          (Math.sin(a) * (0.345 + 0.163 * v) + 0.202 * v * (1 - u) ** 6),
        1.182 -
          0.118 * Math.cos(a) -
          v * (0.177 + 0.122 * Math.cos(a) + 0.055 * (1 - u) ** 7),
        Math.cos(a) * (0.315 + 0.138 * v) + 0.015 * v + 0.012 * Math.sin(3 * a),
      ];
    };
    panel(
      "neck_shell",
      54,
      9,
      (u, v) => {
        const p = fold(u, 0);
        return [p[0] * (1 - 0.22 * v), p[1] - 0.255 * v, p[2] * (1 - 0.28 * v)];
      },
      () => 0.43,
      s < 0,
    );
    panel("neck_shell", 54, 13, fold, () => 0.98, s > 0);
    stitch("neck_shell", (u) => fold(u, 0.895), 59);
    turn("neck_shell", (u) => fold(u, 1), 60, 0.024);
    for (const t of [0.96, 1])
      cord(
        "neck_shell",
        row(64, (u) => fold(u, t)),
        t === 1 ? 0.006 : 0.0035,
        64,
      );
    cord(
      "neck_shell",
      row(18, (v) => fold(0, v)),
      0.005,
      18,
    );
  }
}
