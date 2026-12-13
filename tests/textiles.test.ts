import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { fibres, setGrain, weave, finish } from "../lib/textiles";
import { textiles } from "../lib/cloth";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Garment } from "../lib/garment";
import { find } from "../lib/collection";

async function garment(id: string) {
  const data = await readFile("public/models/" + id + ".glb");
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
  return new Garment(scene, id, find(id).fabric);
}
test("Each textile has distinct relief and dye data, shared across draws", () => {
  const seen: Uint8Array[] = [];
  for (const fabric of Object.keys(textiles)) {
    const tile = fibres(fabric);
    assert.equal(tile.length, 256 * 256 * 4);
    for (const prev of seen) assert.notDeepEqual(prev, tile);
    seen.push(tile);
    const tex = weave(fabric);
    assert.equal(tex.image.data, tile);
    assert.equal(tex.channel, 1);
    assert.ok(tex.generateMipmaps);
    const mat = new T.MeshStandardMaterial();
    finish(mat, tex, fabric);
    assert.equal(mat.bumpMap, tex);
    assert.equal(mat.toneMapped, true);
    tex.dispose();
    mat.dispose();
  }
});
test("Rive has elbow-length sleeves, shaded folds and grain anchored through a pull", async () => {
  const rig = await garment("rive");
  for (const name of ["left", "right"]) {
    const p = rig.pieces.find((p) => p.name === name)!;
    const box = new T.Box3().setFromBufferAttribute(p.position);
    assert.ok(box.min.y < -0.41 && box.max.y > 0.69);
    setGrain(p.mesh);
    const yarn = p.geo.attributes.uv1.array.slice();
    const print = p.geo.attributes.uv.array.slice();
    const rest = p.position.array.slice();
    rig.fabric.grip(1, new T.Vector3(name === "left" ? -1.2 : 1.2, -0.3, 0.22));
    rig.fabric.pull(1, new T.Vector3(0.21, 0.4, 0));
    rig.advance(0.064, 0);
    setGrain(p.mesh);
    assert.notDeepEqual(p.position.array, rest);
    assert.deepEqual(p.geo.attributes.uv1.array, yarn);
    assert.deepEqual(p.geo.attributes.uv.array, print);
    assert.ok(p.geo.attributes.color.getX(0) > 0);
    assert.ok(
      Array.from({ length: p.position.count }, (_, i) =>
        p.geo.attributes.color.getX(i),
      ).some((c) => c < 0.53),
    );
    rig.reset();
  }
  rig.dispose();
});
test("Dune has open armholes with fabric above and below", async () => {
  const rig = await garment("dune");
  rig.mesh.updateMatrixWorld();
  const ray = new T.Raycaster(new T.Vector3(3, 0, 0), new T.Vector3(-1, 0, 0));
  const sides = rig.pieces
    .filter((p) => p.name === "frontL" || p.name === "frontR")
    .map((p) => p.mesh);
  const hits = (y: number) => {
    ray.ray.origin.y = y;
    return ray.intersectObjects(sides, false).length;
  };
  assert.ok(hits(-0.48) > 0);
  assert.equal(hits(0.36), 0);
  assert.ok(hits(0.996) > 0);
  rig.dispose();
});
test("Each textile packs normal slopes and varying roughness at full resolution", async () => {
  const sharp = (await import("sharp")).default;
  for (const name of ["nylon", "jersey", "satin", "fleece", "twill"]) {
    const tile = sharp("public/textiles/" + name + ".webp");
    const { width, height, format } = await tile.metadata();
    assert.deepEqual([width, height, format], [1024, 1024, "webp"]);
    const { channels } = await tile.stats();
    assert.ok(channels.every((c) => c.stdev > 2));
  }
});
