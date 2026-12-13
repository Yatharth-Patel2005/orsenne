import { turn, stitch } from "./sewing.mjs";
import { patch, spreadCollar, stud } from "./finishing.mjs";
import { panel, cord, logo } from "./mesh.mjs";
const { sin, cos, PI, abs, sqrt, exp, max, min } = Math;
const bell = (x) => exp(-x * x),
  mix = (a, b, t) => a + (b - a) * t;
const clamp = (x) => min(1, max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const points = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// Folds radiate from the points where fabric catches on the hips.
// Each curve contributes a roll and a narrow return on the shadow side.
function tension(x, v, face) {
  const s = face > 0 ? 1 : -1;
  const crease = (line, at, w, length, depth) => {
    const d = (v - line) / w;
    return (
      depth *
      bell((x - at) / length) *
      (bell(d) - 0.68 * bell((d + 1.1) * 1.42))
    );
  };
  const u = abs(x);
  const grain =
    x +
    0.065 * s * cos(3.4 * v + x) +
    0.046 * sin(v * 5 + 3 * x) +
    0.075 * v * v * s;
  const falls =
    0.018 * sin(10 * grain - 0.8 * s) +
    0.008 * sin(19 * grain + v * 6) +
    0.007 * cos(37 * grain + v * 4);
  const shoulder =
    0.04 * bell((u - 0.69 + 0.12 * v) / 0.097) * bell((v - 0.72) / 0.35);
  const underarm =
    -0.035 *
    bell((u - 0.83 + 0.16 * (v - 0.44)) / 0.06) *
    bell((v - 0.49) / 0.29);
  const pockets =
    crease(
      0.217 - 0.29 * (x + 0.82) + 0.065 * (x + 0.8) ** 2,
      -0.73,
      0.029,
      0.36,
      0.076,
    ) +
    crease(0.124 - 0.19 * (x + 0.84), -0.76, 0.014, 0.2, 0.035) +
    crease(
      0.274 - 0.14 * (x + 0.64) + 0.055 * sin(x * 4),
      -0.75,
      0.046,
      0.4,
      0.036,
    ) +
    crease(0.25 + 0.41 * (x - 0.83), 0.81, 0.06, 0.28, 0.067) +
    crease(0.413 + 0.52 * (x - 0.81), 0.82, 0.034, 0.21, 0.024) +
    crease(0.11 + 0.05 * (x - 0.72), 0.77, 0.019, 0.21, 0.019);
  const neck =
    0.033 *
    bell((x - 0.215 * s + 0.39 * (1 - v)) / 0.085) *
    bell((v - 0.86) / 0.23);
  const wrinkles =
    (0.004 * sin(53 * x + 3 * sin(4 * v) + v * 7) +
      0.003 * sin(73 * x + sin(v * 13))) *
    (0.18 + 0.82 * bell((v - 0.08) / 0.105) + 0.58 * bell((v - 0.89) / 0.12));
  return (
    wrinkles +
    falls * (0.23 + 0.56 * u + 0.39 * bell(v * 7)) +
    shoulder +
    underarm +
    neck +
    pockets * (face > 0 ? 0.86 : 0.34) * ease(v * 10) +
    0.014 * sin(28 * v + 1.6 * s - 6 * x + sin(8 * x)) * bell((v - 0.18) / 0.2)
  );
}
export function jersey(id = "rive") {
  const polo = id === "terre",
    pocket = id === "nuit",
    base = id === "rive";

  const armhole = polo ? 0.54 : pocket ? 0.49 : 0.447,
    edge = polo ? 0.31 : 0.342;
  function chest(x, v, face) {
    const u = abs(x),
      neck = sqrt(max(0, 1 - (x / edge) ** 2)),
      rise = clamp((v - armhole) / (1 - armhole));
    const top =
      1.197 -
      0.277 * u ** 1.78 -
      0.068 * u ** 9 -
      (face > 0 ? 0.228 : 0.068) * neck;
    const hem =
      (pocket ? -1.182 : -1.32) +
      (base ? 0.123 : 0.025) * u ** 3 +
      0.024 * sin(x * 4 + 0.65) +
      0.007 * sin(10 * x) +
      (base ? 0.061 : 0.01) * bell((x + 0.84) * 8);
    const y = mix(hem, top, v) + 0.016 * x * sin(4 * v);
    const weight = base ? 1 : polo ? 0.44 : 0.56;
    const slack =
      (tension(x, v, face) * weight +
        0.021 * sin(9 * x - 2 * v) * bell((v - 0.4) * 3) +
        0.021 * bell((x + 0.49 + 0.24 * v) / 0.07) * bell((v - 0.43) / 0.32) -
        0.036 * bell((x - 0.75 + 0.21 * v) / 0.054) * bell((v - 0.37) / 0.29)) *
      ease((1 - v) * 12);
    const w =
      (polo ? 0.814 : pocket ? 0.992 : 0.943) +
      0.061 * sin(PI * v) +
      0.066 * rise ** 2 -
      (base ? 0.044 : 0.012) * bell((v - 0.136) / 0.123) +
      0.014 * cos(26 * v + x * 4) * bell((v - 0.16) / 0.24);
    const arm = 0.288 * sin(PI * rise) ** 1.24;
    const depth =
      (0.357 + 0.044 * sin(PI * v) + slack) *
        sqrt(max(0, 1 - u ** 5)) *
        (1 - rise ** 4) ** 0.55 +
      rise ** 4 * neck * 0.246 +
      arm * u ** 8;
    return [
      x * w + 0.018 * sin(5 * v) * (1 - v),
      y,
      face * depth + 0.02 * sin(5 * v + 3 * x) * (1 - v),
    ];
  }
  // Densify the vertical side seams without starving the chest of vertices.
  const across = (u) => sin(PI * (u - 0.5));
  for (const face of [-1, 1]) {
    panel(
      "torso_shell",
      base ? 132 : 110,
      base ? 106 : 96,
      (u, v) => chest(across(u), v, face),
      undefined,
      face < 0,
    );
    // Turned hems and twin needle topstitch.
    const band = (u, v) => {
      const p = chest(across(u), v * 0.038, face);
      p[2] += face * (0.003 + 0.004 * sin(PI * v)) * sin(PI * u);
      return p;
    };
    panel("hem_shell", 120, 5, band, () => 0.985, face < 0);
    turn("hem_shell", (u) => band(u, 0), 120, 0.025);
    for (const v of [0.68, 0.88])
      stitch("hem_shell", (u) => band(u, v), 94, 0.0029);
    for (const v of [0.04])
      cord(
        "hem_shell",
        points(120, (u) => band(u, v)),
        v === 0.04 ? 0.0045 : 0.0025,
        120,
      );
    const collar = (u, v) => {
      const a = u * PI,
        p = chest(-edge * cos(a), 1, face);
      return [
        p[0] * (1 - 0.117 * v),
        p[1] + (0.074 - 0.042 * cos(a) ** 6) * v,
        p[2] * (1 - 0.154 * v) + face * 0.009 * sin(a) * sin(PI * v),
      ];
    };
    panel(
      "neck_shell",
      136,
      9,
      collar,
      (x, y, z) => 0.88 + 0.105 * cos(328 * x + 112 * z),
      face < 0,
    );
    turn("neck_shell", (u) => collar(u, 1), 115, 0.046);
    panel(
      "neck_shell",
      115,
      8,
      (u, v) => {
        const p = collar(u, v);
        return [p[0] * 0.954, p[1], p[2] * 0.954];
      },
      () => 0.68,
      face > 0,
    );
    stitch("neck_shell", (u) => collar(u, 0.19), 49, 0.0038);
    for (const v of [0, 1])
      cord(
        "neck_shell",
        points(86, (u) => collar(u, v)),
        v === 0.09 ? 0.0025 : 0.0065,
        86,
      );
    // Reinforced shoulder seam from binding to dropped armhole.
    for (const s of [-1, 1])
      cord(
        "torso_shell",
        points(44, (u) => chest(s * mix(edge, 1, u), 1, face)),
        0.004,
        44,
      );
  }
  if (pocket)
    patch("torso_shell", (u, v) =>
      chest(0.253 + 0.442 * u, 0.511 + 0.207 * v, 1),
    );
  if (polo) {
    spreadCollar(0.97);
    const placket = (u, v) => {
      const p = chest((u - 0.5) * 0.138, 0.745 + 0.255 * v, 1);
      p[2] += 0.025;
      return p;
    };
    panel("torso_shell", 8, 28, placket, () => 0.82);
    for (const t of [0.18, 0.5, 0.843]) stud("torso_rib", placket(0.5, t));
  }
  // A woven house label sewn inside the back neck.
  panel("neck_ink", 24, 6, (u, v) => [
    (u - 0.5) * 0.202,
    1.055 + 0.072 * v,
    -0.245 - 0.08 * (1 - v) ** 0.55 + 0.008 * cos(2 * PI * u),
  ]);
  logo("neck_white", 0, 1.092, -0.273, 0.094);
  for (const side of [-1, 1]) {
    const name = (side < 0 ? "left" : "right") + "_shell";
    function sleeve(u, v) {
      const a = 2 * PI * u,
        c = cos(a),
        t = sin(a);
      const ring = chest(
        side,
        armhole + (1 - armhole) * (u <= 0.5 ? 2 * u : 2 - 2 * u),
        u < 0.5 ? 1 : -1,
      );
      const angle = a + 0.14 * sin(PI * v) + 0.13 * side;
      const ripple =
        0.025 * sin(5 * angle + v) +
        0.014 * sin(8 * angle - 2 * v) +
        0.005 * sin(15 * angle + 3 * v);
      const pinch = 0.047 * bell((c - 0.45 + 0.13 * v) / 0.24) * t;
      const flare = sin(PI * v);
      return [
        mix(
          ring[0],
          side *
            ((polo ? 1.064 : 1.216) - ((polo ? 0.256 : 0.282) + ripple) * c),
          v,
        ) +
          side * 0.026 * flare * (1 - c) -
          side * 0.026 * flare * c,
        mix(
          ring[1],
          (polo ? -0.011 : pocket ? -0.184 : -0.331) -
            (polo ? 0.063 : 0.103) * c +
            0.021 * sin(3 * a + side),
          v,
        ) +
          0.029 * flare * c +
          0.026 * sin(5 * a + side) * flare,
        mix(ring[2], 0.052 + (0.253 + ripple) * t, v) +
          flare *
            (t * 0.037 +
              pinch +
              0.012 * sin(14 * v + 4 * a) +
              0.009 * sin(9 * a + 2.5 * v)),
      ];
    }
    panel(name, 84, 53, sleeve, undefined, side > 0);
    stitch(name, (u) => sleeve(u, 0.94), 77);
    stitch(name, (u) => sleeve(u, 0.91), 77);
    for (const v of [0.005, 1])
      cord(
        name,
        points(84, (u) => sleeve(u, v)),
        v === 1 || v === 0.005 ? 0.005 : 0.0026,
        84,
      );
    panel(
      name,
      84,
      5,
      (u, v) => {
        const p = sleeve(u, 1 - v * 0.085);
        p[2] -= 0.008 * sin(u * PI * 2);
        p[0] += 0.008 * side * cos(u * PI * 2);
        return p;
      },
      () => 0.69,
      side > 0,
    );
  }
}
