# ORSENNE garment review

## Method and limits

The baseline is site revision 10ea279. The study loads the shipping compressed GLBs with the same decoder, solver, camera scale and software rasterizer as the storefront. The fixed backgrounds and close cameras are for inspection. Motion sequences start with the cloth held, then sample its release, turn, reversal and settling. The captures use the CPU path. A WebGL-capable device is required to evaluate the studio reflections and physical sheen.

The original ORSENNE panels remain the source. The [Fashion-MNIST sprite](https://github.com/zalandoresearch/fashion-mnist/blob/master/doc/img/fashion-mnist-sprite.png) contains Zalando article photographs reduced to 28 × 28 grayscale pixels under the [MIT license](https://github.com/zalandoresearch/fashion-mnist#license). These allow rough checks of shoulder slope, arm reach, rise and taper. Their resolution cannot establish fabric fidelity, exact fit or stitch scale. Cap and Dune have only general proportion references. The supplied jogger photo also informed the retained Anse drape. No catalogue photo was mapped onto a garment.

For a photographic match, obtain the corresponding physical sample or licensed garment scan or sewn CAD export with aligned UVs, inner construction and trims. Each fabric needs scale-calibrated macro photography, measured base colour, normal, roughness and directional reflectance data. A matching multi-view photo set, bend and stretch measurements, and web redistribution rights are still needed. Fold placement, weave and stiffness here are authored approximations. Hard pulls can still show contact between adjacent layers. The models do not support full inversion or collision of every sewn layer.

## Construction observations

- **Serein** · The sleeve now follows a curved armhole. The collar and zip open onto a lining. The cropped down cut remains fuller and more regular than the coat references.
- **Brume** · A deeper centre seam pulls the hood down the back. Cord strands, eyelets and a double pocket edge are visible. The cowl holds its shape more firmly than unsupported fleece.
- **Lande** · The wide knee line and stacked hem are preserved. Stitch rows follow the flap and pocket edges. The two cargo pockets remain quite symmetrical.
- **Dune** · The side view exposes a continuous facing inside the armhole. The stand collar remains deliberately tall. Comparable vest photography is missing.
- **Rive** · A turned neck, dropped shoulders, double hem and distinct face and back tension show best at an angle. The neckline remains cleaner than worn cotton.
- **Anse** · The supplied photo shows a loose leg with an off-centre fall. The original cut is retained, including the ribbed cuff. Pocket and waist stitching now follow the gathers. The reference crops the ankle.
- **Orme** · The collar lies lower and the sleeve head joins the body. Four pockets have sewn edges. Its upper sleeve remains more rounded than the flat coat photographs.
- **Vol** · The shoulder break is closed. Staggered teeth and a loop pull follow the placket. The structured sleeve keeps more volume than a lightweight shell.
- **Roux** · The neck turns inward over the rib and the sleeve eases into the shoulder. Heavy folds remain concentrated above the cuff.
- **Marin** · The narrow wrist and neck binding stay visible in profile. Stripes follow the moving panels. Print alignment is approximate around the underarm.
- **Terre** · The two collar points now fall toward the placket. The knit still lacks measured piqué relief.
- **Nuit** · The pocket and cuff have separate stitch lines. The dark dye hides much of the detail head on.
- **Selve** · Double rows and contrasting pockets track the original straight leg. The denim still needs a measured wash map.
- **Sol** · The waistband has a turned edge and sewn pocket entries. Lower creases are more regular than pressed wool.
- **Piste** · The side tapes retain their full length and follow the folds. Pocket and waistband stitching are tonal. The broad leg is preserved.
- **Cap** · The flap stitches move with the cargo pocket. Short-leg support ends higher than the full-length cuts. Full-length trouser references only establish the upper proportions.

## Mesh and shading decisions

The original viewer already used a two-sheet lattice and eight weights per visual vertex. The revision retains that transfer, marks cells from the actual panel vertices, removes constraints crossing gaps and limits grip transfer between neighbouring limbs. Nearest-node binding can step at cell boundaries. Triangle barycentric embedding with a normal offset is useful with a matching sewn proxy, but here the surfaces include padded layers, fasteners and inner faces. Trilinear displacement from the rest pose retains those offsets without relying on a single triangle normal.

The 16 meshes contain 57,577–97,880 decoded vertices each, bound to 294–580 active particles. The 90 Hz solver changes from five constraint passes to three under sustained slow frames. Material response and strain caps limit stretch. Full geometry stays resident at all distances. Texture mip levels and filtered grain change with projected size. The GPU handles physical shading and shadows, while constraint projection and mesh transfer run on the CPU.

The lossless WebP tiles pack normal slopes in red and blue, and roughness in green. Original noise and yarn equations provide variation at two scales. A separate UV set keeps the grain fixed to the fabric under a pull. The EXR is studio.exr by Greg Zaal, Poly Haven, CC0, distributed with Blender's studio lights. The CPU renderer uses baked occlusion, directional lighting, relief and a short screen-space contact shadow pass for large views.

## Reproduction

Run npm ci, python3 scripts/weave.py (NumPy and Pillow), npm run models, and bash scripts/render.sh (Blender and ImageMagick). Run npm test and npm run typecheck. Run node --import tsx scripts/inspect.ts to capture all cuts, or pass individual garment IDs after the script. Set CAPTURE_DIR to choose an output path. QUICK=1 renders just the four general views. The tests cover normalized transfer weights, variation across cages, aggressive reversal and recovery, map channels, compression, contact, gestures, zip and cord behaviour, customization and shopping state.
