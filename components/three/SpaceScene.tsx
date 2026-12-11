'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import { MathUtils, type Group, type InstancedMesh, type Mesh, type PerspectiveCamera } from 'three';
import * as THREE from 'three';
import type { BloomEffect, ChromaticAberrationEffect } from 'postprocessing';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { introMotion } from '@/components/intro/introMotion';
import { Spacecraft } from '@/components/three/Spacecraft';
import {
  chapterScrollState,
  chapterToTimelineProgress,
  chapters,
  getChapterScrollSnapshot,
  subscribeToChapterScroll,
} from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

const power3InOut = gsap.parseEase('power3.inOut');
const power3Out = gsap.parseEase('power3.out');
const heroChapterIndex = chapters.findIndex(({ id }) => id === 'hero');
if (heroChapterIndex < 0) throw new Error('The hero chapter is missing from the chapter registry.');

const SUN_DIRECTION = new THREE.Vector3(5, 7, 9).normalize();

const CAMERA_STOPS = [
  { position: new THREE.Vector3(0, 0, 10), target: new THREE.Vector3(0, 0, 0) },
  { position: new THREE.Vector3(-0.35, -1.45, 11.2), target: new THREE.Vector3(0, -1.45, 0) },
  { position: new THREE.Vector3(-0.9, -2.9, 10.7), target: new THREE.Vector3(0, -2.9, 0) },
  { position: new THREE.Vector3(0.7, -4.35, 10.2), target: new THREE.Vector3(0, -4.35, 0) },
  { position: new THREE.Vector3(-0.65, -5.8, 10.8), target: new THREE.Vector3(0, -5.8, 0) },
  { position: new THREE.Vector3(0, -7.35, 8.8), target: new THREE.Vector3(0, -7.35, 0) },
];

function useSceneProgress() {
  const progress = useRef(0);
  const heroEndProgress = useRef(chapterToTimelineProgress(heroChapterIndex, 1));

  useEffect(() => {
    const masterTimeline = gsap.timeline({ paused: true });
    masterTimeline.to(progress, { current: 1, duration: 1, ease: 'none' });

    let progressTween: gsap.core.Tween | null = null;
    const syncProgress = () => {
      const { chapterIndex, chapterProgress } = getChapterScrollSnapshot();
      progressTween?.kill();
      progressTween = gsap.to(masterTimeline, {
        progress: chapterToTimelineProgress(chapterIndex, chapterProgress),
        duration: 0.6,
        ease: 'power3.out',
        overwrite: true,
      });
    };
    const unsubscribe = subscribeToChapterScroll(syncProgress);
    syncProgress();

    return () => {
      unsubscribe();
      progressTween?.kill();
      masterTimeline.kill();
    };
  }, []);

  return { progress, heroEndProgress };
}

