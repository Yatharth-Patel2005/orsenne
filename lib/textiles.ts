import * as T from "three";

// The fabric uses an independent coordinate set. Derive it in garment space
// once, before pulling the mesh. Front/back print islands cannot stretch it.
export function setGrain(mesh: T.Mesh) {
  const g = mesh.geometry;
  if (g.attributes.uv1) return;
  mesh.updateMatrix();
  const p = g.attributes.position,
    v = new T.Vector3(),
    uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix);
    uv.setXY(i, (v.x + 0.53 * v.z) * 1.54, (v.y - 0.29 * v.z) * 1.54);
  }
  g.setAttribute("uv1", uv);
}
function noise(x: number, y: number, size = 256) {
  let n =
    Math.imul(x & (size - 1), 0x1f1f1f1f) ^
    Math.imul(y & (size - 1), 0x4a39b70d);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) & 255) / 255 - 0.5;
}
function value(x: number, y: number, step: number) {
  const size = 256 / step,
    i = Math.floor(x / step),
    j = Math.floor(y / step);
  const a = x / step - i,
    b = y / step - j;
  return (
    (1 - b) * ((1 - a) * noise(i, j, size) + a * noise(i + 1, j, size)) +
    b * ((1 - a) * noise(i, j + 1, size) + a * noise(i + 1, j + 1, size))
  );
}
const cache = new Map<string, Uint8Array>();
// R = relief, G = dye variation, B = broad variations in yarn density.
// Integer periods give a seamless swatch with no external texture downloads.
export function fibres(fabric: string) {
  const existing = cache.get(fabric);
  if (existing) return existing;
  const tile = new Uint8Array(256 * 256 * 4);
  const pack = (n: number) =>
    Math.round(Math.max(0, Math.min(255, 128 + 127 * n)));
  const { sin, cos, PI } = Math;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const index = (y * 256 + x) * 4,
        fuzz = noise(x, y),
        fine = value(x, y, 2),
        slub = value(x, y, 8),
        cloud = value(x, y, 32);
      const a = (x * PI) / 2 + slub * 0.54,
        b = (y * PI) / 2 + cloud * 0.77;
      let surface, dye;
      switch (fabric) {
        case "Twill":
          surface = 0.5 * sin(a + b) + 0.22 * cos(b * 2) + 0.63 * fuzz;
          dye = 0.25 * surface + 0.42 * slub + 0.6 * fuzz + 0.21 * cloud;
          break;
        case "Nylon":
          surface =
            0.21 * sin(a) * cos(b) + 0.23 * fuzz + 0.54 * fine + 0.52 * slub;
          dye = 0.48 * fuzz + 0.32 * fine + 0.32 * slub;
          break;
        case "Satin":
          surface = 0.31 * sin(a) + 0.18 * cos(b) + 0.23 * fuzz;
          dye = 0.18 * surface + 0.2 * fuzz;
          break;
        case "Fleece":
          surface = fuzz + 0.64 * fine + 0.29 * slub;
          dye = 1.23 * fuzz + 0.82 * fine + 0.48 * slub + 0.21 * cloud;
          break;
        default:
          // Interlocking columns of jersey loops.
          surface = 0.38 * cos(a) + 0.29 * cos(b + 1.9 * cos(a)) + 0.61 * fuzz;
          dye =
            0.32 * surface +
            0.54 * fuzz +
            0.31 * fine +
            0.29 * slub +
            0.17 * cloud;
      }
      tile[index] = pack(surface);
      tile[index + 1] = pack(dye);
      tile[index + 2] = pack(0.44 * cloud + 0.56 * slub);
      tile[index + 3] = 255;
    }
  cache.set(fabric, tile);
  return tile;
}
export function weave(fabric: string) {
  const tex = new T.DataTexture(fibres(fabric), 256, 256);
  tex.channel = 1;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
export function finish(
  m: T.MeshStandardMaterial,
  bump: T.Texture,
  fabric: string,
) {
  m.bumpMap = bump;
  m.bumpScale = fabric === "Satin" ? 0.036 : fabric === "Nylon" ? 0.115 : 0.154;
  m.toneMapped = false;
  m.envMapIntensity = fabric === "Satin" ? 0.86 : 0.32;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
   #include <color_fragment>
   vec2 fibre = texture2D(bumpMap, vBumpMapUv).gb - 0.5;
   diffuseColor.rgb *= 1.0 + fibre.x * 0.56 + fibre.y * 0.115;
  `,
      )
      .replace(
        "#include <opaque_fragment>",
        `
   // Indirect, soft bounce inside a studio cyclorama. Keep the key light
   // and shadow map; reduce dielectric glints on the rough cotton nap.
   float nap = smoothstep(0.48, 0.95, roughnessFactor);
   float grazing = pow(1.0 - saturate(abs(dot(normal, geometryViewDir))), 3.0);
   outgoingLight = 0.87 * totalDiffuse + diffuseColor.rgb * (0.245 + nap * 0.14 * grazing)
                  + totalSpecular * mix(0.84, 0.17, nap);
   if (!gl_FrontFacing) outgoingLight *= 0.53;
   #include <opaque_fragment>
  `,
      );
  };
  m.customProgramCacheKey = () => "orsenne-fibre-1";
  m.needsUpdate = true;
}
