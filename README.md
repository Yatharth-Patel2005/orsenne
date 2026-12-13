# ORSENNE

A Next.js App Router storefront for 16 original technical fashion pieces. The private deployment relies on the hosting platform's ChatGPT sign-in. The browser stores the wishlist, bag, artwork and demo order history locally. No transaction, fulfilment or third-party upload occurs.

## Run locally

Use Node 22 or 24 and npm. Run `npm ci`, then `npm run dev`. The application works without credentials. The hosting platform supplies the two top-level authentication routes in production. A local static server does not authenticate visitors.

- `npm test` decodes every GLB and checks visual state changes, search, bag variants and totals.
- `npm run typecheck` checks TypeScript.
- `npm run build` creates a static export in `out/` with a detail page per garment.

## Deploy on Vercel

Import the repository at its root. The included `vercel.json` builds and serves the static Next.js export, including the GLBs and product routes. No environment variables, Blender or payment keys are required. On Vercel the storefront runs in guest mode. ChatGPT authentication belongs to the private ChatGPT Site only. Orders stay on the current browser and origin.

## Model pipeline

Run `npm run models` to generate all 16 GLBs from the panel definitions in `scripts/tailor.mjs`. Meshoptimizer quantizes and compresses the exported geometry. The same operation stages uncompressed versions in `/tmp/orsenne`. Run `bash scripts/render.sh` on Linux with Blender 4.3 and ImageMagick installed to refresh the optional stills. The committed assets are ready to serve.

Each part has a construction group and material role separated by an underscore. The first determines its explosion offset. The second separates customizable shells from trims, tags and hardware. The two halves of the UV map represent front and back. Edits are previewed on these surfaces and uploaded prints are resized locally to 512 pixels on the longest edge.

## Runtime

The campaign opens a full-screen 3D garment study. The product view and Atelier use the same controls. Spin the body or the empty surround. Grab a sleeve, cuff, collar or hem directly. Hold the body before pulling or use Shift and drag. Two edges can be pulled at once. Start one finger at the centre to pinch zoom. Tap a pocket, double-tap a surface or use the wheel to inspect. Drag the visible slider on Serein, Vol and Dune or either cord on Brume. With the canvas focused, use arrows to turn, plus and minus to zoom, Z to toggle compatible zippers and Home to reset.

The reduced position-based solver advances in 1/90 second steps with a six-step catch-up limit. Trilinear binding moves the detailed mesh and its trims together. Rendering stops after motion settles. React Three Fiber uses an orthographic garment camera, studio HDR reflections and adaptive pixel density. The software depth renderer shares the solver, reduces resolution during gestures and adds short contact shadows to detailed views. Still renders cover loading and decoder failures.

The models support transient folds and limited particle contact. Display forms lack the sewn interiors required for inside-out manipulation and full layer collision. The mannequin remains an outfit and pose preview. See [the updated garment review](docs/garment-realism.md) and [the audit](docs/garment-audit.md) for the trade-offs.

## Acceptance checks

1. Open a piece, select Explore in 3D, then rotate and zoom a garment. Switch colours, toggle construction, cycle lighting and reset the view.
2. In Atelier choose a fabric and pattern, try the sample logo, move the print to the back and adjust all three sliders.
3. Try the design in the fitting room. Swap both pieces, turn the mannequin, select independent sizes and add the full look.
4. Inspect both lines, change quantity, review the subtotal and place a demo order. The receipt appears in Account after reloading.
5. Search by fabric, combine with category filters, save a piece, reload and inspect Wishlist. Toggle the theme and repeat at phone width.