function CameraPath({
  progress,
  heroEndProgress,
  reducedMotion,
}: {
  progress: MutableRefObject<number>;
  heroEndProgress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const { size } = useThree();
  const isMobile = size.width < 700;
  const cameraPosition = useMemo(() => new THREE.Vector3(), []);
  const cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const lookAtTarget = useMemo(() => new THREE.Vector3(), []);
  const orbitCenter = useMemo(() => new THREE.Vector3(), []);
  const orbitOffset = useMemo(() => new THREE.Vector3(), []);
  const orbitPosition = useMemo(() => new THREE.Vector3(), []);
  const orbitTarget = useMemo(() => new THREE.Vector3(), []);
  const orbitStartOffset = useMemo(() => new THREE.Vector3(), []);
  const orbitOffsetCaptured = useRef(false);
  const skillsCameraOffset = useRef(0);
  const contactCameraApproach = useRef(0);
  const moonPosition = useMemo(
    () => new THREE.Vector3(isMobile ? 1.7 : 4.2, -2.35, -3.4),
    [isMobile],
  );
  const contactCameraPosition = useMemo(
    () => new THREE.Vector3(isMobile ? 0.4 : 1.4, -7.1, isMobile ? 2.2 : 0.5),
    [isMobile],
  );
  const contactCameraTarget = useMemo(
    () => new THREE.Vector3(isMobile ? 1.1 : 1.6, -7.2, -3.4),
    [isMobile],
  );

  useFrame((_, delta) => {
    if (reducedMotion) return;

    const scaled = progress.current * (CAMERA_STOPS.length - 1);
    const index = Math.min(Math.floor(scaled), CAMERA_STOPS.length - 2);
    const rawProgress = scaled - index;
    const easedProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
    cameraPosition.lerpVectors(CAMERA_STOPS[index].position, CAMERA_STOPS[index + 1].position, easedProgress);
    cameraTarget.lerpVectors(CAMERA_STOPS[index].target, CAMERA_STOPS[index + 1].target, easedProgress);

    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const pullback = Math.min(power3InOut(heroTransition * 2), power3InOut((1 - heroTransition) * 2));
    cameraPosition.z += pullback * 2.2;
    const skillsProgress = chapterScrollState.skills.active && !reducedMotion
      ? MathUtils.clamp((chapterScrollState.skills.progress - 0.66) / 0.34, 0, 1) * 0.9
      : 0;
    skillsCameraOffset.current = MathUtils.damp(skillsCameraOffset.current, skillsProgress, 1.8, delta);
    cameraPosition.z -= skillsCameraOffset.current;

    if (chapterScrollState.about.active) {
      const aboutProgress = MathUtils.clamp(chapterScrollState.about.progress, 0, 1);
      if (!orbitOffsetCaptured.current) {
        orbitStartOffset.copy(cameraPosition).sub(moonPosition);
        orbitOffsetCaptured.current = true;
      }
      const orbitProgress = power3InOut(aboutProgress);
      const orbitAngle = orbitProgress * (isMobile ? Math.PI / 3 : (Math.PI * 2) / 3);
      const cosine = Math.cos(orbitAngle);
      const sine = Math.sin(orbitAngle);
      orbitOffset.set(
        orbitStartOffset.x * cosine + orbitStartOffset.z * sine,
        orbitStartOffset.y,
        -orbitStartOffset.x * sine + orbitStartOffset.z * cosine,
      );
      orbitCenter.copy(moonPosition);
      orbitPosition.copy(orbitCenter).add(orbitOffset);
      const orbitStrength = 1 - power3InOut(MathUtils.clamp((aboutProgress - 0.9) / 0.1, 0, 1));
      cameraPosition.lerp(orbitPosition, orbitStrength);
      orbitTarget.copy(cameraTarget).lerp(orbitCenter, orbitProgress);
      cameraTarget.lerp(orbitTarget, orbitStrength);
    } else {
      orbitOffsetCaptured.current = false;
    }

    const contactProgress = power3InOut(MathUtils.clamp(chapterScrollState.contact.progress, 0, 1));
    contactCameraApproach.current = MathUtils.damp(contactCameraApproach.current, contactProgress, 2.4, delta);
    if (contactCameraApproach.current > 0) {
      cameraPosition.lerp(contactCameraPosition, contactCameraApproach.current);
      cameraTarget.lerp(contactCameraTarget, contactCameraApproach.current);
    }

    const damping = 1 - Math.exp(-delta * 3.2);
    camera.position.lerp(cameraPosition, damping);
    lookAtTarget.lerp(cameraTarget, damping);
    camera.lookAt(lookAtTarget);
  });

  return null;
}

type StarLayerDef = {
  count: number;
  xSpread: number;
  ySpread: number;
  zRange: [number, number];
  pointSize: number;
};

function buildStarLayerGeometry({ count, xSpread, ySpread, zRange, pointSize }: StarLayerDef) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const cool = new THREE.Color('#cfe0ff');
  const warm = new THREE.Color('#ffd9a8');
  const tint = new THREE.Color();

  for (let index = 0; index < count; index += 1) {
    const random = (seed: number) => {
      const value = Math.sin((index + 1) * 127.1 + seed * 311.7) * 43758.5453;
      return value - Math.floor(value);
    };
    positions[index * 3] = (random(1) - 0.5) * 2 * xSpread;
    positions[index * 3 + 1] = (random(2) - 0.5) * 2 * ySpread;
    positions[index * 3 + 2] = zRange[0] + random(3) * (zRange[1] - zRange[0]);
    sizes[index] = pointSize * (0.6 + random(4) * 0.8);
    phases[index] = random(5) * Math.PI * 2;
    tint.copy(cool).lerp(warm, Math.pow(random(6), 1.6));
    colors[index * 3] = tint.r;
    colors[index * 3 + 1] = tint.g;
    colors[index * 3 + 2] = tint.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const starVertexShader = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vPhase;
  void main() {
    vColor = aColor;
    vPhase = aPhase;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (110.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starFragmentShader = `
  uniform float uTime;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vPhase;
  void main() {
    float distance = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.06, distance);
    float twinkle = 1.0 - uTwinkle * (0.38 * (0.5 + 0.5 * sin(uTime * (0.5 + fract(vPhase) * 1.4) + vPhase * 43.0)));
    gl_FragColor = vec4(vColor, alpha * twinkle);
  }
`;

function StarField({
  isMobile,
  reducedMotion,
  pointer,
  velocityStretch,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  pointer: MutableRefObject<THREE.Vector2>;
  velocityStretch: MutableRefObject<number>;
}) {
  const group = useRef<Group>(null);
  const pointerShift = useRef(new THREE.Vector2());
  const layers = useMemo<StarLayerDef[]>(() => [
    { count: isMobile ? 420 : 1300, xSpread: 48, ySpread: 30, zRange: [-72, -40], pointSize: 1.5 },
    { count: isMobile ? 240 : 640, xSpread: 26, ySpread: 17, zRange: [-36, -16], pointSize: 1.2 },
    { count: isMobile ? 80 : 240, xSpread: 13, ySpread: 9, zRange: [-14, -6], pointSize: 0.9 },
  ], [isMobile]);
  const geometries = useMemo(() => layers.map(buildStarLayerGeometry), [layers]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uTwinkle: { value: reducedMotion ? 0 : 1 },
    uPixelRatio: { value: 1 },
  }), [reducedMotion]);
  const { gl, size } = useThree();

  useEffect(() => {
    uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 1.5);
  }, [gl, size, uniforms]);

  useEffect(() => () => {
    geometries.forEach((geometry) => geometry.dispose());
  }, [geometries]);

  useFrame((_, delta) => {
    uniforms.uTime.value += delta;
    if (!group.current) return;
    group.current.scale.z = 1 + velocityStretch.current;
    if (reducedMotion) return;
    const targetX = pointer.current.x * 0.06;
    const targetY = -pointer.current.y * 0.045;
    pointerShift.current.x = MathUtils.damp(pointerShift.current.x, targetX, 2.2, delta);
    pointerShift.current.y = MathUtils.damp(pointerShift.current.y, targetY, 2.2, delta);
    group.current.position.x = pointerShift.current.x;
    group.current.position.y = pointerShift.current.y;
  });

  return (
    <group ref={group}>
      {geometries.map((geometry, index) => (
        <points key={index} geometry={geometry} frustumCulled={false}>
          <shaderMaterial
            vertexShader={starVertexShader}
            fragmentShader={starFragmentShader}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      ))}
    </group>
  );
}

function MilkyWay({ reducedMotion }: { reducedMotion: boolean }) {
  const texture = useLoader(THREE.TextureLoader, '/textures/2k_stars_milky_way.jpg');
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
  }, [texture]);

  return (
    <mesh rotation={[0.35, 2.1, 0.15]}>
      <sphereGeometry args={[88, 32, 24]} />
      <meshBasicMaterial
        map={texture}
        side={THREE.BackSide}
        transparent
        opacity={reducedMotion ? 0.1 : 0.13}
        depthWrite={false}
      />
    </mesh>
  );
}

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDirection)), 0.0), 2.6);
    gl_FragColor = vec4(uColor, rim * uOpacity);
  }
