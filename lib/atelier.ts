import * as T from "three";
import { Design, shades } from "./collection";
export const moods = [
  { name: "Studio", key: "#fffaf4", rim: "#ddeaff", tone: [1, 1, 1] },
  { name: "Sunset", key: "#ffab71", rim: "#ff5535", tone: [1.2, 0.8, 0.61] },
  { name: "Glacier", key: "#aacfff", rim: "#55ddff", tone: [0.7, 0.93, 1.27] },
];
export const displacement: Record<string, number[]> = {
  waist: [0, 0.42, 0],
  neck: [0, 0.64, 0],
  zipL: [-0.21, 0, 0.91],
  zipR: [0.21, 0, 0.91],
  slider: [0, 0, 1.02],
  cordL: [-0.19, 0.32, 0.68],
  cordR: [0.19, 0.32, 0.68],
  hem: [0, -0.49, 0],
  left: [-0.68, 0, 0],
  right: [0.68, 0, 0],
};
export function separate(model: T.Object3D, progress: number) {
  for (const part of model.children) {
    const move = displacement[part.name.split("_")[0]];
    if (!move) continue;
    part.userData.origin ??= part.position.clone();
    part.position
      .copy(part.userData.origin)
      .addScaledVector(new T.Vector3(...move), progress);
  }
  model.scale.setScalar(1 - 0.29 * progress);
}
export function cloneGarment(scene: T.Object3D) {
  const copy = scene.clone();
  copy.traverse((n) => {
    if (n instanceof T.Mesh) {
      n.material = n.material.clone();
      n.castShadow = n.receiveShadow = true;
    }
  });
  return copy;
}
export const roughness: Record<string, number> = {
  Nylon: 0.735,
  Fleece: 0.98,
  Twill: 0.89,
  Jersey: 0.87,
  Satin: 0.22,
};
// Two projected UV islands preserve print aspect ratio on both sides.
export async function clothMap(d: Design) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = shades[d.color];
  ctx.fillRect(0, 0, c.width, c.height);
  if (d.pattern === "Grid") {
    ctx.fillStyle = "#fafafaa1";
    for (let x = 0; x < 2048; x += 48) ctx.fillRect(x, 0, 2, 1024);
    for (let y = 0; y < 1024; y += 48) ctx.fillRect(0, y, 2048, 2);
  }
  if (d.pattern === "Stripe") {
    const breton = d.id === "marin";
    ctx.fillStyle = breton ? "#202438" : "#0a0d1390";
    for (let y = 0; y < 1024; y += breton ? 26 : 42)
      ctx.fillRect(0, y, 2048, breton ? 7 : 14);
  }
  if (d.pattern === "Dune") {
    for (let y = -50; y < 1100; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= 2048; x += 4)
        ctx.lineTo(
          x,
          y +
            19 * Math.sin(x * 0.04 + y * 0.01) +
            13 * Math.cos(x * 0.026 - y * 0.014),
        );
      ctx.strokeStyle = "#fcf5e992";
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }
  if (d.print) {
    const image = new Image();
    image.src = d.print;
    await image.decode();
    const ratio = (5.12 * d.scale) / Math.max(image.width, image.height),
      w = image.width * ratio,
      h = image.height * ratio;
    ctx.drawImage(
      image,
      (d.back ? 1536 : 512) + d.x * 2.56 - w / 2,
      512 - d.y * 2.56 - h / 2,
      w,
      h,
    );
  }
  return c;
}
// Leave room for the outer layer and its folded hem over the fly.
export const lowerFit = (id?: string) => ({
  y: id === "cap" ? -0.91 : -1.46,
  scale: [0.967, 1, 0.781] as [number, number, number],
});
export function mannequin(top: string, pose: number, bottom?: string) {
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({
    color: 0x897d70,
    metalness: 0.06,
    roughness: 0.72,
  });
  function shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    material = mat,
  ) {
    const m = new T.Mesh(new T.SphereGeometry(1, 24, 20), material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = angle;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  }
  // Charcoal display form and articulated forearms.
  const head = shape(0, 2.925, 0, 0.327, 0.466, 0.374);
  head.rotation.y = pose * 0.64;
  // A tapered oval head with a gently flattened face, like an atelier form.
  const points = head.geometry.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const taper = 1 + Math.min(0, y) * 0.31;
    points.setX(i, points.getX(i) * taper);
    points.setZ(i, Math.min(points.getZ(i), 0.88) - 0.14 * y);
  }
  head.geometry.computeVertexNormals();
  head.scale.z = 0.39;
  head.position.x = pose * 0.07;
  shape(0, 2.43, 0, 0.204, 0.48, 0.207);
  shape(0, 1.13, 0, 0.672, 1.128, 0.31);
  for (const s of [-1, 1]) {
    const short = ["rive", "dune", "nuit", "terre"].includes(top);
    if (short) {
      shape(s * 1.065, 1.532, 0, 0.216, 0.74, 0.213, s * 0.35);
      shape(s * 1.34, 0.426, 0.02, 0.17, 0.707, 0.173, s * 0.157);
    }
    shape(
      s *
        (top === "brume"
          ? 1.28
          : top === "serein"
            ? 1.316
            : short
              ? 1.425
              : 1.218),
      -0.285,
      top === "brume" ? 0.24 : top === "serein" ? 0.17 : short ? 0.08 : 0.178,
      0.115,
      0.311,
      0.158,
      -s * 0.11,
    );
    if (bottom === "cap") shape(s * 0.5, -2.27, 0, 0.197, 0.89, 0.197);
    if (bottom === "anse")
      shape(s < 0 ? -0.315 : 0.215, -3.061, 0.088, 0.228, 0.183, 0.515);
    else shape(s * 0.501, -3.061, 0.088, 0.315, 0.183, 0.515);
  }
  return g;
}
export function plinth() {
  const g = new T.Group();
  const base = new T.Mesh(
    new T.CylinderGeometry(2.11, 2.25, 0.18, 72),
    new T.MeshStandardMaterial({
      color: 0x918b81,
      metalness: 0.48,
      roughness: 0.38,
    }),
  );
  base.position.y = -3.319;
  base.receiveShadow = true;
  g.add(base);
  const loop = new T.Mesh(
    new T.TorusGeometry(2.102, 0.022, 8, 80),
    new T.MeshBasicMaterial({ color: 0xb4aa9c }),
  );
  loop.rotation.x = Math.PI / 2;
  loop.position.y = -3.23;
  g.add(loop);
  return g;
}
