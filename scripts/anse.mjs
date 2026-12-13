import { stitch } from "./sewing.mjs";
// Draft in the coordinate system of the 580 × 725 studio portrait.
// Rows follow the waist, fork, bent knees and stacked fleece over each ankle.
import { panel, cord } from "./mesh.mjs";
const { sin, cos, abs, PI, exp, sqrt, max, min } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x) => max(0, min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const bell = (x) => exp(-x * x);
const unit = 194;
const xyz = (x, y, z) => [(x - 290) / unit, (326 - y) / unit, z / unit];

// Shape-preserving cubic interpolation along the grain.
function profile(rows) {
  const slope = (i, k) =>
    (rows[i + 1][k] - rows[i][k]) / (rows[i + 1][0] - rows[i][0]);
  const tangent = (i, k) => {
    if (!i) return slope(i, k);
    if (i === rows.length - 1) return slope(i - 1, k);
    const a = slope(i - 1, k),
      b = slope(i, k);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  return (y) => {
    let i = 0;
    while (i < rows.length - 2 && y > rows[i + 1][0]) i++;
    const a = rows[i],
      b = rows[i + 1],
      h = b[0] - a[0],
      t = clamp((y - a[0]) / h);
    return a.slice(1).map((x, j) => {
      const k = j + 1;
      return (
        mix(x, b[k], ease(t)) +
        h * t * (1 - t) * ((1 - t) * tangent(i, k) - t * tangent(i + 1, k))
      );
    });
  };
}
// Height, left edge, left inseam, right inseam, right edge, depth, centre in Z.
const cut = profile([
  [58, 193, 306, 306, 414, 64, 0],
  [81, 182, 305, 305, 425, 70, 0],
  [120, 171, 303, 303, 430, 78, -1],
  [165, 164, 300, 300, 431, 82, -3],
  [210, 156, 295, 295, 432, 79, -2],
  [227, 154, 291, 297, 433, 76, 0],
  [265, 149, 282, 295, 433, 74, 2],
  [342, 146, 268, 301, 428, 70, 4],
  [398, 150, 264, 306, 422, 67, 11],
  [425, 156, 265, 302, 420, 65, 14],
  [466, 153, 277, 293, 416, 64, 9],
  [502, 154, 280, 287, 413, 62, 1],
  [541, 160, 282, 286, 407, 61, -3],
  [564, 169, 277, 290, 398, 56, -7],
  [575, 182, 268, 296, 387, 47, -6],
  [583, 194, 260, 298, 372, 37, -5],
  [587, 197, 259, 299, 366, 34, -5],
]);
const waist = (s, a, y) => {
  const x = sin(a * 0.5),
    z = cos(a * 0.5);
  const t = (y - 29) / 29;
  const r =
    0.8 * sin(a * 37) +
    0.45 * cos(a * 63) +
    0.8 * sin(PI * t) +
    0.48 * cos(6 * PI * t);
  return xyz(
    306 + s * x * (110 + t * 3 + r),
    y + 2 * sin(a * 1.5) * t,
    z * (63 + t + r),
  );
};
function drape(s, a, y) {
  const [left, l, r, right, depth, centre] = cut(y);
  const inner = s < 0 ? l : r,
    outer = s < 0 ? left : right;
  const fork = ease((y - 91) / 119);
  const width = mix(sin(a * 0.5), 0.5 - 0.5 * cos(a), fork);
  // Blend depths at the same horizontal station. Interpolating angles
  // instead would pinch the fabric where the hip separates into two legs.
  const z =
    (a < PI ? 1 : -1) *
    sqrt(max(0, 1 - width)) *
    mix(sqrt(1 + width), 2 * sqrt(width), fork);
  const x = mix(inner, outer, width);
  const side = -cos(a);
  const front = max(0, z),
    back = max(0, -z);
  // Contoured folds taken from the portrait. Distance and falloff are in
  // pattern units so the crease line remains fixed while the mesh flexes.
  const ridge = (axis, radius, at, length) =>
    bell((x - axis) / radius) * bell((y - at) / length);
  const waistFade =
    bell((y - 64) / 53) *
    (1 - 0.91 * ease((a - 1.15) / 0.48) * ease((3.4 - a) / 0.4));
  const seat = bell((y - 154) / 87);
  let f =
    1.4 * sin(5 * a + 0.012 * y + s) +
    1.06 * sin(9 * a - 0.008 * y) +
    0.44 * sin(14 * a + 0.018 * y);
  f +=
    waistFade *
    (2.55 * sin(14 * a + 0.014 * y) +
      1.6 * sin(25 * a - 0.009 * y) +
      1.4 * cos(33 * a + 0.028 * y));
  f += seat * back * 2.5 * cos(4 * a + y * 0.026);
  if (s < 0) {
    f +=
      front *
      (6 * ridge(223 - 0.13 * (y - 130), 20, 206, 157) -
        6.4 * ridge(275 - 0.196 * (y - 290), 9, 316, 115) +
        12 * ridge(220 + 0.61 * (y - 356), 10, 370, 65) -
        6 * ridge(206 + 0.59 * (y - 362), 18, 385, 54) +
        7 * ridge(183 + 0.19 * (y - 330), 24, 376, 149) +
        11 * ridge(233 + 0.75 * (y - 508), 9, 508, 69) -
        9 * ridge(230 + 0.77 * (y - 520), 15, 516, 62));
  } else {
    f +=
      front *
      (12 * ridge(392 - 0.16 * (y - 350), 10, 323, 215) -
        8 * ridge(366 - 0.179 * (y - 350), 23, 315, 210) +
        5.2 * ridge(353 + 0.063 * (y - 142), 11, 146, 126) -
        9 * ridge(310 + 0.65 * (y - 455), 20, 455, 48) +
        9 * ridge(329 - 0.57 * (y - 493), 23, 488, 67) +
        2 * ridge(415 - 0.12 * (y - 326), 12, 323, 173));
  }
  // Compression at the ankle and behind the knee.
  const bunched = bell((y - 553) / 34);
  const knee = bell((y - 409) / 47);
  f += knee * (back * 6 + 2) * sin(0.085 * y + 2.1 * sin(2 * a + s));
  f +=
    bunched *
    (3.8 * sin(y * 0.128 + 1.5 * sin(a * 2 + s)) +
      2.2 * sin(y * 0.215 + a * 3 + s));
  f +=
    bell((y - 576) / 21) * (4.5 * sin(12 * a + 0.021 * y) + 2.8 * sin(21 * a));
  f *= ease((y - 58) / 15) * ease((587 - y) / 12);

  const gather = ease((y - 58) / 66);
  const radial = mix(sin(a * 0.5), side, gather);
  const avoidCrossing = radial < 0 ? ease((y - 216) / 98) * 0.54 : 1;
  const dx = f * radial * avoidCrossing * (1 - 0.48 * bell((y - 550) / 40));
  const dy =
    bell((y - 576) / 24) *
    (4 * sin(3 * a + s) + 2 * cos(8 * a)) *
    ease((587 - y) / 11);
  const seam = bell(min(a, 2 * PI - a) * 19);
  const zz = centre + z * (depth + f * ease(width * 9) - seam * 1.8);
  const p = xyz(x + s * dx, y + dy, zz);
  const top = waist(s, a, 58);
  return p.map((v, k) =>
    mix(top[k] - (k === 1 ? (y - 58) / unit : 0), v, ease((y - 58) / 15)),
  );
}
function cuff(s, a, t) {
  const y = 582 + 39 * t;
  const radius =
    (s < 0 ? 33 : 35) -
    2.6 * t +
    1.7 * cos(PI * t) +
    0.68 * sin(a * 40) +
    0.45 * cos(a * 5 + 0.84 * t);
  return xyz(
    (s < 0 ? 228 : 333) + s * (radius * -cos(a) - 2 * t),
    y + sin(a * 2) + 0.9 * cos(a * 3),
    -5 + sin(a) * radius,
  );
}
export function anse() {
  for (const s of [-1, 1]) {
    const name = (s > 0 ? "right" : "left") + "_shell";
    for (const y of [36, 51])
      stitch("waist_shell", (t) => waist(s, t * 2 * PI, y), 93, 0.0036);
    stitch(
      name,
      (t) => drape(s, mix(1.64, 2.78, t) - 0.112, 60 + 90 * t),
      36,
      0.0038,
    );
    stitch(name, (t) => cuff(s, 2 * PI * t, 0.77), 65);
    const shade = (x, y, z) => {
      const inner = abs(x - (0.068 - 0.052 * (1 - y)));
      return (
        0.98 -
        0.57 * bell(inner / 0.103) * bell((y - 0.57) / 0.67) -
        (s > 0 ? 0.27 * bell((x - 0.19) / 0.14) * bell((y - 0.2) / 0.86) : 0) -
        0.16 * bell((y - 1.37) / 0.1) -
        0.36 * bell((y + 1.306) / 0.054)
      );
    };
    panel(
      name,
      96,
      157,
      (u, v) => drape(s, 2 * PI * u, mix(58, 587, v)),
      shade,
      s > 0,
    );
    // Fold fabric inward to close the join over each ribbed cuff.
    panel(
      name,
      96,
      5,
      (u, v) =>
        drape(s, 2 * PI * u, 587).map((p, k) =>
          mix(p, cuff(s, 2 * PI * u, 0)[k], v),
        ),
      () => 0.42,
      s > 0,
    );
    panel(
      name,
      160,
      12,
      (u, v) => cuff(s, 2 * PI * u, v),
      (x, y) => 0.67 - 0.36 * bell((y + 1.31) / 0.05),
      s > 0,
    );
    // Ribbed waistband with a turned inner facing.
    panel(
      "waist_shell",
      112,
      19,
      (u, v) => waist(s, u * 2 * PI, mix(29, 58, v)),
      () => 0.8,
      s > 0,
    );
    panel(
      "waist_shell",
      112,
      9,
      (u, v) => {
        const p = waist(s, u * 2 * PI, 29);
        p[0] = mix(p[0], 0.082, 0.047 * ease(v * 3));
        p[1] += 0.009 * sin(PI * min(1, v * 3)) - 0.165 * v * v;
        p[2] *= 1 - 0.067 * ease(v * 3);
        return p;
      },
      (x, y) => 0.15 + 0.47 * ease((y - 1.49) / 0.04),
      s < 0,
    );
    // Tonal double-needle construction on side seams and binding.
    const trace = (count, fn, r = 0.0035) =>
      cord(
        name,
        Array.from({ length: count + 1 }, (_, i) => fn(i / count)),
        r,
        count,
      );
    for (const da of [-0.04, 0.04])
      trace(132, (t) => drape(s, PI + da, 58 + t * 529));
    for (const h of [0.18, 0.92]) trace(98, (u) => cuff(s, u * 2 * PI, h));
    for (const h of [33, 54])
      cord(
        "waist_shell",
        Array.from({ length: 109 }, (_, i) => waist(s, (i / 108) * 2 * PI, h)),
        0.004,
        108,
      );
    trace(54, (t) => drape(s, mix(1.64, 2.78, t) - 0.08, 60 + 90 * t), 0.004);
    // Slanted pocket opening and rolled welt.
    panel(
      name,
      9,
      65,
      (u, t) => {
        const a = mix(1.64, 2.78, t) + 0.105 * (u - 0.5);
        const p = drape(s, a, 60 + 90 * t);
        const height =
          0.002 + 0.01 * sin(PI * u) * ease(t * 14) * ease((1 - t) * 16);
        p[0] += height * s * sin(a * 0.5);
        p[2] += height * cos(a * 0.5);
        return p;
      },
      () => 0.84,
      s > 0,
    );
  }
}