`;

const earthSurfaceVertexShader = `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const earthSurfaceFragmentShader = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform vec3 uSunDirection;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
    vec3 normal = normalize(vWorldNormal);
    float lambert = dot(normal, uSunDirection);
    float dayAmount = smoothstep(-0.14, 0.28, lambert);
    vec3 day = texture2D(uDayMap, vUv).rgb * (0.06 + 0.94 * max(lambert, 0.0));
    vec3 night = texture2D(uNightMap, vUv).rgb;
    vec3 color = day + night * vec3(1.25, 1.0, 0.72) * (1.0 - dayAmount) * 1.5;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function useSphereTexture(url: string, srgb = true) {
  const texture = useLoader(THREE.TextureLoader, url);
  useEffect(() => {
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 8;
  }, [texture, srgb]);
  return texture;
}

function Moon({ reducedMotion }: { reducedMotion: boolean }) {
  const moon = useRef<Group>(null);
  const { size } = useThree();
  const isMobile = size.width < 700;
  const colorMap = useSphereTexture('/textures/lroc_color_2k.webp');
  const bumpMap = useSphereTexture('/textures/ldem_3_8bit.webp', false);

  useFrame((_, delta) => {
    if (moon.current && !reducedMotion) moon.current.rotation.y += delta * 0.03;
  });

  return (
    <group position={[isMobile ? 1.7 : 4.2, -2.35, -3.4]}>
      <group ref={moon}>
        <mesh>
          <sphereGeometry args={[1.15, 64, 48]} />
          <meshStandardMaterial
            map={colorMap}
            bumpMap={bumpMap}
            bumpScale={0.045}
            color="#cfcfd8"
            roughness={0.97}
            metalness={0}
          />
        </mesh>
      </group>
    </group>
  );
}

