import { lowerFit } from "../lib/atelier";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Drape, step, textiles } from "../lib/cloth";
import { Garment } from "../lib/garment";
import { handle, intent, magnification } from "../lib/handling";
import { find, products } from "../lib/collection";

const v = (x: number, y: number, z = 0.42) => new T.Vector3(x, y, z);
async function load(id: string) {
  const file = await readFile("public/models/" + id + ".glb");
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
      "",
    );
  const rig = new Garment(scene.clone(), id, find(id).fabric);
  return { scene, rig };
}
function tick(cloth: Drape, n: number, speed = 0) {
  for (let i = 0; i < n; i++) cloth.advance(step, speed);
}
function nearest(cloth: Drape, point: T.Vector3) {
  const best = cloth.rest.reduce((a, b) =>
    a.distanceToSquared(point) < b.distanceToSquared(point) ? a : b,
  );
  return cloth.rest.indexOf(best);
}
test("angular acceleration displaces sleeves more than shoulders and follows a reversal", () => {
  const cloth = new Drape("Jersey", "rive");
  const sleeve = nearest(cloth, v(1.44, 0.18)),
    pin = nearest(cloth, v(0.54, 0.9));
  tick(cloth, 8, 7);
  const z = cloth.nodes[sleeve].z;
  assert.ok(z > 0.49 && z > cloth.nodes[pin].z + 0.04);
  tick(cloth, 14, -8);
  assert.ok(cloth.nodes[sleeve].z < 0.42);
  tick(cloth, 1);
  assert.ok(Math.abs(cloth.nodes[sleeve].z - 0.42) > 0.01);
  tick(cloth, 230);
  assert.ok(cloth.sleeping);
  assert.deepEqual(cloth.nodes, cloth.rest);
});
test("five distinct fabric responses bounded under missed frames and extreme pulls", () => {
  const responses = new Set<number>();
  for (const type of Object.keys(textiles)) {
    const c = new Drape(type, "rive");
    const hem = nearest(c, v(0.18, -1.26));
    c.grip(1, c.rest[hem]);
    c.pull(1, v(20, 16, 0));
    c.advance(5, 0);
    const distance = c.nodes[hem].distanceTo(c.rest[hem]);
    assert.ok(distance > 0.14 && distance < 1.1);
    responses.add(Math.round(distance * 1000));
    c.release(1);
    for (let i = 0; i < 20; i++) c.advance(2, i % 2 ? 70 : -70);
    c.nodes.forEach((p, i) => assert.ok(p.distanceTo(c.rest[i]) < 1.5));
    tick(c, 230);
    assert.ok(c.sleeping);
  }
  assert.equal(responses.size, 5);
});
test("hem curls out, grips transmit tension, front and back stay separated", () => {
  const c = new Drape("Jersey", "rive");
  const a = nearest(c, v(-0.54, -1.26)),
    b = nearest(c, v(0.54, -1.26));
  c.grip(1, c.rest[a]);
  c.grip(2, c.rest[b]);
  c.pull(1, v(-0.25, 0.65, 0));
  c.pull(2, v(0.36, -0.26, 0));
  tick(c, 20);
  assert.ok(c.nodes[a].z > 0.58 && c.nodes[a].y > -0.89 && c.nodes[b].x > 0.73);
  const tension = c.nodes[a].distanceTo(c.rest[a]);
  c.release(1);
  c.pull(2, v(0, 0.35, -1));
  tick(c, 50);
  const released = c.nodes[a].distanceTo(c.rest[a]),
    held = c.nodes[b].distanceTo(c.rest[b]);
  assert.ok(released < tension * 0.25 && held > released * 3 && held > 0.35);
  c.nodes.forEach((p, i) => {
    if (Math.abs(p.x) < 0.74 && p.y > -0.91 && p.y < 0.88)
      assert.ok(p.z * c.rest[i].z > 0);
  });
  c.release(2);
  tick(c, 230);
  assert.deepEqual(c.rest, c.nodes);
});
for (const { id } of products)
  test(
    id + " bends and recovers without mutating decoded geometry",
    async () => {
      const { scene, rig } = await load(id);
      const part = rig.pieces.find((p) => p.mesh.name.endsWith("_shell"))!;
      const source = (scene.getObjectByName(part.mesh.name) as T.Mesh).geometry;
      assert.notEqual(source, part.geo);
      const saved = source.attributes.position.array.slice(),
        normals = part.geo.attributes.normal.array.slice(),
        original = part.position.array.slice();
      rig.advance(0.064, 8);
      assert.notDeepEqual(part.position.array, original);
      assert.notDeepEqual(part.geo.attributes.normal.array, normals);
      assert.deepEqual(source.attributes.position.array, saved);
      for (const p of rig.pieces) {
        assert.ok(p.position.array.every(Number.isFinite));
        assert.ok(p.geo.attributes.normal.array.every(Number.isFinite));
      }
      rig.reset();
      assert.deepEqual(part.position.array, original);
      rig.dispose();
    },
  );
