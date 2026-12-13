import { find } from "./collection";
import * as T from "three";
import { Garment } from "./garment";
import { separate } from "./atelier";
const { clamp } = T.MathUtils;
export const magnification = (
  w: number,
  h: number,
  room = false,
  id?: string,
) =>
  room
    ? Math.min(w / 4.6, h / 7.15)
    : id === "cap"
      ? Math.min(w / 2.72, h / 2.6)
      : Math.min(w / 3.8, h / 3.55);
type Hit = { name: string; point: T.Vector3 };
type Gesture = "turn" | "hold" | "pull" | "zip" | "cord" | "zoom";
type Pointer = {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  start: number;
  gesture: Gesture;
  label: string;
  point: T.Vector3;
  part: string;
  zip: number;
};

export function intent(
  rig: Garment,
  hit: Hit,
  force = false,
): [Gesture, string, string] {
  const {
      name,
      point: { x, y, z },
    } = hit,
    part = name.split("_")[0];
  const pants = find(rig.id).category === "Bottoms",
    ax = Math.abs(x);
  if (
    !force &&
    rig.zip &&
    (part === "slider" ||
      (z > 0.26 &&
        ax < 0.118 &&
        y < rig.slider + 0.12 &&
        y > rig.slider - 0.32))
  )
    return ["zip", "Zipper", part];
  if (
    !force &&
    rig.id === "brume" &&
    (part.startsWith("cord") ||
      (z > 0.33 && Math.abs(ax - 0.17) < 0.083 && y > 0.045 && y < 0.91))
  )
    return [
      "cord",
      "Drawstring",
      part.startsWith("cord") ? part : x < 0 ? "cordL" : "cordR",
    ];
  if (part === "neck" || (!pants && y > 0.91 && ax < 0.71))
    return ["pull", rig.id === "brume" ? "Hood" : "Collar", part];
  if (part === "waist" || part === "hem" || (!pants && ax < 1 && y < -0.81))
    return ["pull", pants ? "Waistband" : "Hem", part];
  if (
    rig.id === "anse" &&
    z > 0.04 &&
    y > 0.87 &&
    y < 1.38 &&
    Math.abs(Math.abs(x - 0.08) - (0.42 + 0.44 * (1.38 - y))) < 0.11
  )
    return ["pull", "Pocket", part];
  if (
    z > 0.14 &&
    ((rig.id === "nuit" && x > 0.23 && x < 0.74 && y > -0.02 && y < 0.55) ||
      (rig.id === "orme" &&
        ax > 0.19 &&
        ax < 0.78 &&
        ((y > -0.8 && y < -0.57) || (y > -0.03 && y < 0.44))) ||
      (rig.id === "cap" && ax > 0.43 && y > -0.48 && y < 0.22) ||
      (pants &&
        rig.id !== "anse" &&
        ax > 0.44 &&
        y > (rig.id === "cap" ? 0.45 : 0.89)) ||
      (rig.id === "lande" && y > -0.23 && y < 0.39 && ax > 0.35) ||
      (rig.id === "brume" && y > -0.91 && y < -0.24 && ax < 0.81) ||
      (rig.zip && y > -0.96 && y < -0.22 && ax > 0.46 && ax < 0.92))
  )
    return ["pull", "Pocket", part];
  if (pants && y < 0.49)
    return [
      "pull",
      y < (rig.id === "cap" ? -0.62 : -1.23) ? "Cuff" : "Trouser leg",
      part,
    ];
  if (!pants && (part === "left" || part === "right" || ax > 0.94))
    return ["pull", y < -1.02 ? "Cuff" : "Sleeve", part];
  return [force ? "pull" : "hold", force ? "Fabric" : "Body", part];
}
// Both renderers use a camera on +Z. Rotating the stage keeps lighting,
// picking and camera-relative pull directions consistent.
export function handle(
  canvas: HTMLCanvasElement,
  stage: T.Object3D,
  rig: Garment | undefined,
  render: (zoom: number, quick: boolean) => void,
  back = false,
) {
  const initialYaw = back ? Math.PI : rig?.id === "anse" ? -0.06 : -0.18,
    initialPitch = rig?.id === "anse" ? 0.053 : 0.08;
  let yaw = initialYaw,
    pitch = initialPitch,
    zoom = 1,
    spin = 0,
    lastYaw = yaw,
    lastMove = 0;
  let x = 0,
    y = 0,
    targetZoom = 1,
    targetX = 0,
    targetY = 0,
    spread = 0,
    exploded = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointers = new Map<number, Pointer>();
  let raf = 0,
    previous = 0,
    settle = 0,
    lastTap = 0,
    tapX = 0,
    tapY = 0,
    focusedAt = -1000;
  const container = canvas.closest(".productStage");
  const head = container?.querySelector<HTMLElement>(".touch-label");
  const label = (text = "") => {
    if (head && head.textContent !== text) head.textContent = text;
  };
  const scale = () =>
    magnification(canvas.clientWidth, canvas.clientHeight, !rig, rig?.id) *
      zoom || 1;
  const ray = new T.Raycaster();
  function hit(e: MouseEvent): Hit | undefined {
    if (!rig || exploded || spread > 0.005) return;
    const b = canvas.getBoundingClientRect(),
      s = scale();
    ray.ray.origin.set(
      (e.clientX - b.left - b.width / 2) / s,
      (b.top + b.height / 2 - e.clientY) / s,
      7,
    );
    ray.ray.direction.set(0, 0, -1);
    const result = ray.intersectObject(stage, true)[0];
    if (result)
      return {
        name: result.object.name,
        point: stage.worldToLocal(result.point),
      };
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(t: number) {
    raf = 0;
    const dt = previous ? clamp((t - previous) / 1000, 0.001, 0.066) : 1 / 60;
    previous = t;
    if (!pointers.size && Math.abs(spin) > 0.025 && !reduced) {
      spin *= Math.exp(-6.9 * dt);
      yaw += spin * dt;
    } else if (!pointers.size) spin = 0;
    const speed = clamp((yaw - lastYaw) / dt, -10, 10);
    lastYaw = yaw;
    const mix = reduced ? 1 : 1 - Math.exp(-16 * dt);
    const ease = (a: number, b: number) =>
      Math.abs(a - b) < 0.001 ? b : a + (b - a) * mix;
    zoom = ease(zoom, targetZoom);
    x = ease(x, targetX);
    y = ease(y, targetY);
    if (rig) {
      if (spread !== Number(exploded)) {
        spread = ease(spread, Number(exploded));
        separate(rig.mesh, spread);
      }
      if (rig.moving || speed) rig.advance(dt, reduced || exploded ? 0 : speed);
    }
    stage.rotation.set(pitch, yaw, 0, "XYZ");
    stage.position.set(x, y, 0);
    stage.updateMatrixWorld(true);
    const active = !!(
      (spin && !pointers.size && !reduced) ||
      rig?.moving ||
      zoom !== targetZoom ||
      x !== targetX ||
      y !== targetY ||
      spread !== Number(exploded)
    );
    container?.classList.toggle("detail-zoom", zoom > 1.4);
    render(zoom, active || !!pointers.size);
    if (active) schedule();
    else previous = 0;
  }
  const distance = () => {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };
  function changeZoom(z: number) {
    targetZoom = clamp(z, 0.68, 3.45);
    if (targetZoom < 1.2) targetX = targetY = 0;
    schedule();
  }
  function focus(point: T.Vector3, title: string) {
    focusedAt = performance.now();
    if (targetZoom > 1.45) {
      changeZoom(1);
      return;
    }
    const pt = point.clone().applyQuaternion(stage.quaternion);
    targetX = -pt.x;
    targetY = -pt.y;
    changeZoom(2.68);
    label(title === "Pocket" ? "Pocket detail" : "Detail view");
    clearTimeout(settle);
    settle = window.setTimeout(() => label(), 1200);
  }
  function release(p: Pointer) {
    rig?.fabric.release(p.id);
    if (p.gesture === "cord") rig?.cords.get(p.part)?.release();
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
    const h = hit(e);
    const [gesture, title, part] =
      h && rig ? intent(rig, h, e.shiftKey) : ["turn" as const, "Rotate", ""];
    const p: Pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      start: e.timeStamp,
      gesture,
      label: title,
      point: h?.point ?? new T.Vector3(),
      part,
      zip: rig?.opening ?? 0,
    };
    pointers.set(p.id, p);
    spin = 0;
    lastMove = e.timeStamp;
    clearTimeout(settle);
    if (
      pointers.size === 2 &&
      [...pointers.values()].some((v) => !["pull", "cord"].includes(v.gesture))
    ) {
      for (const other of pointers.values()) {
        release(other);
        other.gesture = "zoom";
      }
      label("Zoom");
    } else {
      if (gesture === "pull") rig?.fabric.grip(p.id, p.point);
      label(
        gesture === "hold"
          ? "Turn · Hold to pinch fabric"
          : gesture === "zip"
            ? "Slide zipper"
            : title,
      );
    }
    schedule();
  }
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const old = p.gesture === "zoom" && pointers.size === 2 ? distance() : 0;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const u = p.x - p.startX,
      v = p.y - p.startY;
    if (p.gesture === "zoom") {
      if (old) changeZoom((targetZoom * distance()) / old);
      return;
    }
    if (p.gesture === "hold") {
      if (e.timeStamp - p.start >= 285) {
        p.gesture = "pull";
        rig?.fabric.grip(p.id, p.point);
        label("Fabric");
      } else if (Math.hypot(u, v) > 3) {
        p.gesture = "turn";
        label("Rotate");
      }
    }
    if (p.gesture === "turn") {
      const amount = dx * clamp(1.92 / scale(), 0.006, 0.022);
      yaw += amount;
      pitch = clamp(pitch + dy * 0.008, rig ? -1.41 : 0, 1.41);
      targetX = targetY = 0;
      spin = clamp(
        0.38 * spin +
          (0.62 * amount * 1000) / Math.max(9, e.timeStamp - lastMove),
        -6,
        6,
      );
      lastMove = e.timeStamp;
    } else if (rig) {
      const delta = new T.Vector3(u / scale(), -v / scale(), 0).applyQuaternion(
        stage.quaternion.clone().invert(),
      );
      if (p.gesture === "zip") {
        rig.opening = clamp(p.zip + v / scale() / 1.8, 0, 1);
        rig.fabric.wake();
        label(
          rig.opening === 0 ? "Zipped" : rig.opening === 1 ? "Open" : "Zipper",
        );
      } else if (p.gesture === "cord")
        rig.cords.get(p.part)?.hold(p.point.y, delta);
      else rig.fabric.pull(p.id, delta);
    }
    schedule();
  }
  function up(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(p.id);
    release(p);
    if (reduced || e.timeStamp - lastMove > 65) spin = 0;
    if (!pointers.size) {
      label();
      if (reduced && rig) {
        rig.fabric.reset();
        for (const cord of rig.cords.values()) cord.reset();
        rig.update();
      }
    }
    if (
      e.type === "pointerup" &&
      p.part &&
      Math.hypot(p.x - p.startX, p.y - p.startY) < 6 &&
      p.gesture !== "zoom"
    ) {
      if (
        p.label === "Pocket" ||
        (lastTap &&
          e.timeStamp - lastTap < 450 &&
          Math.hypot(p.x - tapX, p.y - tapY) < 24)
      ) {
        lastTap = 0;
        if (performance.now() - focusedAt > 460) focus(p.point, p.label);
      } else {
        lastTap = e.timeStamp;
        tapX = p.x;
        tapY = p.y;
      }
    }
    schedule();
  }
  function cancel() {
    for (const p of pointers.values()) release(p);
    pointers.clear();
    spin = 0;
    label();
    schedule();
  }
  function keyboard(e: KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      yaw += e.key === "ArrowLeft" ? -0.23 : 0.23;
    else if (e.key === "ArrowUp" || e.key === "ArrowDown")
      pitch = clamp(
        pitch + (e.key === "ArrowUp" ? -0.13 : 0.13),
        rig ? -1.4 : 0,
        1.4,
      );
    else if (["+", "=", "-"].includes(e.key))
      changeZoom(targetZoom * (e.key === "-" ? 0.85 : 1.18));
    else if (e.key.toLowerCase() === "z" && rig?.zip && !exploded) {
      rig.opening = rig.opening > 0.5 ? 0 : 1;
      rig.fabric.wake();
    } else if (e.key === "Home") {
      yaw = lastYaw = initialYaw;
      pitch = initialPitch;
      spin = 0;
      changeZoom(1);
      rig?.reset();
    } else return;
    e.preventDefault();
    schedule();
  }
  const abort = new AbortController(),
    signal = abort.signal;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    rig
      ? "Interactive garment. Drag edges to pull, drag the centre to rotate, double tap a detail to zoom. Arrow keys rotate, plus and minus zoom, Home resets." +
          (rig.zip ? " Z toggles zipper." : "")
      : "Fitting room. Arrow keys rotate. Plus and minus zoom.",
  );
  canvas.addEventListener("pointerdown", down, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  for (const type of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(type, up, { signal });
  canvas.addEventListener(
    "dblclick",
    (e) => {
      if (!rig || performance.now() - focusedAt < 520) return;
      const h = hit(e);
      if (h) focus(h.point, intent(rig, h)[1]);
    },
    { signal },
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      changeZoom(
        targetZoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.00135)),
      );
    },
    { passive: false, signal },
  );
  canvas.addEventListener("keydown", keyboard, { signal });
  window.addEventListener("blur", cancel, { signal });
  const observer = new ResizeObserver(schedule);
  observer.observe(canvas);
  schedule();
  return {
    schedule,
    setExploded(value: boolean) {
      if (value === exploded) return;
      cancel();
      exploded = value;
      rig?.reset();
      changeZoom(1);
    },
    dispose() {
      clearTimeout(settle);
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      label();
      container?.classList.remove("detail-zoom");
    },
  };
}
