"use client";

import { useRef } from "react";
import { Canvas } from "@react-three/fiber";
import {
  CameraControls,
  ContactShadows,
  Environment,
  Lightformer,
} from "@react-three/drei";
import { CapModel } from "./cap3d/cap-model";

type View = { label: string; pos: [number, number, number]; target: [number, number, number] };

const VIEWS: View[] = [
  { label: "Frontal", pos: [0, 0.35, 3.6], target: [0, 0.18, 0] },
  { label: "Trasera", pos: [0, 0.4, -3.6], target: [0, 0.18, 0] },
  { label: "Izquierda", pos: [-3.6, 0.4, 0], target: [0, 0.18, 0] },
  { label: "Derecha", pos: [3.6, 0.4, 0], target: [0, 0.18, 0] },
  { label: "Superior", pos: [0, 3.8, 0.01], target: [0, 0, 0] },
  { label: "Inferior", pos: [0, -3.8, 0.01], target: [0, 0, 0] },
  { label: "Restablecer", pos: [2.2, 1.2, 3.4], target: [0, 0.15, 0] },
];

export default function Cap3D() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controls = useRef<any>(null);

  const goTo = (view: View) => {
    controls.current?.setLookAt(
      ...view.pos,
      ...view.target,
      true,
    );
  };

  const zoom = (amount: number) => {
    controls.current?.dolly(amount, true);
  };

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ position: [2.2, 1.2, 3.4], fov: 42 }}
        dpr={[1, 1.5]}
        style={{ touchAction: "none" }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        {/* Studio lighting */}
        <ambientLight intensity={0.35} />
        <directionalLight position={[6, 9, 5]} intensity={1.3} color="#ffffff" />
        <directionalLight position={[-6, 4, -4]} intensity={0.7} color="#ffe9c4" />
        <spotLight
          position={[0, 7, 4]}
          angle={0.35}
          penumbra={1}
          intensity={1.1}
          color="#fff4d6"
        />
        <spotLight
          position={[0, 4, -6]}
          angle={0.6}
          penumbra={1}
          intensity={0.5}
          color="#ffffff"
        />

        {/* Procedural environment for metallic reflections */}
        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={2}
            position={[0, 5, -9]}
            scale={[10, 10, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1}
            position={[-5, 1, -1]}
            rotation-y={Math.PI / 2}
            scale={[20, 0.6, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1}
            position={[5, 1, -1]}
            rotation-y={-Math.PI / 2}
            scale={[20, 0.6, 1]}
          />
        </Environment>

        <CapModel />

        <ContactShadows
          position={[0, -1.1, 0]}
          opacity={0.5}
          scale={8}
          blur={2.6}
          far={2.4}
          color="#000000"
        />

        <CameraControls
          ref={controls}
          makeDefault
          minDistance={3.2}
          maxDistance={8}
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
          dollySpeed={0.4}
          truckSpeed={0}
        />
      </Canvas>

      {/* Preset view buttons */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-wrap justify-center gap-1.5">
        {VIEWS.map((view) => (
          <button
            key={view.label}
            type="button"
            onClick={() => goTo(view)}
            className="pointer-events-auto rounded-full border border-goldline bg-black/60 px-3 py-1 text-[10px] uppercase tracking-[0.12em] text-gold-soft backdrop-blur-sm transition-colors hover:border-gold hover:text-gold-light"
          >
            {view.label}
          </button>
        ))}
      </div>

      {/* Zoom controls */}
      <div className="pointer-events-none absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2">
        <button
          type="button"
          aria-label="Acercar gorra"
          title="Acercar"
          onClick={() => zoom(0.35)}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-goldline bg-black/70 text-xl text-gold-soft backdrop-blur-sm transition-colors hover:border-gold hover:text-gold-light"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Alejar gorra"
          title="Alejar"
          onClick={() => zoom(-0.35)}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-goldline bg-black/70 text-xl text-gold-soft backdrop-blur-sm transition-colors hover:border-gold hover:text-gold-light"
        >
          −
        </button>
      </div>
    </div>
  );
}
