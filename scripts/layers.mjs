import { cut, setSleeve, turn, stitch } from "./sewing.mjs";
import { panel, cord, block } from "./mesh.mjs";
import { spreadCollar, patch, stud } from "./finishing.mjs";
const { sin, cos, abs, PI, max, sqrt, exp } = Math;
const fall = (x) => exp(-x * x),
  row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export function layer(id) {
  const zip = id === "vol",
    coat = id === "orme",
    knit = id === "roux",
    slim = id === "marin";
  const hem = zip ? -1 : coat ? -1.28 : -1.19,
    width = zip ? 0.991 : slim ? 0.835 : 0.914;
  const rib = zip ? "_rib" : "_shell";
  function body(a, t) {
    const s = sin(a),
      c = cos(a),
      cap = max(0, (t - 0.742) / 0.258);
    const line = t + 0.046 * sin(3 * a + 1.4) + 0.067 * s;
    const pinch = zip || knit ? fall((t - 0.07) * 9) : 0.19;
    const fold =
      (0.022 * sin(9 * a + sin(t * 5)) +
        0.012 * sin(17 * a + 3 * t) +
        0.005 * sin(31 * a - 4 * t) +
        pinch *
          (0.035 * sin(21 * a + 4 * t) +
            0.045 * fall((line - 0.119) * 24) -
            0.044 * fall((line - 0.078) * 37)) -
        0.051 *
          fall((abs(s) - 0.75 - 0.105 * sin(5 * t)) * 14) *
          fall((t - 0.58) * 3.1)) *
      (1 - cap) *
      (zip || coat ? 1 - fall(s * 6) : 1);
    const w =
      width +
      0.044 * sin(PI * t) -
      (zip || knit ? 0.119 : 0.008) * fall(t * 19) -
      (width - 0.34) * cap ** 2.2;
    const d =
      (slim ? 0.36 : zip ? 0.46 : 0.41) +
      0.043 * sin(PI * t) -
      0.06 * pinch * fall(t * 21);
    return [
      s * (w + fold),
      hem +
        (1.115 - hem) * t -
        0.097 * c * cap -
        0.032 * cap ** 2 +
        0.021 * sin(3 * a + 2 * t) * (1 - cap),
      Math.sign(c) *
        abs(c) ** 0.78 *
        ((d + fold) * (1 - cap ** 2) + 0.269 * cap ** 2),
    ];
  }
  for (const s of [-1, 1]) {
    const side = s > 0 ? "R" : "L",
      part = zip ? "front" + side : "torso",
      name = part + "_shell";
    const scye = [0.49, 0.914, slim ? 0.59 : 0.69];
    cut(name, s, body, ...scye);
    if (zip || coat)
      cut(
        part + "_lining",
        s,
        (a, t) => {
          const [x, y, z] = body(a, t);
          return [x * 0.959, y, z * 0.924];
        },
        ...scye,
        () => 0.62,
        68,
      );
    const neck = (u, v) => {
      const a = PI * s * u,
        p = body(a, 1),
        r = 1 - 0.09 * v + 0.013 * sin(a * 43) * sin(v * PI);
      return [
        r * p[0],
        p[1] + v * (knit ? 0.284 : zip ? 0.151 : coat ? 0.105 : 0.078),
        p[2] * r + 0.012 * sin(PI * v) * cos(a),
      ];
    };
    panel("neck" + rib, 94, 10, neck, () => 0.86, s < 0);
    turn("neck" + rib, (u) => neck(u, 1), 94, 0.058);
    stitch("neck" + rib, (u) => neck(u, 0.13), 48);
    for (const v of [0, 1])
      cord(
        "neck" + rib,
        row(63, (u) => neck(u, v)),
        0.007,
        63,
      );
    const band = (u, v) => {
      const a = s * PI * u,
        p = body(a, 0),
        r = 1 + 0.004 * sin(63 * a) - 0.036 * v;
      return [p[0] * r, p[1] - (zip || knit ? 0.17 : 0.029) * v, p[2] * r];
    };
    const finish = (zip ? part : "hem") + rib;
    panel(finish, 101, 8, band, () => 0.88, s > 0);
    cord(
      finish,
      row(80, (u) => band(u, 0.14)),
      0.005,
      80,
    );
    if (coat) {
      for (const [at, w, h] of [
        [0.089, 0.624, 0.208],
        [0.53, 0.47, 0.17],
      ])
        patch(name, (u, v) =>
          body(s * (0.246 + w * (s > 0 ? u : 1 - u)), at + v * h),
        );
    }
    if (zip) {
      const tape = (u, v) => {
        const p =
          v < 0.08
            ? band(0, 1 - v / 0.08)
            : v > 0.94
              ? neck(0, (v - 0.94) / 0.06)
              : body(0, (v - 0.08) / 0.86);
        return [s * u * 0.049, p[1], p[2] + 0.016];
      };
      panel("zip" + side + "_ink", 2, 82, tape, undefined, s < 0);
      stitch("zip" + side + "_ink", (v) => tape(0.81, v), 99);
      cord(
        "zip" + side + "_silver",
        row(88, (v) => tape(0.16, v)),
        0.004,
        88,
      );
      for (let i = 0; i < 103; i++) {
        const [x, y, z] = tape(0.22, (i + (s > 0 ? 0.24 : 0.74)) / 103);
        block("zip" + side + "_metal", x, y, z + 0.006, 0.022, 0.009, 0.011);
      }
      const welt = (u, v) => {
        const p = body(
          s * (0.886 - 0.362 * v + 0.108 * (u - 0.5)),
          0.1 + 0.215 * v,
        );
        p[2] += 0.025 + 0.015 * sin(PI * u);
        return p;
      };
      panel(name, 8, 36, welt, undefined, s < 0);
      stitch(name, (v) => welt(0.15, v), 27);
      cord(
        name,
        row(32, (v) => welt(0.91, v)),
        0.005,
        32,
      );
    }
    const sleeve = (u, t) => {
      const a = 2 * PI * u,
        cap = sqrt(max(0, 1 - (max(0, t - 0.71) / 0.29) ** 1.5));
      const line =
        t +
        0.052 * sin(2 * a + 4 * t + s) +
        0.042 * sin(a - 4 * t) +
        0.016 * cos(3 * a + 2);
      const wrinkle =
        (0.036 * fall((line - 0.12) * 21) -
          0.032 * fall((line - 0.18) * 32) +
          0.03 * fall((line - 0.36) * 18) -
          0.03 * fall((line - 0.402) * 22)) *
        (coat ? 0.43 : 1);
      const r =
        ((slim ? 0.181 : zip ? 0.241 : 0.209) +
          0.107 * t +
          0.027 * sin(t * PI) +
          0.012 * sin(5 * a + 6 * t) +
          0.008 * cos(9 * a - 4 * t) +
          wrinkle -
          0.031 * fall(t * 25)) *
        cap;
      return [
        s *
          ((slim ? 1.155 : 1.225) +
            0.049 * sin(t * PI) -
            0.475 * t * t +
            0.012 * sin(8 * t + s)) +
          r * sin(a),
        -1.167 + 2.11 * t + 0.238 * r * s * sin(a),
        0.144 * (1 - t) ** 2 + 1.04 * r * cos(a),
      ];
    };
    const arm = s > 0 ? "right" : "left";
    setSleeve(arm + "_shell", s, body, sleeve, ...scye, zip ? 0.01 : 0);
    const cuff = (u, v) => {
      const p = sleeve(u, 0),
        a = u * 2 * PI,
        r = (slim ? 0.152 : coat ? 0.186 : 0.17) + 0.004 * cos(41 * a);
      return [
        p[0] * (1 - v) + v * (s * (slim ? 1.153 : 1.207) + r * sin(a)),
        p[1] - (slim ? 0.064 : 0.19) * v,
        p[2] * (1 - v) + v * (0.183 + r * cos(a)),
      ];
    };
    panel(arm + rib, 96, 8, cuff, () => 0.87, true);
    turn(arm + rib, (u) => cuff(u, 1), 96, 0.015);
    stitch(arm + rib, (u) => cuff(u, 0.15), 54);
    for (const v of [0.034, 0.94])
      cord(
        arm + rib,
        row(77, (u) => cuff(u, v)),
        0.005,
        77,
      );
  }
  if (zip) {
    const [, y, z] = body(0, 0.965);
    block("slider_metal", 0, y, z + 0.031, 0.059, 0.092, 0.04);
    cord(
      "slider_metal",
      row(48, (u) => [
        0.023 * sin(2 * PI * u) + 0.009 * (1 - cos(2 * PI * u)),
        y - 0.067 + 0.071 * cos(2 * PI * u),
        z + 0.066 + 0.012 * sin(PI * u),
      ]),
      0.007,
      48,
    );
    block("slider_metal", 0, y - 0.016, z + 0.061, 0.024, 0.044, 0.025);
    block(
      "slider_metal",
      0.016,
      y - 0.12,
      z + 0.075,
      0.043,
      0.032,
      0.012,
      0.14,
    );
  }
  if (coat) {
    spreadCollar();
    function flap(u, v) {
      const p = body((u - 0.5) * 0.116, v);
      p[2] += 0.014;
      return p;
    }
    panel("torso_shell", 6, 68, flap);
    for (const u of [0.03, 0.97])
      cord(
        "torso_shell",
        row(64, (v) => flap(u, v)),
        0.004,
        64,
      );
    for (const v of [0.101, 0.304, 0.507, 0.71, 0.913])
      stud("torso_metal", flap(0.5, v), 0.034);
  }
}