for (const id of ["serein", "dune", "vol"])
  test(id + " zipper parts front panels and tracks the opening", async () => {
    const { rig } = await load(id);
    const slider = rig.pieces.find((p) => p.mesh.name === "slider_metal")!;
    const front = rig.pieces.find((p) => p.mesh.name === "frontR_shell")!;
    const seam = () => {
      let x = 1;
      const p = front.position;
      for (let i = 0; i < p.count; i++)
        if (p.getZ(i) > 0.21 && Math.abs(p.getY(i) - 0.5) < 0.04)
          x = Math.min(x, p.getX(i));
      return x;
    };
    const closed = slider.position.getY(0);
    assert.ok(seam() < 0.01);
    rig.opening = 0.81;
    rig.update();
    assert.ok(seam() > 0.19);
    assert.ok(slider.position.getY(0) < closed - 1.2);
    rig.reset();
    assert.ok(seam() < 0.01);
    assert.equal(slider.position.getY(0), closed);
  });
test("hood, cords, collar, pockets, centre and cuffs route to their own gestures", async () => {
  const { rig } = await load("brume");
  const check = (name: string, point: T.Vector3) =>
    intent(rig, { name, point })[1];
  assert.equal(check("neck_shell", v(0.4, 1.2)), "Hood");
  assert.equal(check("left_rib", v(-1.4, -1.14)), "Cuff");
  assert.equal(check("torso_shell", v(0.37, -0.42)), "Pocket");
  assert.equal(check("torso_shell", v(0.38, 0.29)), "Body");
  assert.equal(check("torso_shell", v(0.16, 0.42)), "Drawstring");
  const left = rig.cords.get("cordL")!,
    right = rig.cords.get("cordR")!;
  left.hold(0.18, v(-0.37, 0.16, 0.04));
  left.advance(0.05, 0);
  assert.ok(left.delta[9].x < -0.12);
  assert.equal(right.delta[9].length(), 0);
  left.release();
  for (let i = 0; i < 120; i++) left.advance(0.016, 0);
  assert.ok(!left.active && left.delta.every((p) => !p.length()));
  const tee = (await load("rive")).rig;
  assert.equal(
    intent(tee, { name: "neck_shell", point: v(0.1, 1) })[1],
    "Collar",
  );
});
// Exercise the controller and Three raycaster on real geometry with a deterministic clock.
test("two point drag, cancellation, pinch zoom, keyboard, double tap and sleep", async () => {
  const { rig } = await load("rive");
  const stage = new T.Group();
  stage.add(rig.mesh);
  class Canvas extends EventTarget {
    clientWidth = 760;
    clientHeight = 710;
    setPointerCapture() {}
    focus() {}
    setAttribute() {}
    closest() {
      return null;
    }
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 760, height: 710 };
    }
  }
  const canvas = new Canvas(),
    win = Object.assign(new EventTarget(), { setTimeout });
  let elapsed = 0,
    zoom = 1;
  const frames = new Map<number, FrameRequestCallback>();
  const run = (count: number) => {
    for (let i = 0; i < count && frames.size; i++) {
      elapsed += 16;
      const ready = [...frames.values()];
      frames.clear();
      ready.forEach((f) => f(elapsed));
    }
  };
  Object.assign(globalThis, {
    window: win,
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (fn: FrameRequestCallback) => {
      frames.set(1, fn);
      return 1;
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
  });
  const input = handle(
    canvas as unknown as HTMLCanvasElement,
    stage,
    rig,
    (value) => {
      zoom = value;
    },
  );
  const pointer = (type: string, pointerId: number, x: number, y: number) => {
    canvas.dispatchEvent(
      Object.assign(new Event(type), {
        button: 0,
        pointerId,
        clientX: x,
        clientY: y,
      }),
    );
  };
  run(2);
  assert.equal(magnification(760, 710), 200);
  pointer("pointerdown", 1, 266, 586);
  pointer("pointerdown", 2, 466, 586);
  assert.equal(rig.fabric.grips.size, 2);
  pointer("pointermove", 1, 200, 509);
  pointer("pointermove", 2, 527, 575);
  run(5);
  assert.ok(
    rig.fabric.nodes.some((p, i) => p.distanceTo(rig.fabric.rest[i]) > 0.18),
  );
  pointer("pointercancel", 2, 527, 575);
  assert.equal(rig.fabric.grips.size, 1);
  win.dispatchEvent(new Event("blur"));
  assert.equal(rig.fabric.grips.size, 0);
  run(200);
  assert.equal(frames.size, 0);
  pointer("pointerdown", 3, 300, 350);
  pointer("pointerdown", 4, 410, 350);
  pointer("pointermove", 4, 550, 350);
  run(8);
  assert.ok(zoom > 1.5);
  win.dispatchEvent(new Event("blur"));
  canvas.dispatchEvent(Object.assign(new Event("keydown"), { key: "Home" }));
  run(100);
  assert.equal(zoom, 1);
  for (let i = 0; i < 2; i++) {
    pointer("pointerdown", 9, 460, 380);
    pointer("pointerup", 9, 460, 380);
  }
  run(65);
  assert.ok(zoom > 2.5 && stage.position.length() > 0.1);
  input.setExploded(true);
  run(60);
  assert.ok(rig.mesh.scale.x < 0.8 && zoom === 1);
  input.setExploded(false);
  run(60);
  assert.ok(rig.mesh.scale.x === 1);
  input.dispose();
  pointer("pointerdown", 8, 266, 586);
  assert.equal(frames.size, 0);
});

