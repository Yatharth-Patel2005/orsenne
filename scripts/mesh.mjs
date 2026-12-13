import { occlude } from "./occlusion.mjs";
// All dimensions use the same garment-space units, with +Z facing the camera.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { mkdirSync } from "node:fs";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
const groups = new Map();
export function add(name, g, ao = () => 1) {
  if (!g.index)
    g.setIndex(
      Array.from({ length: g.attributes.position.count }, (_, i) => i),
    );
  let p = g.attributes.position,
    colors = [],
    uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      c = ao(x, y, z);
    colors.push(c, c, c);
    uv.push((z >= 0 ? x : -x) / 8 + 0.25 + (z < 0 ? 0.5 : 0), y / 4 + 0.5);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (!groups.has(name)) groups.set(name, []);
  groups.get(name).push(g);
}
export function panel(name, w, h, fn, ao, reverse = false) {
  const g = new T.BufferGeometry(),
    pos = [],
    idx = [];
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      pos.push(...fn(i / w, j / h));
      const a = i + j * (w + 1),
        b = a + w + 1;
      if (i < w && j < h) idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  // Closed rings must share vertices, including during normal updates after
  // a pull. A duplicated first column shows up as a vertical lighting seam.
  const row = w + 1;
  for (let k = 0; k < idx.length; k++) {
    if (idx[k] % row !== w) continue;
    const i = idx[k] * 3,
      j = i - w * 3;
    if (
      Math.abs(pos[i] - pos[j]) +
        Math.abs(pos[i + 1] - pos[j + 1]) +
        Math.abs(pos[i + 2] - pos[j + 2]) <
      1e-6
    )
      idx[k] -= w;
  }
  g.setIndex(reverse ? idx.reverse() : idx);
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  add(name, g, ao);
}
export function block(n, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
  add(
    n,
    new T.BoxGeometry(w, h, d)
      .rotateX(rx)
      .rotateZ(rz)
      .rotateY(ry)
      .translate(x, y, z),
  );
}
export function cord(n, points, r = 0.01, sects = points.length * 2) {
  add(
    n,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
      sects,
      r,
      6,
    ),
  );
}
export function logo(name, x, y, z, s, ry = 0) {
  // Two offset elliptical rings form the house's woven seal.
  for (const side of [-1, 1]) {
    const mark = new T.TorusGeometry(0.25 * s, 0.021 * s, 6, 32);
    mark
      .scale(0.77, 1, 1)
      .translate(side * 0.088 * s, 0, 0)
      .rotateZ(-0.3)
      .rotateY(ry)
      .translate(x, y, z);
    add(name, mark);
  }
}
export async function save(id, color, rough) {
  occlude(groups);
  const doc = new Document(),
    scene = doc.createScene(),
    buffer = doc.createBuffer();
  const attr = (type, data) =>
    doc.createAccessor().setType(type).setBuffer(buffer).setArray(data);
  for (const [key, geos] of groups) {
    const g = mergeGeometries(geos),
      role = key.split("_")[1];
    const c = new T.Color(
      {
        ink: 0x101115,
        cream: 0xe4d6b9,
        thread: 0xb48451,
        navy: 0x212133,
        silver: 0xaaa8a2,
        metal: 0x74767b,
        tag: 0x8e8275,
        white: 0xececea,
        rib: 0x202125,
        lining: 0x131519,
      }[role] ?? color,
    );
    const m = doc
      .createMaterial(key)
      .setBaseColorFactor([...c.toArray(), 1])
      .setMetallicFactor(role === "metal" ? 0.85 : 0)
      .setRoughnessFactor(
        role === "shell" ? rough : role === "metal" ? 0.24 : 0.66,
      )
      .setDoubleSided(true);
    const prim = doc
      .createPrimitive()
      .setMaterial(m)
      .setIndices(attr("SCALAR", g.index.array));
    for (const [k, name] of Object.entries({
      position: "POSITION",
      normal: "NORMAL",
      color: "COLOR_0",
      uv: "TEXCOORD_0",
    }))
      prim.setAttribute(
        name,
        attr(k === "uv" ? "VEC2" : "VEC3", g.attributes[k].array),
      );
    scene.addChild(
      doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)),
    );
  }
  mkdirSync("/tmp/orsenne", { recursive: true });
  await io.write("/tmp/orsenne/" + id + ".glb", doc);
  await doc.transform(
    meshopt({
      encoder: MeshoptEncoder,
      level: "medium",
      // Quantize the two halves on the same grid to keep their shared inseam closed.
      quantizationVolume: "scene",
      quantizePosition: 14,
      quantizeNormal: 10,
    }),
  );
  await io.write("public/models/" + id + ".glb", doc);
  groups.clear();
}
