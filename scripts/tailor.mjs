import { cut, setSleeve, turn, stitch } from "./sewing.mjs";
import { layer } from "./layers.mjs";
import { brume } from "./brume.mjs";
import { cargo } from "./cargo.mjs";
import { anse } from "./anse.mjs";
import { jersey } from "./jersey.mjs";
import { panel, block, cord, save } from "./mesh.mjs";
const { sin, cos, PI, abs, pow, sqrt, exp, max, min } = Math,
  tau = PI * 2;
const clamp = (x) => min(1, max(0, x)),
  bell = (x) => exp(-x * x),
  soft = (x, p) => Math.sign(x) * pow(abs(x), p);
const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const fold = (u, v) =>
  sin(13 * u + 9 * v + sin(7 * u)) +
  sin(27 * u - 6 * v + 2 * sin(13 * v + 4 * u)) * 0.55 +
  sin(54 * u + 7 * v + sin(11 * u + 5 * v)) * 0.29 +
  sin(91 * u - 15 * v) * 0.12;
// Compress the down along the stitch line. Tiny alternating puckers
// come from the gather of the face fabric, strongest beside the seam.
function quilting(t, a) {
  const wave = abs(sin(PI * t));
  const edge = bell(wave * 2.5);
  const gathering = fold(a + 0.046 * sin(6 * a + 1.3 * t), t * 0.42);
  return (
    0.094 * wave ** 0.46 +
    (0.0049 + 0.017 * edge) * gathering +
    0.003 * sin(8 * a + 1.6 * t) +
    0.006 * sin(17 * a + sin(4 * t))
  );
}
function top(id) {
  const vest = id === "dune",
    low = vest ? -1.16 : -0.91;
  const rows = vest ? 4.12 : 3.13;
  const baffle = (a, v) =>
    v * rows +
    0.071 * sin(2 * a + 2.9 * v) +
    0.039 * sin(a * 3 - 2 * v) -
    0.09 * sin(a) ** 2;
  const body = (u, v) => {
    const a = u * tau,
      s = sin(a),
      c = cos(a),
      y = low + v * (1.102 - low);
    const seam = clamp((v - 0.742) / 0.258);
    const t = baffle(a, v);
    const tension =
      0.017 * sin(15 * a + sin(10 * v)) * bell((v - 0.19) * 7) +
      0.012 * cos(12 * a - 4 * v) * bell((v - 0.71) * 7);
    const q =
      (quilting(t, a) *
        (vest ? 0.71 : 1) *
        (1 - 0.87 * bell(s * 5) * max(0, c)) +
        0.044 * bell(s * 5) * max(0, c) +
        tension) *
      (1 - seam);
    const w =
      (vest ? 0.889 : 1.008) +
      0.036 * sin(PI * v) -
      0.101 * bell(v * 19) -
      (vest ? 0.48 : 0.61) * seam ** 1.7 -
      (vest ? 0.07 * bell((v - 0.665) / 0.19) : 0);
    const d =
      (vest ? 0.454 : 0.51) +
      0.03 * sin(v * PI) -
      0.073 * bell(v * 23) -
      0.112 * seam ** 1.82;
    return [
      soft(s, 0.86) * (w + q),
      y -
        0.056 * c * seam -
        0.043 * max(0, c) * sin(v * PI) +
        0.017 * sin(5 * a + v * 3) * (1 - v),
      soft(c, 0.77) * (d + q),
    ];
  };
  for (const half of [0, 1]) {
    const name = half ? "frontL_shell" : "frontR_shell";
    const lined = name.replace("shell", "lining");
    const facing = (fn) => (u, v) => {
      const [x, y, z] = fn(u, v);
      return [x * 0.936, y, z * 0.864];
    };
    // Anchor each fine stitch channel to the curved down panel.
    for (let row = 1; row < (vest ? 4 : 3); row++) {
      for (const back of [false, true]) {
        const section = row >= 2 ? 0.138 : 0.25;
        cord(
          name,
          seq(57, (u) => {
            const a = half * 0.5 + (back ? 0.5 - u * section : u * section);
            let t = row / rows;
            for (let j = 0; j < 5; j++) t += (row - baffle(a * tau, t)) / rows;
            const p = body(a, t);
            p[2] += (half === 0 ? !back : back) ? 0.018 : -0.018;
            return p;
          }),
          0.004,
          57,
        );
      }
    }
    const ao = (x, y) =>
      0.99 -
      (vest ? 0.055 : 0.3) * bell((abs(x) - 0.98) / 0.2) -
      0.23 * bell((y - 1.06) / 0.12) -
      0.18 * bell((y - low) / 0.055);
    if (!vest) {
      const side = half ? -1 : 1,
        shell = (a, v) => body(a / tau, v);
      cut(name, side, shell, 0.434, 0.924, 0.722, ao, 127);
      cut(lined, side, facing(shell), 0.434, 0.924, 0.722, () => 0.62, 76);
      continue;
    }
    // The edges meet above and below each armhole. Compress the quilting
    // into the binding instead of sealing the side with a solid surface.
    for (const back of [false, true]) {
      function armEdge(u, v) {
        const radius = 0.098 * sqrt(max(0, 1 - ((v - 0.681) / 0.232) ** 2));
        const w = 0.25 - radius;
        const p = body(half * 0.5 + (back ? 0.5 - w * (1 - u) : w * u), v);
        p[0] *= 1 - 0.032 * bell((back ? u : 1 - u) * 24) * radius * 10;
        return p;
      }
      panel(name, 51, 126, armEdge, ao);
      panel(lined, 48, 91, facing(armEdge), () => 0.61);
      panel(name, 72, 4, (u, v) => {
        const at = back ? 0 : 1,
          h = 0.449 + 0.464 * u;
        return armEdge(at, h).map(
          (x, k) => x * (1 - v) + facing(armEdge)(at, h)[k] * v,
        );
      });
      cord(
        name,
        seq(70, (v) => armEdge(back ? 0 : 1, 0.449 + 0.464 * v)),
        0.018,
        70,
      );
    }
  }
  const hem = (u, v) => {
    const p = body(u, 0);
    return [p[0] * (1 - 0.046 * v), p[1] - 0.059 * v, p[2] * (1 - 0.047 * v)];
  };
  panel("hem_shell", 152, 5, hem, () => 0.79, true);
  cord(
    "hem_shell",
    seq(152, (u) => hem(u, 0.37)),
    0.0045,
    152,
  );
  turn("hem_shell", (u) => hem(u, 1), 152, 0.087);
  // Open standing funnel collar, with a rolled edge and inset lining.
  const collar = (u, v, inside = false) => {
    const a = (u - 0.5) * (tau - 0.064 - 0.19 * v) + PI;
    const r = inside
      ? -0.066
      : 0.005 * fold(a, v) + 0.05 * sin(v * PI) + 0.011 * sin(a * 5 + v * 2);
    return [
      sin(a) * (0.46 + 0.091 * v + r),
      0.922 + (vest ? 0.492 : 0.607) * v - 0.092 * cos(a) + 0.021 * sin(a * 3),
      cos(a) * (0.439 + 0.066 * v + r) - 0.02 * v,
    ];
  };
  panel("neck_shell", 105, 32, collar);
  for (const h of [0.092, 0.94, 0.98])
    cord(
      "neck_shell",
      seq(108, (u) => collar(u, h)),
      0.005,
      108,
    );
  panel("neck_lining", 105, 10, (u, v) => collar(u, v, true), undefined, true);
  for (const edge of [0, 1])
    panel("neck_shell", 100, 5, (u, v) =>
      collar(u, edge).map((a, i) => a * (1 - v) + collar(u, edge, true)[i] * v),
    );
  for (const side of [0, 1])
    cord(
      "neck_ink",
      seq(24, (t) => collar(side, t)),
      0.023,
    );
  stitch("neck_shell", (u) => collar(u, 0.88), 136, 0.004);
  const zipper = (t) => {
    const p = body(0, t * 0.973);
    return [0, p[1], p[2] + 0.024];
  };
  for (const side of [-1, 1]) {
    const prefix = side > 0 ? "zipR" : "zipL";
    stitch(
      prefix + "_ink",
      (t) => {
        const [, y, z] = zipper(t);
        return [side * 0.033, y, z + 0.011];
      },
      102,
      0.0038,
    );
    panel(
      prefix + "_ink",
      3,
      104,
      (u, v) => {
        const [, y, z] = zipper(v);
        return [side * 0.052 * u, y, z + 0.012 * cos((u * PI) / 2)];
      },
      undefined,
      side < 0,
    );
    cord(
      prefix + "_ink",
      seq(92, (t) => {
        const [, y, z] = zipper(t);
        return [side * 0.046, y, z + 0.006];
      }),
      0.007,
      92,
    );
    for (let i = 0; i < 92; i++) {
      const [, y, z] = zipper((i + (side > 0 ? 0.34 : 0)) / 92);
      block(prefix + "_metal", side * 0.009, y, z + 0.015, 0.019, 0.009, 0.013);
    }
  }
  const [x, y, z] = zipper(0.98);
  block("slider_metal", x, y, z + 0.029, 0.075, 0.095, 0.035);
  block(
    "slider_ink",
    x + 0.009,
    y - 0.113,
    z + 0.083,
    0.057,
    0.224,
    0.028,
    0.07,
  );
  block("slider_tag", x + 0.016, y - 0.2, z + 0.102, 0.05, 0.036, 0.009, 0.07);
  for (const s of [-1, 1]) {
    const welt = (t) => {
      const p = body((s * (0.127 - 0.043 * t) + 1) % 1, 0.072 + t * 0.258);
      return [p[0] + s * 0.007, p[1], p[2] + 0.011];
    };
    const seam = (u, v) => {
      const p = welt(v);
      const x = (u - 0.5) * 0.106;
      p[0] += s * x;
      p[1] += 0.34 * x;
      p[2] += 0.016 * sin(u * PI) - 0.58 * x;
      return p;
    };
    panel("torso_shell", 8, 44, seam, () => 0.89, s < 0);
    for (const edge of [0.045, 0.955])
      cord(
        "torso_shell",
        seq(45, (t) => seam(edge, t)),
        0.005,
        45,
      );
    cord("torso_ink", seq(41, welt), 0.018);
    cord(
      "torso_metal",
      seq(41, (t) => {
        const p = welt(t);
        p[2] += 0.023;
        return p;
      }),
      0.005,
    );
    const p = welt(0.94);
    block(
      "torso_ink",
      p[0],
      p[1] - 0.078,
      p[2] + 0.032,
      0.045,
      0.177,
      0.019,
      s * 0.14,
    );
  }
  if (!vest)
    for (const s of [-1, 1]) {
      const name = s === 1 ? "right" : "left";
      const sleeve = (u, v) => {
        const a = u * tau,
          dx = sin(a),
          dz = cos(a);
        const cap = sqrt(max(0, 1 - clamp((v - 0.721) / 0.279) ** 1.6));
        const t = v * 4.12 + 0.17 * sin(a + s + v * 5) + 0.052 * cos(3 * a + v);
        const q =
          quilting(t, a + s) +
          0.042 * sin(14 * v + sin(a * 3) + s) * bell((v - 0.33) * 6);
        const r =
          (0.245 + 0.089 * v + 0.055 * bell((v - 0.227) * 7) + q * 0.92) * cap;
        const cx = 1.3 - 0.61 * v ** 1.74 + 0.105 * sin(PI * v * 1.48);
        const cy = -1.114 + 2.027 * v;
        return [
          s * cx + dx * r,
          cy + dx * s * r * 0.23 + 0.022 * sin(a * 3 + v * 7) * cap,
          0.235 * (1 - v) ** 2 + dz * r * 1.17,
        ];
      };
      setSleeve(
        name + "_shell",
        s,
        (a, v) => body(a / tau, v),
        sleeve,
        0.434,
        0.924,
        0.722,
        0.076,
      );
      stitch(name + "_shell", (u) => sleeve(u, 0.018), 78, 0.004);
      panel(
        name + "_shell",
        76,
        10,
        (u, v) => {
          const base = sleeve(u, 0),
            a = tau * u,
            r = 0.213 + 0.006 * cos(a * 33);
          const t = 1 - (1 - v) ** 4;
          return [
            base[0] * (1 - t) + (s * 1.3 + r * sin(a)) * t,
            base[1] - 0.128 * v,
            base[2] * (1 - t) + (0.235 + (r + 0.033) * cos(a)) * t,
          ];
        },
        () => 0.69,
        true,
      );
    }
}
for (const [id, color, rough] of [
  ["orme", 0x44493a, 0.897],
  ["vol", 0x212839, 0.72],
  ["roux", 0x66272b, 0.94],
  ["marin", 0xe3decd, 0.89],
  ["serein", 0xa51318, 0.735],
  ["brume", 0x303030, 0.94],
  ["rive", 0xe3decd, 0.91],
  ["dune", 0xdad1bd, 0.735],
  ["lande", 0x45413e, 0.89],
  ["nuit", 0x303035, 0.88],
  ["terre", 0x503227, 0.9],
  ["anse", 0x766d67, 0.98],
  ["selve", 0x526172, 0.89],
  ["sol", 0xc3ae8e, 0.89],
  ["piste", 0x652531, 0.91],
  ["cap", 0x343236, 0.89],
]) {
  if (process.argv[2] && process.argv[2] !== id) continue;
  if (id === "anse") anse();
  else if (["lande", "cap", "piste", "sol", "selve"].includes(id)) cargo(id);
  else if (["rive", "nuit", "terre"].includes(id)) jersey(id);
  else if (["orme", "vol", "roux", "marin"].includes(id)) layer(id);
  else if (id === "brume") brume();
  else top(id);
  await save(id, color, rough);
}
