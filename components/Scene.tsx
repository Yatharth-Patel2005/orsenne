"use client";
import * as T from "three";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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
      const m = n.material as T.MeshStandardMaterial;
      shells.push(m);
      m.color.set(shades[design.color]);
      m.roughness = roughness[design.fabric];
      setGrain(n);
      m.map = null;
      finish(m, bump, design.fabric);
    });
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
    const studio = new RoomEnvironment(),
      gen = new T.PMREMGenerator(gl);
    const env = gen.fromScene(studio, 0.035);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.43;
    invalidate();
    gen.dispose();
    studio.dispose();
    return () => {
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
  useFrame((state, dt) => {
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
      shadows={!lite}
      dpr={[1, lite ? 1.2 : 1.8]}
      frameloop="demand"
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
        toneMapping: T.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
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
      <hemisphereLight intensity={0.65} groundColor="#777888" />
      <directionalLight
        color={mood.key}
        position={[-3, 5, 3]}
        intensity={2.65}
        castShadow={!lite}
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.013}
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
      <directionalLight position={[4, 1, 2]} intensity={0.64} />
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
