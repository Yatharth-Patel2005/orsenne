# ORSENNE · Garment study
## Release 2 inspection · 4b29135

- Preserve the photography, typography and vermilion campaign. Three-dimensional fitting was hidden behind a portrait. The studio offered orbit instructions without feedback about where to grab. Its hint disappeared on phones.
- The six compressed procedural models use overlapping surfaces and projected print islands. The down pieces have a continuous shell beneath decorative zips. The hoodie cords are merged into the neck trim. The shirt has bulbous overlapping sleeves with dark caps and a black waistband. The pants have a straight crotch bridge and rigid block pockets. There is no fully sewn interior to turn through an opening.
- One camera-angle spring in the vertex shader pushes the shell but leaves trims, picking, shadows and normals behind. It ignores weight and contact. Glossy highlights exacerbate the inflated silhouette. The fallback draws nothing interactive until movement, uses a different camera, rebuilds assets with each material change and lacks motion.
- Quantized transforms differ by node. Sharing edited geometry would leak changes between products. Driving every triangle directly would require hundreds of thousands of constraints per substep. Keep mesh compression and on-demand rendering.
- The fitting room is a styling preview with an approximate articulated form. Browser-local bag, saved items and demo orders are independent of the site's access control. No commercial checkout or sizing service is connected.

## Phases and design
1. Recut the jersey shirt around common armhole curves. Part the jackets at the front, layer the lining, split the hardware and cords and rebake the garment views.
2. Bind all surfaces to one reduced cloth simulation per item and use one picking and control system across renderers. Keep mannequin posing distinct from free manipulation.
3. Link directly to a full-screen garment study. Check pointer capture, two simultaneous pulls, zipper reversibility, damped recovery, garment switching, lighting, controls, phone layouts, the bag and the production build.

A full mesh XPBD solve with triangle self-contact is expensive on low-powered phones. GPU-only compute complicates picking and excludes the software path. Explicit springs alone are sensitive to missed frames. Use a fixed-step damped Verlet predictor with elastic support and position-based distance, shear, bend and contact projections. Interpolate the field onto detailed vertices including bindings and seams. This approximates drape under gravity about a supported rest pose. Mass and compliance are art-directed values. Particle contacts cannot guarantee intersection-free folds.

## Collection surface and cut review

![Rive at the same camera angle before and after the recut](rive-comparison.webp)

Left shows the software-rendered Rive tee from 72773dd. Right shows the revised jersey. Both use the Bone colourway, an orthographic camera, yaw −0.18 rad, pitch 0.08 rad and unit zoom. The studio photograph guided the longer sleeve, looser body and side folds. The inside neck label carries the house emblem to keep the chest plain.

Brume uses a turned hood and curved drawstrings. Dune has openings cut through the sides. Lande has a continuous rise and folded thigh pockets. The heavier folds on Anse retain the earlier portrait measurements. Inferred surfaces, including pocket interiors, remain simplified. Sleeve contact with the body can still intersect in extreme poses.

The asset builder samples occlusion from 96 directions in the rest pose and stores it in vertex colour. This improves contact shading at low cost but cannot follow changing light occlusion during an extreme pull. Real-time shadows supplement it on capable devices. A second coordinate set anchors surface detail independently of the print. Both rendering paths sample deterministic fabric tiles. The software path uses a cheaper approximation of the lighting and bump response.
