'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Group, Vector3, type Object3D } from 'three';

function RockModel({ url, reducedMotion, tumbleSpeed }: { url: string; reducedMotion: boolean; tumbleSpeed: number }) {
  const gltf = useGLTF(url, '/draco/');
  const group = useRef<Group>(null);
  const { scene, scale } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new Box3().setFromObject(clone as Object3D);
    const objectSize = box.getSize(new Vector3());
    const maxAxis = Math.max(objectSize.x, objectSize.y, objectSize.z) || 1;
    clone.position.sub(box.getCenter(new Vector3()).multiplyScalar(1 / maxAxis));
    return { scene: clone, scale: 1.15 / maxAxis };
  }, [gltf]);

  useFrame((_, delta) => {
    if (reducedMotion || !group.current) return;
    group.current.rotation.y += delta * tumbleSpeed;
    group.current.rotation.x += delta * tumbleSpeed * 0.35;
  });

  return (
    <group ref={group} scale={scale}>
      <primitive object={scene} />
    </group>
  );
}

export function MiniRock({
  url,
  reducedMotion = false,
  tumbleSpeed = 0.3,
}: {
  url: string;
  reducedMotion?: boolean;
  tumbleSpeed?: number;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={reducedMotion ? 'never' : 'always'}
      camera={{ position: [0, 0.4, 2.6], fov: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} color="#e2e8ff" />
      <directionalLight position={[-3, -2, -4]} intensity={0.7} color="#7c5cff" />
      <RockModel url={url} reducedMotion={reducedMotion} tumbleSpeed={tumbleSpeed} />
    </Canvas>
  );
}

useGLTF.preload('/models/meteor_detailed.glb', '/draco/');
useGLTF.preload('/models/rock_largeA.glb', '/draco/');
