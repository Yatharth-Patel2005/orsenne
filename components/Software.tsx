import { useEffect, useRef } from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as T from "three";
import { Design } from "@/lib/collection";
import { lowerFit, mannequin, clothMap, plinth } from "@/lib/atelier";
import { draw, surfaces } from "@/lib/raster";
import { Garment } from "@/lib/garment";
import { handle } from "@/lib/handling";
import type { SceneProps } from "./Viewer";
const cache = new Map<string, Promise<T.Group>>();
async function model(id: string) {
  if (!cache.has(id)) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    cache.set(
      id,
      loader
        .loadAsync("/models/" + id + ".glb")
        .then((g) => g.scene)
        .catch((err) => {
          cache.delete(id);
          throw err;
        }),
    );
  }
  return (await cache.get(id))!.clone();
}
const tiles = new Map<string, Promise<Uint8ClampedArray | undefined>>();
function relief(d?: Design) {
  if (!d) return;
  if (!tiles.has(d.fabric)) {
    const img = new Image();
    img.src = "/textiles/" + d.fabric.toLowerCase() + ".webp";
    tiles.set(
      d.fabric,
      img
        .decode()
        .then(() => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 1024;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, 1024, 1024).data;
        })
        .catch(() => undefined),
    );
  }
  return tiles.get(d.fabric);
}
async function texture(d?: Design) {
  if (!d || (!d.print && d.pattern === "Solid")) return;
  const c = await clothMap(d);
  return c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
}
function mount(
  canvas: HTMLCanvasElement,
  main: T.Group,
  second: T.Group | null,
  props: SceneProps,
) {
  const stage = new T.Group();
  const rig = second
    ? undefined
    : new Garment(main, props.design.id, props.design.fabric);
  stage.add(main);
  const top = surfaces(main, props.design),
    bottom = second ? surfaces(second, props.outfit) : [];
  const extras = second
    ? [mannequin(props.design.id, props.pose ?? 0, props.outfit?.id), plinth()]
    : [];
  if (second) {
    main.position.y = 1.05;
    const fit = lowerFit(props.outfit?.id);
    second.position.y = fit.y;
    second.scale.set(...fit.scale);
    stage.add(second, ...extras);
  }
  const parts = [...top, ...bottom, ...extras.flatMap((g) => surfaces(g))];
  let light = props.light,
    ready = false,
    revision = 0,
    max = 510;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  const controls = handle(
    canvas,
    stage,
    rig,
    (zoom, quick) => {
      const cw = canvas.clientWidth,
        ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const start = performance.now();
      const factor = Math.min(
        quick ? 1 : 2,
        (quick ? max : 1650) / Math.max(cw, ch),
      );
      const w = Math.max(1, Math.round(cw * factor)),
        h = Math.max(1, Math.round(ch * factor));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const image = new ImageData(
        draw(parts, { pitch: 0, yaw: 0, zoom }, w, h, light, !!second),
        w,
        h,
      );
      ctx.putImageData(image, 0, 0);
      if (quick) {
        const elapsed = performance.now() - start;
        max = T.MathUtils.clamp(
          max + (elapsed > 34 ? -35 : elapsed < 16 ? 20 : 0),
          340,
          680,
        );
      }
      if (!ready) {
        ready = true;
        props.onLoad();
      }
    },
    props.design.back,
  );
  let previous: SceneProps | undefined;
  return {
    update(next: SceneProps) {
      controls.setExploded(!!next.explode);
      light = next.light;
      controls.schedule();
      if (previous?.design === next.design && previous.outfit === next.outfit)
        return;
      previous = next;
      if (rig) rig.fabric.fabric = next.design.fabric;
      const token = ++revision;
      Promise.all([
        texture(next.design),
        texture(next.outfit),
        relief(next.design),
        relief(next.outfit),
      ])
        .then(([a, b, topDetail, bottomDetail]) => {
          if (token !== revision) return;
          for (const p of top)
            if (p.design) {
              p.design = next.design;
              p.pixels = a;
              p.detail = topDetail;
            }
          for (const p of bottom)
            if (p.design) {
              p.design = next.outfit;
              p.pixels = b;
              p.detail = bottomDetail;
            }
          controls.schedule();
        })
        .catch(() => {
          if (token === revision) next.onFail();
        });
    },
    dispose() {
      revision++;
      controls.dispose();
      rig?.dispose();
      for (const o of extras)
        o.traverse((n) => {
          if (n instanceof T.Mesh) {
            n.geometry.dispose();
            n.material.dispose();
          }
        });
    },
  };
}
export default function Software(props: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null),
    viewer = useRef<ReturnType<typeof mount> | null>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
    viewer.current?.update(props);
  }, [props]);
  const id = props.design.id,
    outfit = props.outfit?.id,
    pose = props.pose;
  useEffect(() => {
    let cancelled = false;
    Promise.all([model(id), outfit ? model(outfit) : null])
      .then(([main, second]) => {
        if (cancelled) return;
        viewer.current = mount(ref.current!, main, second, latest.current);
        viewer.current.update(latest.current);
      })
      .catch(() => {
        if (!cancelled) latest.current.onFail();
      });
    return () => {
      cancelled = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [id, outfit, pose]);
  return (
    <canvas
      className="gl"
      ref={ref}
      style={{ width: "100%", height: "100%" }}
    />
  );
}
