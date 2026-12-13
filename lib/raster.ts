// Canvas2D fallback for browsers without WebGL 2. Rasterize the same decoded
// indexed surfaces into an orthographic depth buffer, only when the view changes.
import * as T from "three";
import { Design, shades } from "./collection";
import { magnification } from "./handling";
import { moods, roughness } from "./atelier";
import { fibres, setGrain } from "./textiles";
type Surface = {
  coords?: Float32Array;
  mesh: T.Mesh;
  design?: Design;
  pixels?: Uint8ClampedArray;
};
export type CameraState = { yaw: number; pitch: number; zoom: number };
export function surfaces(
  object: T.Object3D,
  design?: Design,
  pixels?: Uint8ClampedArray,
) {
  const list: Surface[] = [];
  object.traverse((n) => {
    if (n instanceof T.Mesh)
      list.push(
        n.name.endsWith("_shell") ? { mesh: n, design, pixels } : { mesh: n },
      );
  });
  return list;
}
export function draw(
  parts: Surface[],
  cam: CameraState,
  w: number,
  h: number,
  light = 0,
  room = false,
) {
  const out = new Uint8ClampedArray(4 * w * h),
    depth = new Float32Array(w * h).fill(-Infinity);
  const scale =
    cam.zoom *
    magnification(w, h, room, parts.find((part) => part.design)?.design?.id);
  const eye = new T.Matrix4()
    .makeRotationX(cam.pitch)
    .multiply(new T.Matrix4().makeRotationY(cam.yaw));
  const tone = moods[light].tone;
  const pt = new T.Vector3(),
    norm = new T.Vector3();
  for (const part of parts) {
    const { mesh, design, pixels } = part;
    if (design) setGrain(mesh);
    const geo = mesh.geometry,
      attr = geo.attributes,
      pos = attr.position,
      uv = attr.uv;
    const indices = geo.index!.array;
    const transform = eye.clone().multiply(mesh.matrixWorld),
      normal = new T.Matrix3().getNormalMatrix(transform);
    const rgb = design
      ? new T.Color(shades[design.color])
      : (mesh.material as T.MeshStandardMaterial).color.clone();
    rgb.convertLinearToSRGB().multiplyScalar(255);
    const rough = design
      ? roughness[design.fabric]
      : ((mesh.material as T.MeshStandardMaterial).roughness ?? 0.52);
    const coords = (part.coords ??= new Float32Array(pos.count * 9));
    const tile = design ? fibres(design.fabric) : undefined;
    const soft = 1 - Math.max(0, Math.max(rgb.r, rgb.g, rgb.b) - 142) / 430;
    for (let i = 0, j = 0; i < pos.count; i++, j += 9) {
      pt.fromBufferAttribute(pos, i).applyMatrix4(transform);
      norm.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normal);
      const { x, y, z } = norm;
      const diffuse = Math.max(0, -0.56 * x + 0.68 * y + 0.48 * z);
      const rim = Math.max(0, 0.78 * x + 0.57 * y - 0.27 * z);
      const gloss = Math.max(0, -0.38 * x + 0.44 * y + 0.81 * z);
      coords[j] = pt.x * scale + w * 0.5;
      coords[j + 1] = h * 0.5 - pt.y * scale;
      coords[j + 2] = pt.z;
      const occlusion = Math.sqrt(attr.color?.getX(i) ?? 1);
      const bounced =
        0.606 +
        0.49 * diffuse +
        0.384 * rim +
        0.075 * y +
        0.125 * Math.max(0, x);
      const scatter = 0.108 * Math.pow(1 - Math.abs(z), 3) * rough;
      coords[j + 3] = (bounced + scatter) * occlusion;
      coords[j + 4] =
        (Math.pow(gloss, 12 + 50 * (1 - rough)) + 0.66 * Math.pow(rim, 8)) *
          (1 - rough) *
          76 *
          soft *
          occlusion +
        (tile
          ? 5.8 * scatter +
            5.1 *
              Math.pow(Math.max(0, 0.74 * x + 0.62 * y + 0.22 * z), 6) *
              occlusion
          : 0);
      if (tile) {
        coords[j + 7] = attr.uv1.getX(i) * 256;
        coords[j + 8] = attr.uv1.getY(i) * 256;
      }
      coords[j + 5] = uv.getX(i) * 2047;
      coords[j + 6] = (1 - uv.getY(i)) * 1023;
    }
    const v = coords;
    for (let t = 0; t < indices.length; t += 3) {
      const a = indices[t] * 9,
        b = indices[t + 1] * 9,
        c = indices[t + 2] * 9;
      const x = v[a],
        y = v[a + 1],
        bx = v[b],
        by = v[b + 1],
        cx = v[c],
        cy = v[c + 1];
      const x0 = Math.max(0, Math.ceil(Math.min(x, bx, cx))),
        x1 = Math.min(w - 1, Math.floor(Math.max(x, bx, cx)));
      const y0 = Math.max(0, Math.ceil(Math.min(y, by, cy))),
        y1 = Math.min(h - 1, Math.floor(Math.max(y, by, cy)));
      const det = (by - cy) * (x - cx) + (cx - bx) * (y - cy);
      if (Math.abs(det) < 0.001 || x1 < x0 || y1 < y0) continue;
      const dx = (by - cy) / det,
        dy = (cx - bx) / det,
        ex = (cy - y) / det,
        ey = (x - cx) / det;
      for (let row = y0; row <= y1; row++) {
        let u = dx * (x0 - cx) + dy * (row - cy),
          q = ex * (x0 - cx) + ey * (row - cy);
        for (let col = x0; col <= x1; col++, u += dx, q += ex) {
          const r = 1 - u - q;
          if (u < -0.00001 || q < -0.00001 || r < -0.00001) continue;
          const offset = col + row * w,
            z = u * v[a + 2] + q * v[b + 2] + r * v[c + 2];
          if (z <= depth[offset]) continue;
          depth[offset] = z;
          let shade = u * v[a + 3] + q * v[b + 3] + r * v[c + 3],
            spec = u * v[a + 4] + q * v[b + 4] + r * v[c + 4];
          let red = rgb.r,
            green = rgb.g,
            blue = rgb.b;
          if (pixels) {
            const tx = (u * v[a + 5] + q * v[b + 5] + r * v[c + 5]) | 0,
              ty = (u * v[a + 6] + q * v[b + 6] + r * v[c + 6]) | 0;
            const loc = (ty * 2048 + tx) * 4;
            red = pixels[loc];
            green = pixels[loc + 1];
            blue = pixels[loc + 2];
          }
          if (tile) {
            const tx =
              Math.floor(u * v[a + 7] + q * v[b + 7] + r * v[c + 7]) & 255;
            const ty =
              Math.floor(u * v[a + 8] + q * v[b + 8] + r * v[c + 8]) & 255;
            const p = (ty * 256 + tx) * 4;
            shade *=
              1 + (tile[p + 1] - 128) * 0.00072 + (tile[p + 2] - 128) * 0.00017;
            spec += (tile[p] - 128) * 0.046 * shade;
          }
          out[offset * 4] = (red * shade + spec) * tone[0];
          out[offset * 4 + 1] = (green * shade + spec) * tone[1];
          out[offset * 4 + 2] = (blue * shade + spec) * tone[2];
          out[offset * 4 + 3] = 255;
        }
      }
    }
  }
  return out;
}