function Earth({ reducedMotion }: { reducedMotion: boolean }) {
  const planet = useRef<Mesh>(null);
  const cloudLayer = useRef<Mesh>(null);
  const { size } = useThree();
  const isMobile = size.width < 700;
  const dayMap = useSphereTexture('/textures/2k_earth_daymap.webp');
  const nightMap = useSphereTexture('/textures/2k_earth_nightmap.png');
  const cloudMap = useSphereTexture('/textures/2k_earth_clouds.webp', false);
  const surfaceUniforms = useMemo(() => ({
    uDayMap: { value: dayMap },
    uNightMap: { value: nightMap },
    uSunDirection: { value: SUN_DIRECTION },
  }), [dayMap, nightMap]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (planet.current) planet.current.rotation.y += delta * 0.02;
    if (cloudLayer.current) cloudLayer.current.rotation.y += delta * 0.032;
  });

  return (
    <group position={[isMobile ? 1.5 : 4.5, -6.55, -5.2]}>
      <mesh ref={planet}>
        <sphereGeometry args={[0.85, 64, 48]} />
        <shaderMaterial
          vertexShader={earthSurfaceVertexShader}
          fragmentShader={earthSurfaceFragmentShader}
          uniforms={surfaceUniforms}
        />
      </mesh>
      <mesh ref={cloudLayer} scale={1.012} rotation={[0.02, 0.06, 0]}>
        <sphereGeometry args={[0.85, 48, 32]} />
        <meshBasicMaterial color="#f0f4ff" alphaMap={cloudMap} transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <mesh scale={1.06}>
        <sphereGeometry args={[0.85, 48, 32]} />
        <shaderMaterial
          vertexShader={atmosphereVertexShader}
          fragmentShader={atmosphereFragmentShader}
          uniforms={{ uColor: { value: new THREE.Color('#7dd3fc') }, uOpacity: { value: 0.85 } }}
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

const ringVertexShader = `
  varying vec3 vLocalPosition;
  varying vec3 vWorldNormal;
  void main() {
    vLocalPosition = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFragmentShader = `
  uniform vec3 uColor;
  uniform float uInner;
  uniform float uOuter;
  uniform float uOpacity;
  uniform vec3 uSunDirection;
  varying vec3 vLocalPosition;
  varying vec3 vWorldNormal;
  void main() {
    float t = (length(vLocalPosition.xy) - uInner) / (uOuter - uInner);
    float edge = smoothstep(0.0, 0.24, t) * (1.0 - smoothstep(0.76, 1.0, t));
    float lambert = 0.4 + 0.6 * abs(dot(normalize(vWorldNormal), normalize(uSunDirection)));
    gl_FragColor = vec4(uColor * lambert, edge * uOpacity);
  }
`;

function JupiterRing({ size }: { size: number }) {
  const inner = size * 1.7;
  const outer = size * 2.2;
  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color('#8d7f70') },
    uInner: { value: inner },
    uOuter: { value: outer },
    uOpacity: { value: 0.25 },
    uSunDirection: { value: SUN_DIRECTION },
  }), [inner, outer]);

  return (
    <mesh rotation={[-Math.PI / 2 + THREE.MathUtils.degToRad(3), 0, THREE.MathUtils.degToRad(2)]}>
      <ringGeometry args={[inner, outer, 128]} />
      <shaderMaterial
        vertexShader={ringVertexShader}
        fragmentShader={ringFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Jupiter({ reducedMotion }: { reducedMotion: boolean }) {
  const planet = useRef<Mesh>(null);
  const colorMap = useSphereTexture('/textures/2k_jupiter.webp');

  useFrame((_, delta) => {
    if (planet.current && !reducedMotion) planet.current.rotation.y += delta * 0.045;
  });

  return (
    <group position={[5.6, -8.65, -22]}>
      <mesh ref={planet}>
        <sphereGeometry args={[1.2, 56, 40]} />
        <meshStandardMaterial map={colorMap} roughness={0.85} metalness={0} />
      </mesh>
      <JupiterRing size={1.2} />
    </group>
  );
}

function Mars({ reducedMotion }: { reducedMotion: boolean }) {
  const planet = useRef<Mesh>(null);
  const colorMap = useSphereTexture('/textures/2k_mars.jpg');

  useFrame((_, delta) => {
    if (planet.current && !reducedMotion) planet.current.rotation.y += delta * 0.028;
  });

  return (
    <group position={[-7.4, -6.2, -24]}>
      <mesh ref={planet}>
        <sphereGeometry args={[0.62, 48, 32]} />
        <meshStandardMaterial map={colorMap} bumpMap={colorMap} bumpScale={0.02} roughness={0.92} metalness={0} />
      </mesh>
    </group>
  );
}

function makeRockGeometry(seed: number) {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const positions = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    const noise =
      Math.sin(vertex.x * 3.1 + seed) * Math.cos(vertex.y * 2.7 + seed * 1.3) * Math.sin(vertex.z * 3.7 + seed * 0.7);
    vertex.multiplyScalar(1 + noise * 0.24);
    positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const ASTEROID_VARIANTS = [
  { seed: 4.2, tint: '#8a7f72', share: 0.5 },
  { seed: 9.7, tint: '#6f675e', share: 0.3 },
  { seed: 15.3, tint: '#9c8f7d', share: 0.2 },
];

function AsteroidField({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<Group>(null);
  const meshes = useRef<Array<InstancedMesh | null>>([]);
  const { size } = useThree();
  const isMobile = size.width < 700;
  const total = isMobile ? 20 : 64;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geometries = useMemo(() => ASTEROID_VARIANTS.map(({ seed }) => makeRockGeometry(seed)), []);

  const perVariant = useMemo(() => {
    const counts: number[] = [];
    let assigned = 0;
    ASTEROID_VARIANTS.forEach(({ share }, index) => {
      const count = index === ASTEROID_VARIANTS.length - 1
        ? total - assigned
        : Math.round(total * share);
      counts.push(count);
      assigned += count;
    });
    return counts;
  }, [total]);

  const instances = useMemo(() => {
    const items: Array<{
      variant: number;
      index: number;
      position: [number, number, number];
      axis: THREE.Vector3;
      speed: number;
      scale: number;
      phase: number;
    }> = [];
    let variantIndex = 0;
    let variantCount = 0;
    for (let index = 0; index < total; index += 1) {
      while (variantCount >= perVariant[variantIndex]) {
        variantIndex += 1;
        variantCount = 0;
      }
      const random = (seed: number) => {
        const value = Math.sin((index + 1) * 91.7 + seed * 173.3) * 26541.31;
        return value - Math.floor(value);
      };
      items.push({
        variant: variantIndex,
        index: variantCount,
        position: [
          (random(1) - 0.5) * 11,
          -3.1 + (random(2) - 0.5) * 2.6,
          -7.5 + random(3) * 5.5,
        ],
        axis: new THREE.Vector3(random(4) - 0.5, random(5) - 0.5, random(6) - 0.5).normalize(),
        speed: 0.12 + random(7) * 0.3,
        scale: 0.05 + random(8) * 0.14,
        phase: random(9) * Math.PI * 2,
      });
      variantCount += 1;
    }
    return items;
  }, [perVariant, total]);

  useEffect(() => {
    meshes.current.forEach((mesh, variant) => {
      if (!mesh) return;
      mesh.count = perVariant[variant];
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    });
  }, [perVariant]);

  useEffect(() => () => {
    geometries.forEach((geometry) => geometry.dispose());
  }, [geometries]);

  useFrame((state) => {
    const group = root.current;
    if (!group) return;
    const active = chapterScrollState.skills.active;
    group.visible = active;
    if (!active) return;

    const progress = MathUtils.clamp(chapterScrollState.skills.progress, 0, 1);
    const fadeIn = MathUtils.clamp((progress - 0.3) / 0.2, 0, 1);
    const fadeOut = 1 - MathUtils.clamp((progress - 0.82) / 0.16, 0, 1);
    const opacity = fadeIn * fadeOut;

    meshes.current.forEach((mesh) => {
      if (mesh) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.opacity = opacity;
        mesh.visible = opacity > 0.01;
      }
    });
    if (opacity <= 0.01) return;

    const time = state.clock.elapsedTime;
    instances.forEach(({ variant, index, position, axis, speed, scale, phase }) => {
      const mesh = meshes.current[variant];
      if (!mesh) return;
      const drift = reducedMotion ? 0 : Math.sin(time * 0.16 + phase) * 0.35;
      dummy.position.set(position[0] + drift, position[1] + Math.sin(time * 0.11 + phase) * 0.12, position[2]);
      if (!reducedMotion) {
        dummy.quaternion.setFromAxisAngle(axis, time * speed + phase);
      } else {
        dummy.quaternion.identity();
      }
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    meshes.current.forEach((mesh) => {
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group ref={root} visible={false}>
      {ASTEROID_VARIANTS.map(({ tint }, variant) => (
        <instancedMesh
          key={variant}
          ref={(mesh) => { meshes.current[variant] = mesh; }}
          args={[geometries[variant], undefined, perVariant[variant]]}
          frustumCulled={false}
        >
          <meshStandardMaterial color={tint} roughness={0.96} metalness={0.02} flatShading transparent opacity={0} />
        </instancedMesh>
      ))}
    </group>
  );
}

const CONSTELLATION_POSITIONS: [number, number, number][] = [
  [-1.95, 1.3, 0.25],
  [-0.3, 2.4, 0.1],
  [1.35, 1.5, 0.35],
];

function ConstellationStar({
  index,
  visibility,
  pulse,
}: {
  index: number;
  visibility: Float32Array;
  pulse: Float32Array;
}) {
  const root = useRef<Group>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const visible = visibility[index];
    const flare = pulse[index];
    root.current?.scale.setScalar(0.18 + visible * 0.82 + flare * 0.45);
    if (core.current) core.current.opacity = visible;
    if (glow.current) glow.current.opacity = visible * 0.24 + flare * 0.45;
  });

  return (
    <group ref={root} position={CONSTELLATION_POSITIONS[index]}>
      <mesh>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshBasicMaterial ref={core} color="#ffffff" transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.17, 12, 12]} />
        <meshBasicMaterial
          ref={glow}
          color="#7c5cff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function AboutConstellation({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const visibility = useMemo(() => new Float32Array(CONSTELLATION_POSITIONS.length), []);
  const pulse = useMemo(() => new Float32Array(CONSTELLATION_POSITIONS.length), []);
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      CONSTELLATION_POSITIONS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    const material = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    return new THREE.Line(geometry, material);
  }, []);

  useEffect(() => () => {
    line.geometry.dispose();
    line.material.dispose();
  }, [line]);

  useFrame(() => {
    const aboutProgress = MathUtils.clamp(chapterScrollState.about.progress, 0, 1);
    const inAbout = chapterScrollState.about.active;
    const skillsProgress = MathUtils.clamp(chapterScrollState.skills.progress, 0, 1);
    const inSkills = chapterScrollState.skills.active;
    const skillsVisibility = inSkills
      ? 1 - power3InOut(MathUtils.clamp(skillsProgress / 0.33, 0, 1))
      : 0;

    for (let index = 0; index < visibility.length; index += 1) {
      const beatProgress = aboutProgress * visibility.length - index;
      const aboutVisibility = inAbout
        ? power3InOut(MathUtils.clamp(beatProgress / 0.22, 0, 1))
        : 0;
      visibility[index] = Math.max(aboutVisibility, skillsVisibility);
      pulse[index] = !reducedMotion && inAbout && beatProgress >= 0
        ? 1 - power3InOut(MathUtils.clamp(beatProgress / 0.46, 0, 1))
        : 0;
    }
    line.material.opacity = Math.min(visibility[0], visibility[1], visibility[2]) * 0.7;
  });

  return (
    <group position={[isMobile ? 1.7 : 4.2, -2.35, -3.4]}>
      <primitive object={line} />
      {CONSTELLATION_POSITIONS.map((_, index) => (
        <ConstellationStar
          key={index}
          index={index}
          visibility={visibility}
          pulse={pulse}
        />
      ))}
    </group>
  );
}

const SKILL_DUST_CENTERS: [number, number, number][] = [
  [-2.2, 1.15, 0],
  [2.05, 1.35, -0.2],
  [2.25, -1.15, 0.15],
  [-2.05, -1.3, -0.15],
];
const SKILL_DUST_COLORS = ['#67e8f9', '#a78bfa', '#38bdf8', '#c4b5fd'];

function SkillsGalaxyDust({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const { size } = useThree();
  const count = size.width < 700 ? 88 : 176;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const dust = useMemo(() => Array.from({ length: count }, (_, index) => {
    const arm = index % SKILL_DUST_CENTERS.length;
    const armIndex = Math.floor(index / SKILL_DUST_CENTERS.length);
    const armCount = Math.ceil(count / SKILL_DUST_CENTERS.length);
    const progress = armIndex / armCount;
    const radius = 0.12 + Math.sqrt(progress) * 0.88;
    const angle = progress * Math.PI * 4 + arm * (Math.PI / 2);
    const center = SKILL_DUST_CENTERS[arm];
    return {
      position: [
        center[0] + Math.cos(angle) * radius,
        center[1] + Math.sin(angle) * radius * 0.6,
        center[2] - ((index * 29) % 100) / 100 * 1.2,
      ] as [number, number, number],
      scale: 0.14 + ((index * 17) % 10) / 10 * 0.44,
      color: SKILL_DUST_COLORS[arm],
    };
  }), [count]);

  useEffect(() => {
    if (!mesh.current) return;
    dust.forEach(({ position, scale, color }, index) => {
      dummy.position.set(...position);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
      mesh.current?.setColorAt(index, tint.set(color));
    });
    mesh.current.count = dust.length;
    mesh.current.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [dust, dummy, tint]);

  useFrame((_, delta) => {
    if (!root.current || !mesh.current || !material.current) return;
    const active = chapterScrollState.skills.active;
    root.current.visible = active;
    if (!active) return;

    const progress = MathUtils.clamp(chapterScrollState.skills.progress, 0, 1);
    if (!reducedMotion) {
      root.current.rotation.z += delta * 0.012;
      root.current.rotation.y += delta * 0.005;
    }
    material.current.opacity = reducedMotion ? 0.14 : 0.055 + MathUtils.clamp(progress / 0.33, 0, 1) * 0.09;
  });

  return (
    <group ref={root} position={[0, -3.15, -3.8]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.08, 5, 4]} />
        <meshBasicMaterial
          ref={material}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}

function ProceduralAstronaut({
  pointer,
  progress,
  reducedMotion,
}: {
  pointer: MutableRefObject<THREE.Vector2>;
  progress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const root = useRef<Group>(null);
  const visor = useRef<Mesh>(null);
  const isMobile = useThree((state) => state.size.width < 700);

  useFrame((state) => {
    if (!root.current || reducedMotion) return;
    root.current.position.set(
      (state.size.width < 700 ? 1.2 : 2.8) + pointer.current.x * 0.08,
      -0.55 - progress.current * 7.5 + Math.sin(state.clock.elapsedTime * 0.55) * 0.12,
      0,
    );
    root.current.rotation.y = MathUtils.lerp(root.current.rotation.y, pointer.current.x * 0.16 + progress.current * 0.8, 0.025);
    root.current.rotation.x = MathUtils.lerp(root.current.rotation.x, pointer.current.y * 0.1, 0.025);
  });

  return (
    <group ref={root} position={[isMobile ? 1.2 : 2.8, 0.2, 0]}>
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.42, 14, 12]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.62, 0.32]} scale={[0.3, 0.23, 0.12]} ref={visor}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshPhysicalMaterial color="#192b4a" metalness={0.8} roughness={0.2} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <capsuleGeometry args={[0.3, 0.72, 4, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.1, -0.34]}>
        <boxGeometry args={[0.35, 0.46, 0.2]} />
        <meshStandardMaterial color="#7c5cff" roughness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.38, -0.08, 0]}>
          <mesh rotation={[0, 0, side * -0.18]}>
            <capsuleGeometry args={[0.1, 0.5, 3, 6]} />
            <meshStandardMaterial color="#dce8f4" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.61, 0]}>
            <capsuleGeometry args={[0.12, 0.42, 3, 6]} />
            <meshStandardMaterial color="#cad4e1" roughness={0.6} />
          </mesh>
        </group>
      ))}
      <pointLight color="#38bdf8" intensity={2} distance={3} position={[0.8, 0.6, 1]} />
    </group>
  );
}

function Astronaut({
  pointer,
  progress,
  heroEndProgress,
  reducedMotion,
}: {
  pointer: MutableRefObject<THREE.Vector2>;
  progress: MutableRefObject<number>;
  heroEndProgress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const root = useRef<Group>(null);
  const astronautBody = useRef<Group>(null);
  const orientation = useRef(new THREE.Vector2());
  const hasOrientation = useRef(false);
  const contactEntry = useRef(0);
  const gltf = useGLTF('/models/astronaut-quaternius.glb', '/draco/');
  const { actions } = useAnimations(gltf.animations, astronautBody);
  const isMobile = useThree((state) => state.size.width < 700);

  useEffect(() => {
    if (!isMobile || reducedMotion) return;
    const onDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      orientation.current.set(
        MathUtils.clamp(event.gamma / 45, -1, 1),
        MathUtils.clamp(event.beta / 45, -1, 1),
      );
      hasOrientation.current = true;
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return () => window.removeEventListener('deviceorientation', onDeviceOrientation);
  }, [isMobile, reducedMotion]);

  useFrame((state, delta) => {
    if (!root.current || reducedMotion) return;
    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const contactActive = chapterScrollState.contact.active;
    const contactProgress = MathUtils.clamp(chapterScrollState.contact.progress, 0, 1);
    const contactArrival = contactActive ? power3Out(MathUtils.clamp((contactProgress - 0.25) / 0.35, 0, 1)) : 0;
    contactEntry.current = MathUtils.damp(contactEntry.current, contactActive ? 1 - contactArrival : 0, 3.2, delta);
    if (contactActive && contactArrival >= 1 && !chapterScrollState.contact.waved) {
      const waveAction = actions['CharacterArmature|Wave'];
      if (waveAction) {
        waveAction.reset();
        waveAction.setLoop(THREE.LoopOnce, 1);
        waveAction.fadeIn(0.2).play();
        chapterScrollState.contact.waved = true;
      }
    }
    const contactReturn = contactArrival;
    const rotationLimit = 12 * Math.PI / 180;
    const mobileSway = Math.sin(state.clock.elapsedTime * 0.32) * 0.035;
    const targetYaw = isMobile
      ? (hasOrientation.current ? orientation.current.x * rotationLimit : mobileSway)
      : pointer.current.x * rotationLimit;
    const targetPitch = isMobile
      ? (hasOrientation.current ? orientation.current.y * rotationLimit : Math.sin(state.clock.elapsedTime * 0.24) * 0.025)
      : -pointer.current.y * rotationLimit;

    const entry = contactEntry.current;
    root.current.position.set(
      (isMobile ? 1.2 : 2.8) + (isMobile ? 0 : pointer.current.x * 0.08) + heroTransition * 1.35 + entry * (isMobile ? 1.8 : 2.6) - contactReturn * (isMobile ? 0.35 : 0.65),
      0.2 - progress.current * 7.5 + Math.sin(state.clock.elapsedTime * 0.55) * 0.12 + heroTransition * 2.3 + entry * (isMobile ? 1.6 : 2.2) - contactReturn * (isMobile ? 1.2 : 1.6),
      -heroTransition * 2.2 - entry * 1.2 + contactReturn * 0.6,
    );
    root.current.scale.setScalar(1 - heroTransition * 0.24);
    root.current.rotation.y = MathUtils.lerp(root.current.rotation.y, MathUtils.clamp(targetYaw, -rotationLimit, rotationLimit), 0.025);
    root.current.rotation.x = MathUtils.lerp(root.current.rotation.x, MathUtils.clamp(targetPitch, -rotationLimit, rotationLimit), 0.025);
    if (astronautBody.current) {
      astronautBody.current.rotation.y = MathUtils.lerp(
        astronautBody.current.rotation.y,
        heroTransition * 0.55,
        0.025,
      );
    }
  });

  return (
    <group ref={root} position={[isMobile ? 1.2 : 2.8, -0.55, 0]}>
      <group ref={astronautBody} position={[0, -0.93, 0]} scale={0.78}>
        <primitive object={gltf.scene} />
      </group>
      <mesh position={[0.89, 0.55, 0.18]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color="#75d9ff" />
      </mesh>
      <pointLight color="#7c5cff" intensity={2.2} distance={5} position={[-1.2, 0.25, -1.3]} />
      <pointLight color="#38bdf8" intensity={2} distance={4.5} position={[1.1, 0.8, -1.5]} />
    </group>
  );
}

class ModelErrorBoundary extends Component<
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

const scrollVelocityStretch = { current: 0 };
const pointer = { current: new THREE.Vector2() };

function Scene({ reducedMotion }: { reducedMotion: boolean }) {
  const { progress, heroEndProgress } = useSceneProgress();
  const [loadedAssets, setLoadedAssets] = useState({
    hero: false,
    about: false,
    skills: false,
    projects: false,
    experience: false,
  });
  const scrollVelocity = useRef(0);
  const targetVelocity = useRef(0);
  const aberration = useRef<ChromaticAberrationEffect>(null);
  const bloom = useRef<BloomEffect>(null);
  const aberrationOffset = useMemo(() => new THREE.Vector2(), []);
  const { size } = useThree();
  const isMobile = size.width < 700;

  useEffect(() => {
    const chapterAssets = [
      ['home', 'hero'],
      ['about', 'about'],
      ['skills', 'skills'],
      ['projects', 'projects'],
      ['experience', 'experience'],
    ] as const;
    const triggers: ScrollTrigger[] = [];

    chapterAssets.forEach(([sectionId, asset]) => {
      const section = document.getElementById(sectionId);
      if (!section) return;

      const loadAsset = () => {
        setLoadedAssets((current) => current[asset] ? current : { ...current, [asset]: true });
      };
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      if (sectionTop <= window.scrollY + window.innerHeight) {
        loadAsset();
        return;
      }

      triggers.push(ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        once: true,
        onEnter: loadAsset,
      }));
    });

    return () => triggers.forEach((trigger) => trigger.kill());
  }, []);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    let previousY = window.scrollY;
    let previousTime = performance.now();
    const onScroll = () => {
      const currentTime = performance.now();
      const currentY = window.scrollY;
      const elapsed = Math.max(16, currentTime - previousTime);
      targetVelocity.current = Math.min(1, Math.abs(currentY - previousY) / elapsed / 1.4);
      previousY = currentY;
      previousTime = currentTime;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useFrame((_, delta) => {
    if (reducedMotion || isMobile) {
      targetVelocity.current = 0;
      scrollVelocity.current = 0;
    } else {
      targetVelocity.current = MathUtils.damp(targetVelocity.current, 0, 2.4, delta);
      scrollVelocity.current = MathUtils.damp(scrollVelocity.current, targetVelocity.current, 6, delta);
    }
    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const warp = reducedMotion ? 0 : Math.min(power3InOut(heroTransition * 2), power3InOut((1 - heroTransition) * 2));
    scrollVelocityStretch.current = scrollVelocity.current * 1.4 + warp * 1.6;

    const finalWarp = reducedMotion
      ? 0
      : power3InOut(MathUtils.clamp((chapterScrollState.contact.progress - 0.9) / 0.1, 0, 1));
    aberrationOffset.set(
      scrollVelocity.current * 0.0011 + introMotion.chromatic * 0.006 + finalWarp * 0.00055,
      -scrollVelocity.current * 0.0007 - introMotion.chromatic * 0.004 - finalWarp * 0.00035,
    );
    aberration.current?.offset.copy(aberrationOffset);
    if (bloom.current) bloom.current.intensity = 0.22 + introMotion.bloom * 2 + finalWarp * 0.08;
  });

  return (
    <>
      <CameraPath progress={progress} heroEndProgress={heroEndProgress} reducedMotion={reducedMotion} />
      <ambientLight intensity={0.16} />
      <hemisphereLight args={['#becdff', '#0a0a18', 0.16]} />
      <directionalLight position={[5, 7, 9]} intensity={3.2} color="#eaf0ff" />
      <directionalLight position={[-4, -3, -6]} intensity={0.26} color="#4a5580" />
      <StarField isMobile={isMobile} reducedMotion={reducedMotion} pointer={pointer} velocityStretch={scrollVelocityStretch} />
      <MilkyWay reducedMotion={reducedMotion} />
      <AboutConstellation isMobile={isMobile} reducedMotion={reducedMotion} />
      <Spacecraft reducedMotion={reducedMotion} />
      <SkillsGalaxyDust reducedMotion={reducedMotion} />
      <AsteroidField reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        {loadedAssets.about && <Moon reducedMotion={reducedMotion} />}
        {loadedAssets.skills && <Mars reducedMotion={reducedMotion} />}
        {loadedAssets.projects && !isMobile && <Jupiter reducedMotion={reducedMotion} />}
        {loadedAssets.experience && <Earth reducedMotion={reducedMotion} />}
      </Suspense>
      {loadedAssets.hero ? (
        <ModelErrorBoundary fallback={<ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />}>
          <Suspense fallback={<ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />}>
            <Astronaut pointer={pointer} progress={progress} heroEndProgress={heroEndProgress} reducedMotion={reducedMotion} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        <ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />
      )}
      {!reducedMotion && !isMobile && (
        <EffectComposer multisampling={0}>
          <ChromaticAberration ref={aberration} offset={[0, 0]} />
          <Bloom ref={bloom} luminanceThreshold={1.2} intensity={0.22} mipmapBlur />
          <Vignette eskil={false} offset={0.18} darkness={0.72} />
        </EffectComposer>
      )}
    </>
  );
}

function handleContextLost(event: Event) {
  event.preventDefault();
  window.dispatchEvent(new Event('portfolio:space-unavailable'));
}

export default function SpaceScene() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 700px)');
    const update = () => setReducedMotion(media.matches);
    const updateMobile = () => setIsMobile(mobile.matches);
    update();
    updateMobile();
    media.addEventListener('change', update);
    mobile.addEventListener('change', updateMobile);

    try {
      const canvas = document.createElement('canvas');
      setWebglAvailable(Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch {
      setWebglAvailable(false);
    }

    return () => {
      media.removeEventListener('change', update);
      mobile.removeEventListener('change', updateMobile);
    };
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === 'visible');
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  if (!webglAvailable) return null;

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 48, far: 300 }}
      frameloop={pageVisible ? 'always' : 'never'}
      dpr={isMobile ? [1, 1.25] : [1, 1.65]}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
      fallback={<div className="space-fallback" />}
      onCreated={({ gl }) => {
        gl.setClearColor('#0b0b1a', 0);
        gl.domElement.addEventListener('webglcontextlost', handleContextLost);
      }}
    >
      <Scene reducedMotion={reducedMotion} />
    </Canvas>
  );
}
