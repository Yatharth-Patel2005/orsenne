import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { products, base } from "../lib/collection";
import { cloneGarment, separate, mannequin, plinth } from "../lib/atelier";
import { draw, surfaces } from "../lib/raster";
const camera = { yaw: -0.39, pitch: 0.16, zoom: 1 };
const pixels = (image: Uint8ClampedArray) =>
  image.reduce((n, b, i) => n + Number(i % 4 === 3 && b === 255), 0);
for (const p of products)
  test(
    p.id + " decodes, shades, rotates, zooms and separates reversibly",
    async () => {
      const file = await readFile("public/models/" + p.id + ".glb");
      assert.ok(file.byteLength < 1.75 * 1024 * 1024);
      const { scene, parser } = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(
          file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
          "",
        );
      assert.ok(
        parser.json.extensionsRequired.includes("EXT_meshopt_compression"),
      );
      const model = cloneGarment(scene);
      const parts = surfaces(model, base(p));
      assert.ok(parts.some((part) => part.design));
      function render(view = camera, mood = 0) {
        model.updateMatrixWorld();
        return draw(parts, view, 160, 160, mood);
      }
      const first = render();
      assert.ok(pixels(first) > 4300);
      assert.ok(
        pixels(render({ ...camera, zoom: 0.6 })) < pixels(first) * 0.45,
      );
      assert.notDeepEqual(first, render({ ...camera, yaw: 2.7 }));
      assert.notDeepEqual(first, render(camera, 2));
      separate(model, 1);
      assert.notDeepEqual(first, render());
      separate(model, 0);
      assert.deepEqual(first, render());
    },
  );
test("display form responds to pose, with a plinth", () => {
  const render = (pose: number) => {
    const form = mannequin("dune", pose),
      base = plinth();
    form.updateMatrixWorld();
    base.updateMatrixWorld();
    return draw(
      [...surfaces(form), ...surfaces(base)],
      camera,
      200,
      300,
      0,
      true,
    );
  };
  assert.notDeepEqual(render(-1), render(1));
});

test("Anse matches the wide cut and staggered stance of the studio portrait", async () => {
  const file = await readFile("public/models/anse.glb");
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
      "",
    );
  scene.updateMatrixWorld();
  // The pattern uses 194 px per scene unit. Translate the reference rows
  // into the centre of an orthographic canvas with that same scale.
  const w = 760,
    h = 710;
  const rgba = draw(
    surfaces(scene, base(products.find((p) => p.id === "anse")!)),
    { pitch: 0, yaw: 0, zoom: 0.97 },
    w,
    h,
  );
  function edges(row: number) {
    const boundaries = [];
    let inside = false;
    for (let x = 0; x < w; x++) {
      const filled = rgba[((row + 29) * w + x) * 4 + 3] > 0;
      if (filled !== inside) boundaries.push(x - 90);
      inside = filled;
    }
    return boundaries;
  }
  for (let y = 70; y < 204; y++)
    assert.equal(edges(y).length, 2, "unbroken hip at row " + y);
  for (const [y, ...ref] of [
    [120, 171, 430],
    [342, 146, 268, 301, 428],
    [425, 156, 265, 302, 420],
    [502, 154, 280, 287, 413],
    [610, 197, 259, 299, 366],
  ]) {
    const got = edges(y);
    assert.equal(got.length, ref.length);
    assert.ok(
      got.every((x, i) => Math.abs(x - ref[i]) < 8),
      String(got),
    );
  }
});
