import { mkdirSync, readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { Vector3 } from "three";
import sharp from "sharp";
import { Garment } from "../lib/garment";
import { products, base } from "../lib/collection";
import { surfaces, draw } from "../lib/raster";

const root = process.env.CAPTURE_DIR || "/tmp/study";
const quick = !!process.env.QUICK;
const size = quick ? 380 : 940;
const names = process.argv.slice(2);
const focus: Record<string, number[]> = {
  serein: [-0.4, 0.46, 0.01, 0.34],
  dune: [-0.46, 0.4, 0.01, 0.34],
  vol: [-0.38, 0.26, 0, 0.821],
  orme: [-0.46, 0.08, 0.44, 0.38],
  brume: [0.32, 0.31, 0.464, -0.583],
  roux: [-0.23, 0.14, 0, 1.11],
  marin: [0.3, 0.18, 0.09, 0.97],
  terre: [0.33, 0.26, 0, 0.88],
  nuit: [-0.32, 0.04, 0.48, 0.34],
  rive: [-0.41, -0.33, 0, 1.065],
  anse: [-0.39, -0.51, 0.515, 1.268],
  selve: [0.416, 0.04, 0.59, 1.274],
  sol: [-0.4, 0.25, 0.56, 1.279],
  piste: [0.43, 0.43, 0.52, 1.27],
  cap: [0.43, 0.14, 0.653, 0.032],
  lande: [-0.37, -0.72, 0.615, 0.188],
};
async function inspect(p: (typeof products)[number]) {
  const id = p.id,
    path = root + "/" + id;
  mkdirSync(path, { recursive: true });
  const bytes = readFileSync("public/models/" + id + ".glb");
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
  const rig = new Garment(scene, id, p.fabric),
    design = base(p);
  const pixels =
    id === "marin" ? new Uint8ClampedArray(2048 * 1024 * 4) : undefined;
  if (pixels)
    for (let i = 0; i < pixels.length; i += 4)
      pixels.set(
        ((i / 8192) | 0) % 26 < 7 ? [32, 36, 56, 255] : [227, 222, 205, 255],
        i,
      );
  const parts = surfaces(scene, design, pixels);
  const detail = await sharp(
    "public/textiles/" + design.fabric.toLowerCase() + ".webp",
  )
    .ensureAlpha()
    .raw()
    .toBuffer();
  for (const part of parts) if (part.design) part.detail = detail;
  async function frame(
    label: string,
    yaw = 0,
    zoom = 1,
    x = 0,
    y = 0,
    pitch = 0.061,
    n = size,
  ) {
    scene.position.set(-x, -y, 0);
    scene.updateMatrixWorld();
    const rgba = draw(parts, { yaw, pitch, zoom }, n, n);
    return sharp(Buffer.from(rgba.buffer), {
      raw: { width: n, height: n, channels: 4 },
    })
      .flatten({ background: "#ebe8e3" })
      .webp({ quality: 94 })
      .toFile(path + "/" + label + ".webp");
  }
  await frame("front");
  await frame("back", Math.PI);
  await frame("side", Math.PI / 2);
  await frame("angle", -0.62);
  if (!quick) {
    const [x, y, a, b] = focus[id];
    await frame("fabric", 0, 5.1, x, y, 0);
    await frame("stitch", 0, 5.65, a, b, 0);
    const foot = p.category === "Bottoms",
      short = id === "cap",
      vest = id === "dune";
    const grip = foot
      ? new Vector3(0.46, short ? -0.68 : -1.26, 0.22)
      : vest
        ? new Vector3(0.66, -0.97, 0.35)
        : new Vector3(
            1.21,
            ["rive", "terre", "nuit"].includes(id) ? 0.013 : -0.92,
            0.25,
          );
    rig.fabric.grip(1, grip);
    rig.fabric.pull(1, new Vector3(0.258, 0.404, 0.191));
    for (let j = 0; j < 6; j++) rig.advance(1 / 36, 0);
    await frame("pull", -0.14, 0.94);
    rig.fabric.release(1);
    for (let j = 0; j < 21; j++) {
      const angle = (j: number) =>
        j < 0 || j >= 12 ? 0 : Math.sin((j * Math.PI) / 6) * 0.66;
      for (let sub = 0; sub < 2; sub++)
        rig.advance(1 / 32, (angle(j) - angle(j - 1)) * 16);
      await frame(
        "motion" + String(j).padStart(2, "0"),
        -0.14 + angle(j),
        0.94,
        0,
        0,
        0.061,
        400,
      );
    }
  }
  console.log(
    id,
    rig.fabric.particleCount,
    rig.pieces.reduce((n, g) => n + g.position.count, 0),
  );
  rig.dispose();
}
async function main() {
  for (const p of products)
    if (!names.length || names.includes(p.id)) await inspect(p);
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
