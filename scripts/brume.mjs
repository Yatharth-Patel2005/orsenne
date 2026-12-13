import { cut, setSleeve, turn, stitch } from "./sewing.mjs";
import { panel, cord } from "./mesh.mjs";
const { abs, sin, cos, PI, max, min, exp, sqrt } = Math,
  tau = 2 * PI;
const bell = (x) => exp(-x * x),
  mix = (a, b, t) => a + (b - a) * t;
const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
function chest(a, t) {
  const s = sin(a),
    c = cos(a);
  const shoulder = max(0, (t - 0.743) / 0.257);
  const sweep = t + 0.045 * sin(a * 3 - 0.8) + 0.015 * cos(6 * a);
  const gather = bell((t - 0.103) * 7);
  const folds =
    0.024 * sin(9 * a + 2 * sin(4 * t)) +
    0.014 * cos(14 * a + 3 * t) +
    0.005 * sin(29 * a - 6 * t);
  const f =
    (1 - t ** 4) *
    (folds +
      0.036 * bell((sweep - 0.105) * 27) -
      0.041 * bell((sweep - 0.069) * 46) +
      gather * 0.022 * sin(25 * a + 4 * t) -
      0.04 * bell((abs(s) - 0.77) * 15) * bell((t - 0.637) * 3.8));
  const w =
    0.994 +
    0.058 * sin(t * PI) -
    0.115 * bell(t * 17) -
    0.588 * shoulder ** 2.5;
  const d =
    0.437 + 0.05 * sin(t * PI) - 0.032 * bell(t * 18) - 0.098 * shoulder ** 2;
  return [
    s * (w + f),
    -1.098 +
      t * 2.215 -
      0.072 * c * shoulder -
      0.155 * shoulder ** 2 +
      0.023 * sin(3 * a + t * 5) +
      0.046 * bell((abs(s) - 0.86) * 6) * t ** 3,
    Math.sign(c) * abs(c) ** 0.737 * (d + f),
  ];
}
function hood() {
  // Doubled cowl. The outer shell falls down the back, rolls forward at
  // the face opening and turns into a continuous fleece lining.
  function edge(a, t) {
    const s = sin(a),
      c = cos(a);
    const y = mix(
      0.76 + 0.27 * c - 0.224 * c * c,
      1.164 -
        0.255 * c -
        0.114 * max(0, -c) ** 2 +
        0.047 * sin(2 * a) -
        0.042 * sin(a),
      t,
    );
    const fold =
      0.029 * sin(3 * a + 5 * t) +
      0.017 * sin(7 * a - 3 * t) +
      0.009 * sin(12 * a + 5 * t);
    const w =
      0.508 +
      0.161 * sin(PI * t * 0.97) +
      0.114 * t +
      fold +
      0.048 * sin(12 * t + 1.4 * c);
    const z =
      0.451 +
      0.114 * sin(PI * t) +
      0.068 * t +
      fold +
      0.034 * cos(4 * a + 8 * t);
    return [
      s * w + 0.022 * sin(t * 4),
      y + 0.064 * sin(PI * t) * cos(3 * a + 1),
      c * z - 0.06 + 0.029 * c + 0.058 * sin(t * 5) * sin(a * 2) ** 2,
    ];
  }
  cord(
    "neck_shell",
    seq(58, (t) => edge(PI, t)),
    0.008,
    58,
  );
  for (const d of [-0.031, 0.031])
    stitch("neck_shell", (t) => edge(PI + d, t), 48);
  stitch("neck_shell", (u) => edge(u * tau, 0.913), 145);
  for (const v of [0.09, 0.936])
    cord(
      "neck_shell",
      seq(108, (u) => edge(u * tau, v)),
      0.005,
      108,
    );
  panel(
    "neck_shell",
    108,
    42,
    (u, v) => edge(u * tau, v),
    () => 0.922,
  );
  panel(
    "neck_shell",
    108,
    16,
    (u, v) => {
      const p = edge(u * tau, 1);
      return [
        p[0] * (1 - 0.44 * v),
        p[1] * (1 - v) + v * 0.84,
        p[2] * (1 - 0.52 * v),
      ];
    },
    (x, y, z) => 0.218 + 0.376 * max(0, y - 1),
    true,
  );
  for (const t of [1, 0.895])
    cord(
      "neck_shell",
      seq(120, (u) => edge(u * tau, t)),
      t === 1 ? 0.022 : 0.004,
      120,
    );
  for (const side of [-1, 1]) {
    const name = side > 0 ? "cordR" : "cordL";
    const end = 0.174 + side * 0.052;
    const start = edge(side * 0.27, 0.945);
    const cordPath = (t) => [
      mix(start[0], side * 0.179, t) +
        0.023 * sin(PI * t * 1.4 + side) * sin(PI * t),
      mix(start[1], end, t),
      mix(start[2] + 0.021, 0.56, t) + 0.044 * sin(PI * t),
    ];
    cord(name + "_ink", seq(24, cordPath), 0.014, 42);
    for (const d of [0, PI])
      cord(
        name + "_ink",
        seq(176, (t) => {
          const p = cordPath(t);
          p[0] += 0.013 * cos(t * 137 + d);
          p[2] += 0.013 * sin(t * 137 + d);
          return p;
        }),
        0.0035,
        176,
      );
    const p = cordPath(1);
    cord(
      name + "_metal",
      [p, [p[0] + side * 0.004, end - 0.073, p[2] - 0.004]],
      0.0155,
      4,
    );
    cord(
      "neck_metal",
      seq(24, (u) => [
        start[0] + 0.027 * cos(u * tau),
        start[1] + 0.026 * sin(u * tau),
        start[2] + 0.012,
      ]),
      0.0045,
      24,
    );
  }
}
export function brume() {
  const scye = [0.48, 0.923, 0.718];
  for (const side of [-1, 1]) cut("torso_shell", side, chest, ...scye);
  const hem = (u, v) => {
    const a = u * tau,
      p = chest(a, 0),
      r = 0.008 * sin(a * 71) + 0.014 * sin(PI * v);
    return [
      p[0] * (1 - 0.047 * v) + r * sin(a),
      p[1] - 0.174 * v,
      p[2] * (1 - 0.057 * v) + r * cos(a),
    ];
  };
  panel("hem_shell", 160, 9, hem, () => 0.81, true);
  cord(
    "hem_shell",
    seq(134, (u) => hem(u, 0.071)),
    0.006,
    134,
  );
  const pocket = (u, v) => {
    const a = (u - 0.5) * (1.526 - 0.644 * v ** 1.85);
    const p = chest(a, 0.045 + 0.304 * v);
    const lift =
      0.013 +
      0.077 * sin(PI * v) * (0.65 + 0.32 * sin(PI * u)) +
      0.023 * bell((v - 0.63 + 0.24 * sin(u * 6)) * 7);
    p[2] += lift;
    return p;
  };
  panel("torso_shell", 60, 32, pocket, () => 0.978);
  for (const u of [0.043, 0.957])
    stitch("torso_shell", (v) => pocket(u, v), 36, 0.004);
  stitch("torso_shell", (u) => pocket(u, 0.956), 43);
  for (const u of [0, 0.022, 0.978, 1])
    cord(
      "torso_shell",
      seq(36, (v) => pocket(u, v)),
      u === 0 || u === 1 ? 0.011 : 0.003,
      36,
    );
  for (const v of [0.01, 0.99])
    cord(
      "torso_shell",
      seq(55, (u) => pocket(u, v)),
      0.006,
      55,
    );
  hood();
  for (const s of [-1, 1]) {
    const name = s < 0 ? "left_shell" : "right_shell";
    const sleeve = (a, t) => {
      const cap = sqrt(1 - max(0, (t - 0.732) / 0.268) ** 1.66);
      const sweep =
        t +
        0.072 * sin(a * 2 + s + t * 3) +
        0.064 * s * sin(a + t * 4) +
        0.029 * cos(3 * a + 6 * t);
      const fold = (p, w) => bell((sweep - p) / w);
      const r =
        (0.242 +
          0.093 * t +
          0.034 * bell((t - 0.264) * 4) -
          0.045 * bell(t * 21) +
          0.01 * sin(a * 7 + t * 8) +
          0.035 * fold(0.132, 0.054) -
          0.034 * fold(0.175, 0.027) +
          0.028 * fold(0.36, 0.069) -
          0.031 * fold(0.426, 0.032) +
          0.014 * sin(4 * a + 3 * t)) *
        cap;
      const x =
        1.271 + 0.067 * sin(PI * t) - 0.502 * t * t + 0.026 * sin(t * 7 + s);
      return [
        s * x + r * sin(a),
        -1.15 + 2.028 * t + 0.27 * r * s * sin(a),
        0.194 * (1 - t) ** 2 + r * 1.09 * cos(a),
      ];
    };
    setSleeve(name, s, chest, (u, t) => sleeve(tau * u, t), ...scye, 0.009);
    const cuff = (u, v) => {
      const a = tau * u,
        p = sleeve(a, 0),
        r = 0.21 + 0.005 * sin(42 * a);
      return [
        mix(p[0], s * (1.28 + 0.026 * sin(s)) + r * sin(a), v),
        p[1] - 0.194 * v,
        mix(p[2], 0.259 + r * cos(a), v),
      ];
    };
    panel(name, 104, 10, cuff, () => 0.81, true);
    turn(name, (u) => cuff(u, 1), 104, 0.017);
    stitch(name, (u) => cuff(u, 0.12), 56);
    cord(
      name,
      seq(96, (u) => cuff(u, 0.06)),
      0.006,
      96,
    );
  }
}
