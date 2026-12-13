"use client";
import * as T from "three";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  Suspense,
} from "react";
import { Design, shades } from "@/lib/collection";
import gsap from "gsap";
import type { SceneProps } from "./Viewer";

import {
  lowerFit,
  cloneGarment,
  moods,
  clothMap,
  roughness,
  mannequin,
  plinth,
} from "@/lib/atelier";
import { finish, weave, setGrain } from "@/lib/textiles";
import { Garment as Rig } from "@/lib/garment";
import { handle, magnification } from "@/lib/handling";
function Garment({
  design,
  controls,
}: {
  design: Design;
  controls?: SceneProps;
}) {
  const { scene } = useGLTF("/models/" + design.id + ".glb", false, true);
  const clone = useMemo(() => cloneGarment(scene), [scene]);
  const { invalidate, camera, gl } = useThree();
  const stage = useRef<T.Group>(null!);
  const interactive = !!controls;
  const rig = useMemo(
    () => (interactive ? new Rig(clone, design.id, design.fabric) : undefined),
    [clone, interactive, design.id],
  );
  const input = useRef<ReturnType<typeof handle> | null>(null);
  const onLoad = controls?.onLoad;
  useLayoutEffect(() => {
    if (!rig) return;
    const canvas = gl.domElement;
    const ortho = camera as T.OrthographicCamera;
    input.current = handle(
      canvas,
      stage.current,
      rig,
      (zoom) => {
        ortho.zoom =
          zoom *
          magnification(
            canvas.clientWidth,
            canvas.clientHeight,
            false,
            design.id,
          );
        ortho.updateProjectionMatrix();
        invalidate();
      },
      design.back,
    );
    onLoad?.();
    return () => {
      input.current?.dispose();
      input.current = null;
    };
  }, [rig, camera, gl, invalidate, design.back, onLoad]);
  useLayoutEffect(() => {
    input.current?.setExploded(!!controls?.explode);
  }, [controls?.explode, rig]);
  useLayoutEffect(() => {
    if (rig) rig.fabric.fabric = design.fabric;
  }, [rig, design.fabric]);
  useLayoutEffect(() => {
    let stale = false,
      map: T.CanvasTexture | undefined;
    const bump = weave(design.fabric);
    const shells: T.MeshStandardMaterial[] = [];
    clone.traverse((n) => {
      if (!(n instanceof T.Mesh) || !n.name.endsWith("_shell")) return;
      if (!(n.material instanceof T.MeshPhysicalMaterial)) {
        const physical = new T.MeshPhysicalMaterial();
        T.MeshStandardMaterial.prototype.copy.call(physical, n.material);
        physical.defines = { STANDARD: "", PHYSICAL: "" };
        n.material.dispose();
        n.material = physical;
      }
      const m = n.material as T.MeshPhysicalMaterial;
      m.normalMap = m.roughnessMap = null;
      shells.push(m);
      m.color.set(shades[design.color]);
      m.roughness = roughness[design.fabric];
      setGrain(n);
      m.map = null;
      finish(m, bump, design.fabric);
    });
    const detail = new T.TextureLoader().load(
      "/textiles/" + design.fabric.toLowerCase() + ".webp",
      (tile) => {
        if (stale) return;
        tile.wrapS = tile.wrapT = T.RepeatWrapping;
        tile.channel = 1;
        tile.flipY = false;
        tile.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        tile.needsUpdate = true;
        for (const m of shells) {
          m.normalMap = m.roughnessMap = tile;
          m.roughness = Math.min(1, roughness[design.fabric] * 1.08);
          m.normalScale.setScalar(design.fabric === "Fleece" ? 0.52 : 0.66);
          m.needsUpdate = true;
        }
        invalidate();
      },
    );
    if (design.pattern !== "Solid" || design.print)
      clothMap(design).then((c) => {
        if (stale) return;
        map = new T.CanvasTexture(c);
        map.flipY = true;
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
        for (const m of shells) {
          m.color.set(0xffffff);
          m.map = map;
          m.needsUpdate = true;
        }
        invalidate();
      });
    invalidate();
    return () => {
      stale = true;
      map?.dispose();
      bump.dispose();
      detail.dispose();
    };
  }, [clone, design, invalidate]);
  useEffect(
    () => () => {
      rig?.dispose();
      clone.traverse((n) => {
        if (n instanceof T.Mesh) n.material.dispose();
      });
    },
    [clone, rig],
  );
  return (
    <group ref={stage}>
      <primitive object={clone} />
    </group>
  );
}
function Stand({ design, outfit, pose = 0 }: SceneProps) {
  const form = useMemo(
    () => mannequin(design.id, pose, outfit?.id),
    [design.id, pose, outfit?.id],
  );
  const platform = useMemo(plinth, []);
  useEffect(
    () => () => {
      form.traverse(dispose);
    },
    [form],
  );
  useEffect(
    () => () => {
      platform.traverse(dispose);
    },
    [platform],
  );
  function dispose(n: T.Object3D) {
    if (n instanceof T.Mesh) {
      n.geometry.dispose();
      n.material.dispose();
    }
  }
  return (
    <group scale={0.427}>
      <primitive object={form} />
      <primitive object={platform} />
      <group position-y={1.05}>
        <Garment design={design} />
      </group>
      {outfit && (
        <group
          position-y={lowerFit(outfit.id).y}
          scale={lowerFit(outfit.id).scale}
        >
          <Garment design={outfit} />
        </group>
      )}
    </group>
  );
}
function Reflections() {
  const { scene, gl, invalidate } = useThree();
  useEffect(() => {
    let gone = false;
    const env = new EXRLoader().load("/textiles/studio.exr", (map) => {
      if (gone) return;
      map.mapping = T.EquirectangularReflectionMapping;
      scene.environment = map;
      scene.environmentIntensity = 0.69;
      invalidate();
    });
    return () => {
      gone = true;
      scene.environment = null;
      env.dispose();
    };
  }, [scene, gl, invalidate]);
  return null;
}
function Display(props: SceneProps) {
  const { design, onLoad } = props;
  const target = useRef<T.Group>(null!);
  const { size, invalidate } = useThree();
  const scale = Math.min(1.04, (size.width / size.height) * 1.87);
  useLayoutEffect(() => {
    const g = target.current;
    const end = design.back ? Math.PI + 0.38 : 0;
    g.rotation.y = end;
    onLoad();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anim = gsap.fromTo(
      g.rotation,
      { y: end - 0.5 },
      {
        y: end,
        duration: 1.25,
        ease: "power3.out",
        onUpdate: () => invalidate(),
      },
    );
    return () => {
      anim.kill();
    };
  }, [design.id, design.back, invalidate, onLoad]);
  return (
    <group ref={target} scale={scale}>
      <Stand {...props} />
    </group>
  );
}
function AdaptiveQuality() {
  const set = useThree((s) => s.setDpr),
    slow = useRef(0);
  const restore = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(restore.current), []);
  useFrame((state, dt) => {
    if (state.viewport.dpr < state.viewport.initialDpr) {
      clearTimeout(restore.current);
      restore.current = setTimeout(() => {
        set(state.viewport.initialDpr);
        state.invalidate();
      }, 285);
    }
    if (dt < 0.25 && dt > 0.041) slow.current++;
    else slow.current = Math.max(0, slow.current - 1);
    if (slow.current > 9 && state.viewport.dpr > 1) {
      set(1);
      slow.current = 0;
    }
  });
  return null;
}
export default function Scene(props: SceneProps) {
  const [lite] = useState(
    () => navigator.hardwareConcurrency <= 4 || innerWidth < 700,
  );
  const mood = moods[props.light ?? 0];
  return (
    <Canvas
      shadows="soft"
      dpr={[1, lite ? 1.2 : 1.8]}
      frameloop="demand"
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        toneMapping: T.NeutralToneMapping,
        toneMappingExposure: 1.04,
      }}
      orthographic={!props.outfit}
      camera={
        props.outfit
          ? { position: [3.47, 1.47, 8.29], fov: 22.7, near: 0.1, far: 70 }
          : { position: [0, 0, 7], zoom: 145, near: 0.1, far: 70 }
      }
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", props.onFail, {
          once: true,
        })
      }
    >
      <hemisphereLight intensity={0.84} groundColor="#777888" />
      <directionalLight
        color={mood.key}
        position={[-3, 5, 3]}
        intensity={3.08}
        castShadow
        shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.0065}
        shadow-camera-left={-2.3}
        shadow-camera-right={2.3}
        shadow-camera-bottom={-2.3}
        shadow-camera-top={2.3}
      />
      <directionalLight
        position={[2, 3, -3]}
        color={mood.rim}
        intensity={3.6}
      />
      <directionalLight position={[4, 1, 2]} intensity={0.72} />
      <Reflections />
      <Suspense fallback={null}>
        {props.outfit ? (
          <Display {...props} />
        ) : (
          <Garment design={props.design} controls={props} />
        )}
      </Suspense>
      {props.outfit && (
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={4}
          maxPolarAngle={props.room ? Math.PI / 2 : Math.PI}
          maxDistance={14}
          enableDamping
          dampingFactor={0.12}
          rotateSpeed={0.82}
        />
      )}
      <AdaptiveQuality />
    </Canvas>
  );
}
