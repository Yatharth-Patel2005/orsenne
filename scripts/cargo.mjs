import { turn, stitch } from "./sewing.mjs";
import { panel, cord, block } from "./mesh.mjs";
const { abs, cos, sin, PI, sqrt, exp, max, min } = Math;
const TAU = 2 * PI,
  mix = (a, b, t) => a + (b - a) * t,
  bell = (x) => exp(-x * x);
const ease = (x) => {
  const t = max(0, min(1, x));
  return t * t * (3 - 2 * t);
};
const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// One continuous rise. Keep both sides on the same centreline through the
// seat, and split at the fork into two generously cut, straight twill legs.
export function cargo(id = "lande") {
  const shorts = id === "cap",
    denim = id === "selve",
    pleat = id === "sol",
    track = id === "piste";
  const drop = shorts ? 0.55 : 0;
  const thread = denim ? "thread" : "shell";

  for (const s of [-1, 1]) {
    const part = (s < 0 ? "left" : "right") + "_shell";
    function leg(a, t) {
      const fork = shorts ? ease((t - 0.14) / 0.35) : ease((t - 0.084) / 0.224);
      const w = mix(sin(0.5 * a), 0.5 - 0.5 * cos(a), fork);
      const z =
        (a < PI ? 1 : -1) *
        sqrt(max(0, 1 - w)) *
        mix(sqrt(1 + w), 2 * sqrt(w), fork);
      const knee = bell((t - 0.62) / 0.154),
        hem = bell((t - 0.892) / 0.077);
      const inner =
        (0.048 + 0.06 * knee + 0.038 * t) *
        ease((t - (shorts ? 0.49 : 0.308)) / 0.16);
      const outer =
        0.704 +
        0.138 * ease(t / 0.29) +
        0.053 * bell((t - 0.427) / 0.242) +
        (shorts
          ? 0.053 * t
          : pleat
            ? 0.009 * hem
            : denim
              ? -0.052 * t
              : 0.072 * hem) +
        0.025 * s * sin(8 * t);
      const sweep =
        t + 0.036 * cos(a * 2 + 0.8 * s) + 0.012 * sin(a * 3 + t * 16);
      const crease = (p, width) => bell((sweep - p) / width);
      const flutes =
        (0.018 * sin(a * 6 + sin(8 * t + s)) +
          0.009 * cos(a * 13 - 7 * t) +
          0.006 * cos(a * 19 + 9 * t)) *
        (1.34 - 0.63 * knee);
      const stack =
        0.048 * crease(0.934 - 0.008 * s, 0.024) -
        0.039 * crease(0.914 - 0.011 * s, 0.015) +
        (0.048 + 0.017 * sin(a * 3)) *
          crease(0.865 + 0.046 * sin(a + 2 * s), 0.032) -
        0.039 * crease(0.837 + 0.044 * sin(a + 2 * s), 0.018) +
        0.03 * crease(0.768 + 0.035 * cos(2 * a + s), 0.028);
      const pinch =
        0.026 * crease(0.64, 0.037) -
        0.022 * crease(0.664, 0.021) +
        0.012 * crease(0.703 + 0.038 * sin(a * 2), 0.026);
      const f =
        (flutes * (pleat ? 0.31 : denim ? 0.54 : 1) +
          (shorts ? 0 : stack * (pleat ? 0.34 : 1)) +
          (shorts ? 0 : pinch * (pleat ? 0.38 : 1)) +
          (pleat
            ? 0.046 * bell((a - 1.57 - 0.17 * bell((t - 0.11) * 9)) / 0.086) -
              0.032 * bell((a - 1.87) / 0.13) * bell((t - 0.09) * 6)
            : 0) +
          (track ? 0.029 * sin(a * 4 + 2 * t) * sin(t * PI) : 0) +
          (denim ? 0.017 * sin(46 * t + 4 * a) * bell((t - 0.18) / 0.106) : 0) +
          0.015 * bell((t - 0.13) / 0.109) * sin(23 * a + sin(13 * t))) *
        ease(t / 0.067) *
        ease(w * 7);
      const side = -cos(a),
        x = mix(inner, outer, w) + side * f * (side < 0 ? 0.23 : 0.84);
      const y =
        1.385 -
        drop -
        (shorts ? 1.64 : 2.861) * t +
        (shorts ? 0.01 : 0.045) * t ** 5 * cos(2 * a + 0.28 * s) +
        0.006 * sin(3 * a) * sin(PI * t);
      return [
        s * x,
        y,
        z *
          (0.366 +
            0.048 * bell((t - 0.16) / 0.16) +
            f -
            0.019 * bell((w - 0.992) * 57)) +
          (shorts ? 0.008 : 0.067) * knee -
          0.025 * t,
      ];
    }
    panel(
      part,
      92,
      153,
      (u, t) => leg(u * TAU, t),
      (x, y) => 1 - 0.21 * bell(x * 5) * bell(y - 0.42),
      s > 0,
    );
    const waistband = (u, t) => {
      const a = PI * u,
        r = 0.008 * sin(PI * t) + 0.003 * sin(a * 52);
      return [
        s * (0.704 + r) * sin(a),
        1.385 - drop + 0.127 * t,
        (0.366 + r) * cos(a),
      ];
    };
    panel("waist_shell", 108, 7, waistband, () => 0.94, s < 0);
    turn("waist_shell", (u) => waistband(u, 1), 108, 0.056);
    for (const v of [0.171, 0.823])
      stitch("waist_" + thread, (u) => waistband(u, v), 85, 0.0035);
    stitch(
      part.replace("shell", thread),
      (u) => leg(TAU * u, 0.967),
      82,
      0.0035,
    );
    if (denim || pleat)
      stitch(
        part.replace("shell", thread),
        (t) => leg(0.154 + 0.15 * t, 0.009 + 0.217 * t),
        31,
      );
    for (const t of [0.07, 0.94])
      cord(
        "waist_shell",
        seq(108, (u) => waistband(u, t)),
        0.005,
        108,
      );
    for (const mid of track ? [] : [0.122, 0.387, 0.657, 0.91]) {
      panel(
        "waist_shell",
        6,
        12,
        (u, v) => {
          const p = waistband(mid + 0.029 * (u - 0.5), v);
          p[0] *= 1.015 + 0.018 * sin(PI * v);
          p[2] *= 1.026 + 0.035 * sin(PI * v);
          return p;
        },
        () => 0.93,
        s < 0,
      );
    }
    if (track) {
      // Two independent woven tapes follow the outer fold down each leg.
      for (const pos of [-0.12, 0.12])
        panel(
          (s < 0 ? "left" : "right") + "_cream",
          5,
          134,
          (u, t) => {
            const p = leg(PI + pos + (u - 0.5) * 0.112, t);
            p[0] += s * 0.013;
            return p;
          },
          undefined,
          s > 0,
        );
    }
    for (const t of [0.978, 0.988, 1])
      cord(
        part.replace("shell", thread),
        seq(92, (u) => leg(u * TAU, t)),
        0.004,
        92,
      );
    for (const a of [PI - 0.042, PI + 0.042])
      cord(
        part.replace("shell", thread),
        seq(130, (t) => leg(a, t)),
        0.005,
        130,
      );
    const welt = (t) => leg(1.41 + t * 1.21, 0.009 + 0.16 * t);
    cord(part, seq(32, welt), 0.012, 32);
    stitch(
      part.replace("shell", thread),
      (t) => leg(1.33 + t * 1.21, 0.009 + 0.16 * t),
      36,
      0.0039,
    );
    if (denim) {
      for (const t of [0.04, 0.88]) {
        const p = welt(t);
        block("waist_thread", p[0], p[1], p[2] + 0.012, 0.027, 0.027, 0.013);
      }
      cord(
        part.replace("shell", "thread"),
        seq(34, (u) => leg(1.34 + u * 1.21, 0.019 + 0.16 * u)),
        0.0035,
        34,
      );
    }
    if (!track && !pleat && !denim) {
      // Bellows pockets wrap onto the outer thigh, with a doubled flap.
      function pocket(u, v, flap = false) {
        const a = 1.34 + u * 1.79;
        const p = leg(
          a,
          (shorts ? 0.372 : 0.232) +
            (shorts ? 0.502 : 0.284) * v +
            0.011 * sin(PI * u) * v -
            0.013 * u,
        );
        const depth =
          0.023 +
          0.067 * ease(u * 8) * ease((1 - u) * 8) * ease((1 - v) * 10) +
          0.026 * bell((u - 0.25) / 0.052) -
          0.02 * bell((u - 0.313) / 0.045) +
          0.012 * sin(8 * u + 3 * v) +
          (flap ? 0.05 : 0);
        const h = 0.004 + depth * ease((v + 0.025) * 11);
        p[0] -= s * h * cos(a);
        p[2] += h * sin(a);
        return p;
      }
      panel(part, 35, 30, pocket, () => 0.96, s > 0);
      stitch(part, (u) => pocket(u, 0.182, true), 32, 0.0038);
      for (const x of [0.052, 0.946])
        stitch(part, (v) => pocket(x, 0.23 + 0.73 * v), 29);
      panel(
        part,
        35,
        10,
        (u, v) => pocket(u, 0.261 * v - 0.025, true),
        () => 1,
        s > 0,
      );
      for (const x of [0.018, 0.98])
        cord(
          part,
          seq(33, (v) => pocket(x, v)),
          0.004,
          33,
        );
      for (const y of [0.205, 0.237, 1])
        cord(
          part,
          seq(38, (u) => pocket(u, y, y < 1)),
          0.0045,
          38,
        );
      for (const side of [0, 1])
        panel(
          part,
          4,
          24,
          (u, v) => {
            const base = leg(
              1.34 + side * 1.79,
              (shorts ? 0.372 : 0.232) +
                (shorts ? 0.502 : 0.284) * v -
                0.013 * side,
            );
            return pocket(side, v).map((x, i) => mix(base[i], x, u));
          },
          () => 0.68,
          side === 1 ? s < 0 : s > 0,
        );
    }
    if (track) continue;
    if (pleat) {
      cord(
        part,
        seq(38, (u) => {
          const p = leg(4.05 + 1.52 * u, 0.117);
          p[2] -= 0.01;
          return p;
        }),
        0.014,
        38,
      );
      continue;
    }
    // Rear patch pocket.
    panel(
      part,
      24,
      18,
      (u, v) => {
        const p = leg(4.18 + 1.48 * u, 0.102 + v * (shorts ? 0.284 : 0.157));
        p[2] -= 0.016 + 0.018 * sin(PI * v) * sin(PI * u);
        return p;
      },
      () => 0.95,
      s > 0,
    );
  }
  if (track) return;
  if (!pleat)
    block(
      denim ? "waist_thread" : "waist_metal",
      0,
      1.444 - drop,
      0.378,
      0.045,
      0.045,
      0.014,
    );
  panel(
    "torso_shell",
    8,
    36,
    (u, t) => [
      0.103 * u - 0.034,
      1.386 - drop - 0.479 * t,
      0.375 + 0.05 * bell((t - 0.47) / 0.45) + 0.008 * sin(PI * u),
    ],
    () => 0.87,
    true,
  );
}
