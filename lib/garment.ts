import * as T from "three";
import { Drape, bind, stride, step, W, N, spacing } from "./cloth";
const { clamp } = T.MathUtils;
// Bake the normalized node transform into private float buffers. Leave the
// compressed loader cache untouched for the other viewers.
function skin(mesh: T.Mesh) {
  const geo = (mesh.geometry = mesh.geometry.clone());
  const count = geo.attributes.position.count;
  for (const attr of ["position", "normal"]) {
    const src = geo.getAttribute(attr),
      floats = new T.BufferAttribute(new Float32Array(count * 3), 3);
    for (let i = 0; i < count; i++)
      floats.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
    geo.setAttribute(attr, floats.setUsage(T.DynamicDrawUsage));
  }
  mesh.updateMatrix();
  geo.applyMatrix4(mesh.matrix);
  mesh.position.set(0, 0, 0);
  mesh.scale.setScalar(1);
  mesh.quaternion.identity();
  mesh.updateMatrix();
  mesh.frustumCulled = false;
  geo.boundingBox = null;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 4);
  const position = geo.getAttribute("position") as T.BufferAttribute;
  const rest = Float32Array.from(position.array);
  const cells = new Uint16Array(count),
    weights = new Float32Array(count * 8),
    crease = new Float32Array(count);
  const name = mesh.name.split("_")[0],
    isSlider = name === "slider";
  for (let i = 0; i < count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    cells[i] = bind(x, y, z, weights, i * 8);
    crease[i] =
      Math.sin(29 * y + 9 * x + Math.sin(6 * x + 3 * y + z) * 1.35) *
      Math.sin(8 * x + 5 * y + z) *
      clamp(z * 3, -1, 1) *
      (isSlider || name.startsWith("zip") ? 0.08 : 1);
  }
  return { mesh, geo, position, rest, cells, weights, crease, name, isSlider };
}
// Suspended chains limit stretch and keep the tips outside the fleece.
export class StringRig {
  readonly delta = Array.from({ length: 11 }, () => new T.Vector3());
  private old = this.delta.map((v) => v.clone());
  private grip?: { index: number; delta: T.Vector3 };
  private time = 2;
  private dt = 0;
  private speed = 0;
  constructor(readonly side: number) {}
  sample(y: number) {
    return clamp((0.963 - y) / (0.867 - this.side * 0.052), 0, 1) * 10;
  }
  hold(y: number, delta: T.Vector3) {
    this.grip = {
      index: Math.max(2, Math.round(this.sample(y))),
      delta: delta.clone().clampLength(0, 0.54),
    };
    this.time = 0;
  }
  release() {
    this.grip = undefined;
    this.time = 0;
  }
  get active() {
    return this.time < 1.55;
  }
  advance(seconds: number, speed: number) {
    if (Math.abs(speed) > 0.01) this.time = 0;
    this.dt += Math.min(seconds, 0.067);
    const length = (0.867 - this.side * 0.052) / 10;
    while (this.dt >= step) {
      this.dt -= step;
      const accel = (speed - this.speed) / step;
      this.speed = speed;
      this.time += step;
      for (let i = 1; i < this.delta.length; i++) {
        const p = this.delta[i],
          old = this.old[i],
          dx = p.x - old.x,
          dy = p.y - old.y,
          dz = p.z - old.z;
        old.copy(p);
        p.x += dx * 0.927 - (accel * 0.46 + speed * 7 + 42 * p.x) * step * step;
        p.y += dy * 0.927 - (18 + 35 * p.y) * step * step;
        p.z += dz * 0.923 + (this.side * speed * 2 - 48 * p.z) * step * step;
      }
      for (let it = 0; it < 6; it++) {
        if (this.grip) this.delta[this.grip.index].lerp(this.grip.delta, 0.52);
        for (let i = 1; i < this.delta.length; i++) {
          const p = this.delta[i],
            q = this.delta[i - 1],
            x = p.x - q.x,
            y = p.y - q.y - length,
            z = p.z - q.z;
          const f =
            (1 - length / Math.max(0.001, Math.sqrt(x * x + y * y + z * z))) *
            (i === 1 ? 1 : 0.5);
          p.x -= x * f;
          p.y -= y * f;
          p.z = Math.max(-0.015, p.z - z * f);
          if (i > 1) {
            q.x += x * f;
            q.y += y * f;
            q.z += z * f;
          }
        }
      }
    }
    if (!this.grip && !this.active) this.reset();
  }
  reset() {
    this.time = 2;
    this.speed = 0;
    this.grip = undefined;
    for (const v of [...this.delta, ...this.old]) v.setScalar(0);
  }
}