test("Anse has tonal ribbing and working cuff, waist and pocket targets", async () => {
  const { rig } = await load("anse");
  assert.deepEqual(rig.pieces.map((p) => p.mesh.name).sort(), [
    "left_shell",
    "right_shell",
    "waist_shell",
  ]);
  for (const p of rig.pieces) {
    const mat = p.mesh.material as T.MeshStandardMaterial;
    assert.equal(mat.color.getHexString(), "766d67");
    assert.ok(mat.roughness > 0.96);
  }
  rig.mesh.updateMatrixWorld();
  const ray = new T.Raycaster(v(0, 0, 7), v(0, 0, -1));
  function hit(x: number, y: number) {
    ray.ray.origin.set(x, y, 7);
    return ray.intersectObject(rig.mesh, true)[0];
  }
  for (const x of [-0.335, 0.49]) {
    const h = hit(x, 1.28);
    assert.equal(
      intent(rig, { name: h.object.name, point: h.point })[1],
      "Pocket",
    );
  }
  for (const [x, y, label] of [
    [0, 1.45, "Waistband"],
    [-0.32, -1.46, "Cuff"],
    [0.21, -1.46, "Cuff"],
  ] as const) {
    const h = hit(x, y);
    assert.equal(
      intent(rig, { name: h.object.name, point: h.point })[1],
      label,
    );
  }
  rig.dispose();
});
test("new pockets, waistband and sleeve interaction regions match the cuts", async () => {
  for (const [id, name, x, y, label] of [
    ["orme", "torso_shell", 0.44, 0.32, "Pocket"],
    ["nuit", "torso_shell", 0.47, 0.21, "Pocket"],
    ["cap", "right_shell", 0.69, -0.15, "Pocket"],
    ["cap", "right_shell", 0.49, -0.71, "Cuff"],
    ["roux", "left_shell", -1.22, -1.21, "Cuff"],
    ["piste", "waist_shell", 0.21, 1.43, "Waistband"],
    ["sol", "left_shell", -0.52, -0.55, "Trouser leg"],
    ["selve", "left_shell", -0.52, -0.55, "Trouser leg"],
    ["marin", "right_shell", 1.22, -0.32, "Sleeve"],
    ["terre", "neck_shell", 0.25, 1.04, "Collar"],
  ] as const) {
    const { rig } = await load(id);
    assert.equal(intent(rig, { name, point: v(x, y) })[1], label, id);
    rig.dispose();
  }
});
test("Orme clears the Cap fly in the fitting room", async () => {
  const top = (await load("orme")).rig,
    bottom = (await load("cap")).rig;
  const fit = lowerFit("cap");
  function centreDepth(rig: Garment, offset: number, scale: number) {
    let depth = 0;
    for (const { position } of rig.pieces)
      for (let i = 0; i < position.count; i++) {
        if (
          Math.abs(position.getX(i)) > 0.09 ||
          Math.abs(position.getY(i) + offset + 0.19) > 0.04
        )
          continue;
        depth = Math.max(depth, position.getZ(i) * scale);
      }
    return depth;
  }
  const fly = centreDepth(bottom, fit.y, fit.scale[2]);
  assert.ok(fly > 0.24);
  assert.ok(centreDepth(top, 1.05, 1) > fly + 0.035);
  top.dispose();
  bottom.dispose();
});
test("All cuts use a fitted cage, normalized transfer and recover after a pulled reversal", async () => {
  const counts = new Set<number>();
  for (const { id, category } of products) {
    const { rig } = await load(id);
    const c = rig.fabric;
    counts.add(c.particleCount);
    assert.ok(c.particleCount > 100 && c.particleCount < c.nodes.length, id);
    for (const { weights, cells } of rig.pieces)
      for (let i = 0; i < cells.length; i++) {
        let sum = 0;
        for (let k = 0; k < 8; k++) sum += weights[i * 8 + k];
        assert.ok(Math.abs(sum - 1) < 1e-5, id);
      }
    c.grip(77, category === "Bottoms" ? v(0.47, -0.7) : v(0.83, -0.52));
    c.pull(77, v(0.7, 0.7, 0.4));
    tick(c, 10, 9);
    c.release(77);
    tick(c, 9, -10);
    const max = Math.max(...c.nodes.map((p, k) => p.distanceTo(c.rest[k])));
    assert.ok(max > 0.03 && max < 1, id + " excursion " + max);
    tick(c, 250);
    assert.ok(c.sleeping && c.nodes.every((p, k) => p.equals(c.rest[k])), id);
    rig.dispose();
  }
  assert.ok(counts.size > 6);
});
