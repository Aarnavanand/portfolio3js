'use client';

import { Component, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Group, Vector3, type Object3D } from 'three';
import { getChapterScrollSnapshot } from '@/lib/chapters';

export type SpacecraftSlot = {
  id: string;
  url: string;
  chapterIndex: number;
  position: [number, number, number];
  scale: number;
  rotationSpeed: number;
  driftAmount: number;
  driftSpeed: number;
};

export const SPACECRAFT_SLOTS: SpacecraftSlot[] = [
  {
    id: 'hero-satellite',
    url: '/models/satelliteDish_detailed.glb',
    chapterIndex: 0,
    position: [-4.6, 1.9, -14],
    scale: 0.85,
    rotationSpeed: 0.14,
    driftAmount: 1.6,
    driftSpeed: 0.05,
  },
  {
    id: 'about-orbiter',
    url: '/models/structure_detailed.glb',
    chapterIndex: 1,
    position: [2.6, -1.15, -3.2],
    scale: 0.24,
    rotationSpeed: 0.2,
    driftAmount: 0.18,
    driftSpeed: 0.4,
  },
  {
    id: 'projects-juno',
    url: '/models/craft_speederA.glb',
    chapterIndex: 3,
    position: [4.1, -8.0, -20.5],
    scale: 0.6,
    rotationSpeed: 0.1,
    driftAmount: 0.9,
    driftSpeed: 0.12,
  },
  {
    id: 'experience-iss',
    url: '/models/rover.glb',
    chapterIndex: 4,
    position: [3.3, -6.05, -4.6],
    scale: 0.16,
    rotationSpeed: 0.24,
    driftAmount: 0.14,
    driftSpeed: 0.5,
  },
  {
    id: 'contact-voyager',
    url: '/models/satelliteDish_detailed.glb',
    chapterIndex: 5,
    position: [-1.9, -7.5, -5.4],
    scale: 0.3,
    rotationSpeed: 0.08,
    driftAmount: 0.5,
    driftSpeed: 0.09,
  },
];

const MOBILE_EXCLUDED = new Set(['about-orbiter', 'projects-juno']);

function SpacecraftModel({ slot, reducedMotion }: { slot: SpacecraftSlot; reducedMotion: boolean }) {
  const gltf = useGLTF(slot.url, '/draco/');
  const root = useRef<Group>(null);
  const elapsed = useRef(0);

  const { scene, baseScale } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new Box3().setFromObject(clone as Object3D);
    const objectSize = box.getSize(new Vector3());
    const maxAxis = Math.max(objectSize.x, objectSize.y, objectSize.z) || 1;
    clone.position.sub(box.getCenter(new Vector3()));
    return { scene: clone, baseScale: slot.scale / maxAxis };
  }, [gltf, slot.scale]);

  useFrame((_, delta) => {
    const group = root.current;
    if (!group) return;
    const { chapterIndex } = getChapterScrollSnapshot();
    const near = Math.abs(chapterIndex - slot.chapterIndex) <= 1;
    if (group.visible !== near) group.visible = near;
    if (!near || reducedMotion) return;

    elapsed.current += delta;
    const drift = elapsed.current * slot.driftSpeed;
    group.position.set(
      slot.position[0] + Math.sin(drift) * slot.driftAmount,
      slot.position[1] + Math.cos(drift * 0.8) * slot.driftAmount * 0.35,
      slot.position[2],
    );
    group.rotation.y += delta * slot.rotationSpeed;
    group.rotation.z = Math.sin(drift * 0.6) * 0.08;
  });

  return (
    <group ref={root} position={slot.position} scale={baseScale}>
      <primitive object={scene} />
    </group>
  );
}

export class SpacecraftErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Spacecraft({ reducedMotion }: { reducedMotion: boolean }) {
  const slots = useMemo(SPACECRAFT_SLOTS, []);

  return (
    <>
      {slots.map((slot) => (
        <SpacecraftErrorBoundary key={slot.id} fallback={null}>
          <Suspense fallback={null}>
            <SpacecraftModel slot={slot} reducedMotion={reducedMotion} />
          </Suspense>
        </SpacecraftErrorBoundary>
      ))}
    </>
  );
}

useGLTF.preload('/models/satelliteDish_detailed.glb', '/draco/');
useGLTF.preload('/models/structure_detailed.glb', '/draco/');
useGLTF.preload('/models/craft_speederA.glb', '/draco/');
useGLTF.preload('/models/rover.glb', '/draco/');