export class Garment {
  readonly fabric: Drape;
  readonly pieces: ReturnType<typeof skin>[] = [];
  readonly cords = new Map<string, StringRig>();
  readonly zip: boolean;
  opening = 0;
  private field: Float32Array;
  private track: T.Vector3[] = [];
  private top = 0.89;
  private baseDepth = 0;
  constructor(
    readonly mesh: T.Object3D,
    readonly id: string,
    fabric: string,
  ) {
    this.fabric = new Drape(fabric, id);
    this.field = new Float32Array(this.fabric.nodes.length * 4);
    this.zip = id === "serein" || id === "dune" || id === "vol";
    mesh.traverse((obj) => {
      const m = obj as T.Mesh;
      if (!m.isMesh) return;
      const part = skin(m);
      this.pieces.push(part);
      if (m.name === "zipR_ink") {
        const p = part.position;
        for (let i = 0; i < p.count; i++)
          if (Math.abs(p.getX(i)) < 0.005)
            this.track.push(new T.Vector3().fromBufferAttribute(p, i));
      }
      if (m.name === "slider_metal") {
        const center = new T.Box3()
          .setFromBufferAttribute(part.position)
          .getCenter(new T.Vector3());
        this.top = center.y;
        this.baseDepth = center.z;
      }
    });
    this.fabric.fit(this.pieces);
    this.track.sort((a, b) => a.y - b.y);
    if (id === "brume")
      for (const s of [-1, 1])
        this.cords.set(s > 0 ? "cordR" : "cordL", new StringRig(s));
    this.reset();
  }
  get slider() {
    return this.top - (this.top + 0.84) * this.opening;
  }
  get moving() {
    return (
      this.cords.get("cordR")?.active ||
      this.cords.get("cordL")?.active ||
      !this.fabric.sleeping
    );
  }
  reset() {
    this.fabric.reset();
    for (const cord of this.cords.values()) cord.reset();
    this.opening = 0;
    this.update();
  }
  advance(dt: number, speed: number) {
    this.fabric.advance(dt, speed);
    for (const cord of this.cords.values())
      if (cord.active || speed) cord.advance(dt, speed);
    this.update();
  }
  private sliderDepth() {
    const i = this.track.findIndex((v) => v.y >= this.slider);
    if (i < 1) return this.baseDepth;
    const a = this.track[i - 1],
      b = this.track[i];
    return (
      T.MathUtils.lerp(a.z, b.z, (this.slider - a.y) / (b.y - a.y)) + 0.022
    );
  }
  update() {
    const { nodes, rest } = this.fabric,
      field = this.field;
    for (let j = 0; j < nodes.length; j++) {
      const n = nodes[j],
        r = rest[j];
      field[j * 4] = n.x - r.x;
      field[j * 4 + 1] = n.y - r.y;
      field[j * 4 + 2] = n.z - r.z;
      // Compressive strain drives the smaller folds between particles.
      field[j * 4 + 3] =
        j % N >= W
          ? clamp(spacing - (n.y - nodes[j - W].y), 0, 0.075) *
            (this.fabric.fabric === "Jersey" ? 0.295 : 0.192)
          : 0;
    }
    const slider = this.slider,
      dz = this.sliderDepth() - this.baseDepth;
    for (const {
      geo,
      rest: xyz,
      position,
      cells,
      weights,
      name,
      crease,
      isSlider,
    } of this.pieces) {
      const cord = this.cords.get(name);
      const side =
        name === "frontR" || name === "zipR"
          ? 1
          : name === "frontL" || name === "zipL"
            ? -1
            : 0;
      const neck = name === "neck",
        out = position.array;
      if (isSlider) cells[0] = bind(0, slider, this.baseDepth + dz, weights, 0);
      for (let i = 0, j = 0; i < cells.length; i++, j += 3) {
        let x = xyz[j],
          y = xyz[j + 1],
          z = xyz[j + 2],
          wrinkle = 0;
        if (this.opening) {
          if (isSlider) {
            y += slider - this.top;
            z += dz;
          } else if ((neck || side) && z > 0 && y > slider) {
            const flap = neck ? Math.sign(x) : side,
              height = Math.min(y - slider, 1.86);
            const gap =
              Math.min(1, this.opening * 8) *
              (0.23 * height + 0.06 * Math.sin(height * 1.8));
            const influence =
              Math.max(0, 1 - (x * x) / (neck ? 0.4 : 0.89)) *
              Math.min(1, z * 4);
            x += gap * flap * influence;
            z -= gap * influence * (neck ? 0.33 : 0.16);
          }
        }
        if (cord) {
          const t = cord.sample(y),
            a = Math.min(9, t | 0),
            frac = t - a,
            p = cord.delta[a],
            q = cord.delta[a + 1];
          x += p.x + (q.x - p.x) * frac;
          y += p.y + (q.y - p.y) * frac;
          z += p.z + (q.z - p.z) * frac;
        }
        const binding = isSlider ? 0 : i;
        for (let k = 0; k < 8; k++) {
          const n = (cells[binding] + stride[k]) * 4,
            w = weights[binding * 8 + k];
          x += field[n] * w;
          y += field[n + 1] * w;
          z += field[n + 2] * w;
          wrinkle += field[n + 3] * w;
        }
        out[j] = x;
        out[j + 1] = y;
        out[j + 2] = z + wrinkle * crease[i];
      }
      position.needsUpdate = true;
      if (!isSlider) geo.computeVertexNormals();
    }
  }
  dispose() {
    for (const p of this.pieces) p.geo.dispose();
  }
}
