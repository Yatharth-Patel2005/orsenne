import { find } from "./collection";
import { Vector3, MathUtils } from "three";
const { clamp } = MathUtils;
// Relative material coefficients for a fixed 90 Hz step.
export const textiles: Record<
  string,
  { mass: number; stretch: number; bend: number; drag: number; reach: number }
> = {
  Jersey: { mass: 1, stretch: 0.44, bend: 0.065, drag: 0.075, reach: 0.82 },
  Satin: { mass: 0.66, stretch: 0.54, bend: 0.032, drag: 0.063, reach: 0.73 },
  Fleece: { mass: 1.56, stretch: 0.53, bend: 0.135, drag: 0.093, reach: 0.71 },
  Twill: { mass: 1.32, stretch: 0.71, bend: 0.22, drag: 0.086, reach: 0.61 },
  Nylon: { mass: 1.13, stretch: 0.63, bend: 0.18, drag: 0.087, reach: 0.64 },
};
export const step = 1 / 90,
  W = 21,
  H = 19,
  N = W * H,
  spacing = 0.18;
export const stride = [0, 1, W, W + 1, N, N + 1, N + W, N + W + 1];
export function bind(
  x: number,
  y: number,
  z: number,
  w: Float32Array,
  offset: number,
) {
  const u = clamp(x / spacing + 10, 0, W - 1.001),
    v = clamp(y / spacing + 9, 0, H - 1.001),
    t = clamp(z / 0.84 + 0.5, 0, 1);
  const a = Math.floor(u),
    b = Math.floor(v),
    i = u - a,
    j = v - b;
  for (let k = 0; k < 8; k++)
    w[offset + k] =
      (k & 1 ? i : 1 - i) * (k & 2 ? j : 1 - j) * (k & 4 ? t : 1 - t);
  return b * W + a;
}
type Grip = { point: Vector3; delta: Vector3; weights: Float32Array };
const sq = (n: number) => n * n;
// Two sheets with elastic support at the shoulder line or waistband.
export class Drape {
  readonly rest: Vector3[] = [];
  readonly nodes: Vector3[] = [];
  private old: Vector3[] = [];
  private freedom = new Float32Array(2 * N);
  private links: number[] = [];
  private grid = new Map<number, number>();
  private next = new Int16Array(2 * N);
  readonly grips = new Map<number, Grip>();
  private time = 0;
  private speed = 0;
  private residual = 0;
  private quiet = 0;
  private elapsed = 0;
  private contactsLeft = 0;
  sleeping = true;
  constructor(
    public fabric: string,
    public id: string,
  ) {
    const pants = find(id).category === "Bottoms";
    for (let side = 0; side < 2; side++)
      for (let row = 0; row < H; row++)
        for (let col = 0; col < W; col++) {
          const x = (col - 10) * spacing,
            y = (row - 9) * spacing,
            z = (side ? 1 : -1) * 0.42;
          const r = new Vector3(x, y, z),
            i = this.rest.length;
          this.rest.push(r);
          this.nodes.push(r.clone());
          this.old.push(r.clone());
          const shoulder = Math.exp(
            -sq((y - (id === "cap" ? 0.82 : pants ? 1.35 : 0.89)) / 0.31) -
              sq(Math.max(0, Math.abs(x) - 0.71) / 0.39),
          );
          this.freedom[i] = clamp(
            0.45 +
              Math.max(0, -y) * 0.48 +
              Math.max(0, Math.abs(x) - 0.77) * 0.85 +
              Math.max(0, y - 1) * 0.54 -
              0.42 * shoulder,
            0.035,
            1,
          );
          const link = (d: number, type: number) =>
            this.links.push(i, i - d, r.distanceTo(this.rest[i - d]), type);
          if (col) link(1, 0);
          if (row) link(W, 0);
          if (col && row) link(W + 1, 1);
          if (col < W - 1 && row) link(W - 1, 1);
          if (col > 1) link(2, 2);
          if (row > 1) link(W * 2, 2);
          if (side) link(N, 3);
        }
  }
  private active = new Uint8Array(2 * N).fill(1);
  private loadScore = 0;
  get particleCount() {
    return this.active.reduce((a, b) => a + b, 0);
  }
  // Cut the simulation cage to the union of embedded panels. Preserve
  // original cell ids so neither weights nor seams change as the cloth moves.
  fit(panels: ReadonlyArray<{ cells: Uint16Array }>) {
    const occupied = new Uint8Array(N);
    this.active.fill(0);
    for (const { cells } of panels)
      for (const cell of cells) occupied[cell] = 1;
    for (let c = 0; c < N; c++)
      if (occupied[c]) for (const d of stride) this.active[c + d] = 1;
    const links: number[] = [];
    const pants = find(this.id).category === "Bottoms";
    for (let i = 0; i < this.links.length; i += 4) {
      const a = this.links[i],
        b = this.links[i + 1];
      if (!this.active[a] || !this.active[b]) continue;
      const x = this.rest[a],
        y = this.rest[b];
      if (this.links[i + 3] === 2 && !this.active[(a + b) / 2]) continue;
      if (
        pants &&
        Math.max(x.y, y.y) < (this.id === "cap" ? 0.08 : 0.46) &&
        Math.min(x.x, y.x) < 0 &&
        Math.max(x.x, y.x) >= 0
      )
        continue;
      if (
        !pants &&
        Math.max(x.y, y.y) < -0.14 &&
        Math.min(Math.abs(x.x), Math.abs(y.x)) < 1.03 &&
        Math.max(Math.abs(x.x), Math.abs(y.x)) >= 1.03
      )
        continue;
      links.push(a, b, this.links[i + 2], this.links[i + 3]);
    }
    this.links = links;
  }
  grip(key: number, point: Vector3) {
    const weights = Float32Array.from(this.nodes, (p) =>
      Math.exp(
        -7.4 * (sq(p.x - point.x) + sq(p.y - point.y)) -
          3.4 * sq(p.z - point.z),
      ),
    );
    const lower = find(this.id).category === "Bottoms";
    for (let i = 0; i < weights.length; i++) {
      const r = this.rest[i];
      if (lower && point.y < 0.12 && r.x * point.x < 0) weights[i] *= 0.02;
      if (
        !lower &&
        Math.abs(point.x) > 1.09 &&
        point.y < 0.1 &&
        Math.abs(r.x) < 1.03
      )
        weights[i] *= 0.085;
    }
    this.grips.set(key, { point, weights, delta: new Vector3() });
    this.wake();
  }
  pull(key: number, delta: Vector3) {
    const g = this.grips.get(key);
    if (!g) return;
    g.delta.copy(delta).clampLength(0, this.material.reach);
    if (g.point.y < -0.76 && delta.y > 0)
      g.delta.z += Math.sign(g.point.z) * 0.38 * Math.min(1, delta.y / 0.52);
    g.delta.clampLength(0, this.material.reach);
    this.wake();
  }
  release(key: number) {
    if (this.grips.delete(key)) this.wake();
  }
  wake() {
    this.quiet = 0;
    this.sleeping = false;
    this.elapsed = 0;
  }
  get material() {
    return textiles[this.fabric] ?? textiles.Jersey;
  }
  reset() {
    this.grips.clear();
    this.sleeping = true;
    this.contactsLeft = this.speed = this.residual = 0;
    this.nodes.forEach((p, i) => {
      p.copy(this.rest[i]);
      this.old[i].copy(p);
    });
  }
  advance(dt: number, speed: number) {
    speed = clamp(speed, -11, 11);
    if (Math.abs(speed) > 0.01) this.wake();
    if (this.sleeping) return;
    if (dt < 0.17)
      this.loadScore = clamp(this.loadScore + (dt > 0.043 ? 1 : -0.5), 0, 18);
    this.residual += clamp(dt, 0, 6 * step);
    while (this.residual >= step && !this.sleeping) {
      this.residual -= step;
      this.integrate(speed);
    }
  }
  private integrate(speed: number) {
    const { mass, drag, stretch, bend } = this.material;
    const angular = clamp((speed - this.speed) / step, -290, 290);
    this.speed = speed;
    this.time += step;
    this.elapsed += step;
    const load = this.id === "serein" ? 1.32 : this.id === "dune" ? 1.15 : 1;
    const h2 = step * step,
      air = 1 / (mass * load),
      gravity = -28;
    for (let i = 0; i < 2 * N; i++) {
      if (!this.active[i]) continue;
      const r = this.rest[i],
        p = this.nodes[i],
        old = this.old[i],
        f = this.freedom[i];
      const dx = p.x - old.x,
        dy = p.y - old.y,
        dz = p.z - old.z;
      old.copy(p);
      const loss =
        1 -
        drag -
        Math.min(
          0.24,
          Math.sqrt(dx * dx + dy * dy + dz * dz) * 0.8 +
            Math.abs(speed) * 0.002 * air,
        );
      const support = (125 + 430 * (1 - f) + 115 * bend) * air;
      // Tangential inertia, centrifugal force and unsteady crossflow.
      const flutter =
        (Math.sin(17 * this.time + r.x * 5 + r.y * 8) +
          0.32 * Math.sin(27 * this.time + r.y * 11)) *
        speed *
        air;
      const torque =
          angular * (0.24 + 0.125 * air) +
          speed * (3.7 + 0.145 * Math.abs(speed)) * air,
        outward = 0.25 * speed * speed;
      p.x +=
        dx * loss +
        h2 *
          (support * (r.x - p.x) +
            f * (r.x * outward - r.z * torque + flutter * 1.6));
      p.z +=
        dz * loss +
        h2 *
          (support * (r.z - p.z) +
            f * (r.z * outward + r.x * torque + flutter * 3.7));
      // Support balances gravity at the authored hanging pose.
      const lifted = clamp((p.y - r.y) * 3, 0, 1) * f;
      p.y +=
        dy * loss +
        h2 *
          (support * (r.y - p.y) +
            gravity * lifted +
            f * (0.83 * flutter + 0.065 * speed * speed));
    }
    const stiffness = [stretch, stretch * 0.32, bend, 0.18];
    const passes = this.loadScore > 9 ? 3 : 5;
    for (let pass = 0; pass < passes; pass++) {
      for (const g of this.grips.values()) {
        for (let i = 0; i < 2 * N; i++) {
          if (!this.active[i]) continue;
          const w = g.weights[i];
          if (w < 0.002) continue;
          const p = this.nodes[i],
            r = this.rest[i],
            gain = 0.51 * w;
          p.x += (r.x + g.delta.x - p.x) * gain;
          p.y += (r.y + g.delta.y - p.y) * gain;
          p.z += (r.z + g.delta.z - p.z) * gain;
        }
      }
      const links = this.links;
      for (let k = 0; k < links.length; k += 4) {
        const a = links[k],
          b = links[k + 1],
          rest = links[k + 2],
          kind = links[k + 3];
        const p = this.nodes[a],
          q = this.nodes[b],
          dx = p.x - q.x,
          dy = p.y - q.y,
          dz = p.z - q.z;
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const fa = this.freedom[a],
          fb = this.freedom[b];
        const limit =
          kind === 0 && length > rest * 1.135 ? 0.96 : stiffness[kind];
        const correction = (limit * (1 - rest / length)) / (fa + fb),
          wa = fa * correction,
          wb = fb * correction;
        p.x -= dx * wa;
        p.y -= dy * wa;
        p.z -= dz * wa;
        q.x += dx * wb;
        q.y += dy * wb;
        q.z += dz * wb;
      }
    }
    if (this.grips.size) this.contactsLeft = 25;
    if (this.contactsLeft > 0) {
      this.contacts();
      this.contactsLeft--;
    }
    let residual = 0;
    for (let i = 0; i < 2 * N; i++) {
      if (!this.active[i]) continue;
      const p = this.nodes[i],
        r = this.rest[i];
      if (Math.abs(p.x) < 0.74 && p.y > -0.91 && p.y < 0.88) {
        const bound = 0.225 * (1 - p.x * p.x);
        p.z = r.z > 0 ? Math.max(bound, p.z) : Math.min(-bound, p.z);
      }
      residual = Math.max(residual, p.distanceToSquared(this.old[i]));
    }
    this.quiet = residual < 1e-8 ? this.quiet + 1 : 0;
    if (this.quiet > 13 || this.elapsed > 2.35) {
      if (this.grips.size) this.sleeping = true;
      else this.reset();
    }
  }
  // Particle self-contact with a spatial hash and neighbour exclusions.
  private contacts() {
    const grid = this.grid,
      d = 0.106;
    grid.clear();
    for (let i = 0; i < 2 * N; i++) {
      if (!this.active[i]) continue;
      const p = this.nodes[i],
        key =
          Math.floor(p.x / d) +
          128 * Math.floor(p.y / d) +
          16384 * Math.floor(p.z / d);
      for (let x = -1; x <= 1; x++)
        for (let y = -128; y <= 128; y += 128)
          for (let z = -16384; z <= 16384; z += 16384) {
            let j = grid.get(key + x + y + z) ?? -1;
            while (j >= 0) {
              const q = this.nodes[j],
                dist = p.distanceToSquared(q);
              if (
                dist < d * d &&
                this.rest[i].distanceToSquared(this.rest[j]) > 0.08
              ) {
                const f = 0.5 * (d / Math.sqrt(dist || 1e-10) - 1);
                const dx = (p.x - q.x) * f,
                  dy = (p.y - q.y) * f,
                  dz = (p.z - q.z) * f;
                p.x += dx;
                p.y += dy;
                p.z += dz;
                q.x -= dx;
                q.y -= dy;
                q.z -= dz;
              }
              j = this.next[j];
            }
          }
      this.next[i] = grid.get(key) ?? -1;
      grid.set(key, i);
    }
  }
}
