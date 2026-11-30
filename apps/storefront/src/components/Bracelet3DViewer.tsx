'use client';

import React, { useEffect, useRef, useState } from 'react';
import type * as ThreeTypes from 'three';
import { Camera, Download, RotateCcw, Sparkles } from 'lucide-react';
import {
  BraceletBead,
  BraceletCharm,
  BraceletDesign,
  calculateBraceletRadiusMm,
} from '@/lib/bracelet-design';

interface Bracelet3DViewerProps {
  beads: BraceletBead[];
  charm: BraceletCharm;
  design: BraceletDesign;
  selectedBeadIndex: number | null;
  onSelectBead: (index: number | null) => void;
  onDesignChange: (update: Partial<BraceletDesign>) => void;
  summary: string;
}

interface SceneApi {
  THREE: typeof import('three');
  renderer: ThreeTypes.WebGLRenderer;
  scene: ThreeTypes.Scene;
  camera: ThreeTypes.OrthographicCamera;
  group: ThreeTypes.Group;
  frame: number;
  rebuild: () => void;
  setView: (view: 'top' | 'angle' | 'reset') => void;
  resetRotation: () => void;
  dispose: () => void;
}

export function Bracelet3DViewer({
  beads,
  charm,
  design,
  selectedBeadIndex,
  onSelectBead,
  onDesignChange,
  summary,
}: Bracelet3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneApi | null>(null);
  const designRef = useRef(design);
  const beadsRef = useRef(beads);
  const charmRef = useRef(charm);
  const onSelectRef = useRef(onSelectBead);
  const onDesignChangeRef = useRef(onDesignChange);
  const selectedBeadRef = useRef(selectedBeadIndex);
  const [loading, setLoading] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  designRef.current = design;
  beadsRef.current = beads;
  charmRef.current = charm;
  onSelectRef.current = onSelectBead;
  onDesignChangeRef.current = onDesignChange;
  selectedBeadRef.current = selectedBeadIndex;

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let pointerDown: { x: number; y: number; moved: boolean } | null = null;
    let lastTapAt = 0;
    let api: SceneApi | null = null;
    const mount = mountRef.current;
    if (!mount) return;

    const setup = async () => {
      try {
        const [THREE, { RoomEnvironment }] = await Promise.all([
          import('three'),
          import('three/addons/environments/RoomEnvironment.js'),
        ]);
        if (cancelled || !mountRef.current) return;

        const renderer = new THREE.WebGLRenderer({
          alpha: false,
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'low-power',
        });
        const compact = window.matchMedia('(max-width: 640px)').matches;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.75));
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.VSMShadowMap;
        renderer.domElement.className = 'absolute inset-0 h-full w-full touch-none cursor-grab active:cursor-grabbing';
        renderer.domElement.setAttribute('aria-label', 'Mô hình vòng tay ba chiều. Kéo để xoay, cuộn để phóng to hoặc thu nhỏ.');
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#eee8dd');
        const camera = new THREE.OrthographicCamera(-4.8, 4.8, 4.8, -4.8, 0.1, 100);
        camera.position.set(0, 0, 20);
        camera.lookAt(0, 0, 0);

        const environmentScene = new RoomEnvironment();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(environmentScene, 0.035).texture;
        environmentScene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
          }
        });
        pmrem.dispose();

        scene.add(new THREE.HemisphereLight('#fff8eb', '#8e8170', 2.2));
        const key = new THREE.DirectionalLight('#fff4d8', 4.2);
        key.position.set(-5, 6, 8);
        key.castShadow = true;
        key.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
        key.shadow.camera.left = -6;
        key.shadow.camera.right = 6;
        key.shadow.camera.top = 6;
        key.shadow.camera.bottom = -6;
        scene.add(key);
        const rim = new THREE.DirectionalLight('#d4b674', 2.5);
        rim.position.set(5, 2, -5);
        scene.add(rim);

        const floorMaterial = new THREE.MeshStandardMaterial({ color: '#e8dfd2', roughness: 0.92 });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMaterial);
        floor.position.z = -1.35;
        floor.receiveShadow = true;
        scene.add(floor);
        const shadowCanvas = document.createElement('canvas');
        shadowCanvas.width = 256;
        shadowCanvas.height = 256;
        const shadowContext = shadowCanvas.getContext('2d');
        if (shadowContext) {
          const gradient = shadowContext.createRadialGradient(128, 128, 5, 128, 128, 128);
          gradient.addColorStop(0, 'rgba(57, 34, 24, 0.22)');
          gradient.addColorStop(1, 'rgba(57, 34, 24, 0)');
          shadowContext.fillStyle = gradient;
          shadowContext.fillRect(0, 0, 256, 256);
        }
        const contactTexture = new THREE.CanvasTexture(shadowCanvas);
        const contactShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(7.5, 7.5),
          new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false }),
        );
        contactShadow.position.set(0.18, -0.22, -1.3);
        scene.add(contactShadow);

        const group = new THREE.Group();
        group.rotation.set(0.38, -0.18, 0.06);
        scene.add(group);

        const resize = () => {
          if (!mountRef.current || !api) return;
          const width = Math.max(1, mountRef.current.clientWidth);
          const height = Math.max(1, mountRef.current.clientHeight);
          const aspect = width / height;
          const view = 4.8;
          api.camera.left = -view * aspect;
          api.camera.right = view * aspect;
          api.camera.top = view;
          api.camera.bottom = -view;
          api.camera.updateProjectionMatrix();
          api.renderer.setSize(width, height);
          api.rebuild();
        };

        const setView = (view: 'top' | 'angle' | 'reset') => {
          if (!api) return;
          if (view === 'top') api.group.rotation.set(0, 0, 0);
          else if (view === 'angle') api.group.rotation.set(0.38, -0.18, 0.06);
          else {
            api.group.rotation.set(0.38, -0.18, 0.06);
            api.camera.zoom = 1;
            api.camera.updateProjectionMatrix();
          }
        };

        const rebuild = () => {
          if (!api) return;
          disposeGroup(api.group);
          const currentDesign = designRef.current;
          const currentBeads = beadsRef.current;
          const currentCharm = charmRef.current;
          const radius = calculateBraceletRadiusMm(currentDesign.wristSizeMm) / 10;
          const beadRadius = currentDesign.beadSizeMm / 20;
          const count = currentBeads.length;

          if (currentDesign.showOnWrist) {
            const wristRadius = Math.max(0.2, radius - beadRadius * 0.88);
            const wrist = new THREE.Mesh(
              new THREE.CylinderGeometry(wristRadius * 0.91, wristRadius * 1.08, 7, 48, 1, false),
              new THREE.MeshPhysicalMaterial({
                color: '#d8b49a',
                roughness: 0.78,
                clearcoat: 0.08,
                clearcoatRoughness: 0.65,
              }),
            );
            wrist.rotation.x = Math.PI / 2;
            wrist.position.z = -0.13;
            wrist.castShadow = true;
            wrist.receiveShadow = true;
            api.group.add(wrist);
          }

          const positions: { bead: BraceletBead; point: ThreeTypes.Vector3; tangent: ThreeTypes.Vector3 }[] = [];
          for (let index = 0; index < count; index += 1) {
            const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
            positions.push({
              bead: currentBeads[index],
              point: new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0),
              tangent: new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0).normalize(),
            });
          }

          const curvePoints = Array.from({ length: 128 }, (_, step) => {
            const angle = (Math.PI * 2 * step) / 128;
            return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.02);
          });
          const cordMaterial = new THREE.MeshPhysicalMaterial({
            color: currentDesign.cordType === 'elastic' ? '#55584d' : '#705744',
            roughness: currentDesign.cordType === 'elastic' ? 0.47 : 0.74,
            clearcoat: currentDesign.cordType === 'elastic' ? 0.28 : 0.05,
          });
          const cord = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePoints, true), 128, 0.045, 8, true),
            cordMaterial,
          );
          cord.castShadow = true;
          api.group.add(cord);

          const beadsByStone = new Map<string, typeof positions>();
          for (const entry of positions) {
            if (entry.bead.isCharmPosition) continue;
            const groupForStone = beadsByStone.get(entry.bead.stone.id) ?? [];
            groupForStone.push(entry);
            beadsByStone.set(entry.bead.stone.id, groupForStone);
          }

          for (const [stoneId, entries] of beadsByStone) {
            const stone = entries[0].bead.stone;
            const geometry = createBeadGeometry(THREE);
            const texture = createStoneTexture(THREE, stone.colorHex, stone.texture);
            const material = new THREE.MeshPhysicalMaterial({
              color: '#ffffff',
              map: texture,
              bumpMap: texture,
              bumpScale: stone.texture === 'matte' ? 0.06 : 0.025,
              roughness: stone.texture === 'matte' ? 0.54 : stone.texture === 'smooth' ? 0.19 : 0.27,
              metalness: 0.02,
              clearcoat: stone.texture === 'smooth' || stone.texture === 'rutilated' ? 0.9 : 0.58,
              clearcoatRoughness: 0.16,
              transmission: stone.texture === 'smooth' || stone.texture === 'banded' ? 0.08 : 0.025,
              thickness: 0.65,
              ior: 1.48,
              envMapIntensity: stone.texture === 'smooth' ? 1.8 : 1.35,
            });
            const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const dummy = new THREE.Object3D();
            const up = new THREE.Vector3(0, 1, 0);
            entries.forEach((entry, instanceIndex) => {
              const variation = seededValue(entry.bead.index + stoneId.length * 19);
              const scale = 0.985 + variation * 0.03;
              dummy.position.copy(entry.point);
              dummy.scale.setScalar(beadRadius * scale);
              dummy.quaternion.setFromUnitVectors(up, entry.tangent);
              dummy.rotateY((variation - 0.5) * 0.18);
              dummy.updateMatrix();
              mesh.setMatrixAt(instanceIndex, dummy.matrix);
              const isSelected = entry.bead.index === selectedBeadRef.current;
              const tint = isSelected
                ? new THREE.Color('#d7ad55')
                : new THREE.Color(stone.colorHex).offsetHSL(0, 0, (variation - 0.5) * 0.055);
              mesh.setColorAt(instanceIndex, tint);
            });
            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            const indexByInstance = entries.map((entry) => entry.bead.index);
            (mesh.userData as { beadIndices: number[] }).beadIndices = indexByInstance;
            api.group.add(mesh);
          }

          if (currentCharm.type !== 'none') {
            const charmEntry = positions.find((entry) => entry.bead.isCharmPosition);
            if (charmEntry) {
              const gold = currentCharm.metal.includes('Bạc 925') && !currentCharm.metal.includes('Mạ Vàng')
                ? '#c2c6c8'
                : '#d0a646';
              const metalMaterial = new THREE.MeshPhysicalMaterial({
                color: gold,
                metalness: 0.96,
                roughness: 0.19,
                clearcoat: 0.62,
                envMapIntensity: 2,
              });
              const charmGroup = new THREE.Group();
              charmGroup.position.copy(charmEntry.point);
              charmGroup.position.z += beadRadius * 0.83;
              if (currentCharm.type === 'dong-dieu') {
                const disk = new THREE.Mesh(
                  new THREE.CylinderGeometry(beadRadius * 0.7, beadRadius * 0.7, 0.18, 48),
                  metalMaterial,
                );
                disk.rotation.x = Math.PI / 2;
                disk.castShadow = true;
                charmGroup.add(disk);
                const rim = new THREE.Mesh(
                  new THREE.TorusGeometry(beadRadius * 0.64, 0.045, 8, 48),
                  new THREE.MeshStandardMaterial({ color: '#f5dc8e', metalness: 1, roughness: 0.18 }),
                );
                rim.position.z = 0.105;
                charmGroup.add(rim);
                const square = new THREE.Mesh(
                  new THREE.BoxGeometry(beadRadius * 0.34, beadRadius * 0.34, 0.055),
                  new THREE.MeshBasicMaterial({ color: '#493b2b' }),
                );
                square.position.z = 0.112;
                charmGroup.add(square);
              } else if (currentCharm.type === 'hoa-sen') {
                for (let petalIndex = 0; petalIndex < 6; petalIndex += 1) {
                  const angle = (Math.PI * 2 * petalIndex) / 6;
                  const petal = new THREE.Mesh(
                    new THREE.SphereGeometry(beadRadius * 0.28, 20, 16),
                    metalMaterial,
                  );
                  petal.position.set(Math.cos(angle) * beadRadius * 0.31, Math.sin(angle) * beadRadius * 0.31, 0.07);
                  petal.scale.set(0.78, 1.18, 0.35);
                  charmGroup.add(petal);
                }
                const center = new THREE.Mesh(
                  new THREE.SphereGeometry(beadRadius * 0.2, 20, 16),
                  new THREE.MeshPhysicalMaterial({ color: '#f0d484', metalness: 0.78, roughness: 0.22 }),
                );
                center.position.z = 0.13;
                charmGroup.add(center);
              } else {
                const body = new THREE.Mesh(
                  new THREE.SphereGeometry(beadRadius * 0.52, 24, 20),
                  metalMaterial,
                );
                body.scale.set(1.05, 0.72, 0.48);
                body.position.z = 0.08;
                charmGroup.add(body);
                for (const side of [-1, 1]) {
                  const ear = new THREE.Mesh(
                    new THREE.ConeGeometry(beadRadius * 0.16, beadRadius * 0.48, 16),
                    metalMaterial,
                  );
                  ear.position.set(side * beadRadius * 0.32, beadRadius * 0.31, 0.07);
                  charmGroup.add(ear);
                }
                const snout = new THREE.Mesh(
                  new THREE.SphereGeometry(beadRadius * 0.22, 18, 14),
                  metalMaterial,
                );
                snout.position.set(0, -beadRadius * 0.23, 0.19);
                charmGroup.add(snout);
              }
              api.group.add(charmGroup);
            }
          }
        };

        api = {
          THREE,
          renderer,
          scene,
          camera,
          group,
          frame: 0,
          rebuild,
          setView,
          resetRotation: () => setView('reset'),
          dispose: () => {
            cancelAnimationFrame(api?.frame ?? 0);
            disposeGroup(group);
            scene.traverse((object) => {
              if (object instanceof THREE.Mesh) {
                object.geometry.dispose();
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach((material) => {
                  const textureMaterial = material as ThreeTypes.MeshStandardMaterial;
                  textureMaterial.map?.dispose();
                  textureMaterial.bumpMap?.dispose();
                  material.dispose();
                });
              }
            });
            scene.environment?.dispose();
            renderer.dispose();
            renderer.domElement.remove();
          },
        };

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const onPointerDown = (event: PointerEvent) => {
          pointerDown = { x: event.clientX, y: event.clientY, moved: false };
          renderer.domElement.setPointerCapture(event.pointerId);
          designRef.current.autoRotate && onDesignChangeRef.current({ autoRotate: false });
        };
        const onPointerMove = (event: PointerEvent) => {
          if (!pointerDown) return;
          const dx = event.clientX - pointerDown.x;
          const dy = event.clientY - pointerDown.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) pointerDown.moved = true;
          if (pointerDown.moved) {
            group.rotation.y += dx * 0.008;
            group.rotation.x = Math.max(-1.25, Math.min(1.25, group.rotation.x + dy * 0.008));
            pointerDown.x = event.clientX;
            pointerDown.y = event.clientY;
          }
        };
        const onPointerUp = (event: PointerEvent) => {
          if (pointerDown && !pointerDown.moved) {
            const bounds = renderer.domElement.getBoundingClientRect();
            pointer.set(
              ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
              -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
            );
            raycaster.setFromCamera(pointer, camera);
            const intersections = raycaster.intersectObjects(group.children, false);
            const hit = intersections.find((item) => item.instanceId !== undefined);
            const mesh = hit?.object as ThreeTypes.InstancedMesh | undefined;
            const beadIndex = hit && mesh?.userData?.beadIndices?.[hit.instanceId ?? -1];
            if (typeof beadIndex === 'number') onSelectRef.current(beadIndex);
            else onSelectRef.current(null);

            const now = Date.now();
            if (now - lastTapAt < 360) setView('reset');
            lastTapAt = now;
          }
          pointerDown = null;
        };
        const onWheel = (event: WheelEvent) => {
          event.preventDefault();
          camera.zoom = Math.max(0.7, Math.min(2.5, camera.zoom * (event.deltaY > 0 ? 0.92 : 1.08)));
          camera.updateProjectionMatrix();
        };
        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        renderer.domElement.addEventListener('pointermove', onPointerMove);
        renderer.domElement.addEventListener('pointerup', onPointerUp);
        renderer.domElement.addEventListener('pointercancel', onPointerUp);
        renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

        observer = new ResizeObserver(resize);
        observer.observe(mount);
        rebuild();
        let last = performance.now();
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animate = (now: number) => {
          if (cancelled || !api) return;
          const delta = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (designRef.current.autoRotate && !prefersReducedMotion && !pointerDown) {
            group.rotation.z += delta * 0.12;
          }
          renderer.render(scene, camera);
          api.frame = requestAnimationFrame(animate);
        };
        api.frame = requestAnimationFrame(animate);
        apiRef.current = api;
        setWebglFailed(false);
        setLoading(false);

        return () => {
          observer?.disconnect();
          renderer.domElement.removeEventListener('pointerdown', onPointerDown);
          renderer.domElement.removeEventListener('pointermove', onPointerMove);
          renderer.domElement.removeEventListener('pointerup', onPointerUp);
          renderer.domElement.removeEventListener('pointercancel', onPointerUp);
          renderer.domElement.removeEventListener('wheel', onWheel);
        };
      } catch (error) {
        console.error('Không thể khởi tạo mô hình vòng tay ba chiều:', error);
        if (!cancelled) {
          setWebglFailed(true);
          setLoading(false);
        }
      }
    };

    let detachEvents: (() => void) | undefined;
    void setup().then((cleanup) => {
      detachEvents = cleanup;
      if (cancelled) cleanup?.();
    });
    return () => {
      cancelled = true;
      detachEvents?.();
      observer?.disconnect();
      api?.dispose();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.rebuild();
  }, [beads, charm, design.wristSizeMm, design.beadSizeMm, design.showOnWrist, design.cordType, selectedBeadIndex]);

  const beadCount = beads.length;
  const ringSize = Math.max(150, Math.min(310, 260 + (beadCount - 20) * 3));

  return (
    <div className="w-full">
      <div
        ref={mountRef}
        className="relative h-[55vh] min-h-[350px] max-h-[560px] w-full overflow-hidden bg-[#eee8dd] sm:min-h-[420px] lg:h-[520px]"
      >
        {webglFailed ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <svg width={ringSize} height={ringSize} viewBox="0 0 320 320" role="img" aria-label="Mô phỏng vòng tay tĩnh">
              <defs>
                {beads.map((bead) => (
                  <radialGradient key={bead.stone.id} id={`stone-${bead.stone.id}`}>
                    <stop offset="0" stopColor="#fff8e9" />
                    <stop offset="0.35" stopColor={bead.stone.colorHex} />
                    <stop offset="1" stopColor="#211b18" />
                  </radialGradient>
                ))}
              </defs>
              <ellipse cx="160" cy="168" rx="112" ry="112" fill="none" stroke="#616152" strokeWidth="4" />
              {beads.map((bead, index) => {
                const angle = (Math.PI * 2 * index) / beads.length - Math.PI / 2;
                const x = 160 + Math.cos(angle) * 112;
                const y = 168 + Math.sin(angle) * 112;
                return bead.isCharmPosition ? (
                  <g key={index}>
                    <circle cx={x} cy={y} r="15" fill="#caa447" stroke="#8f6c2c" strokeWidth="3" />
                    <rect x={x - 4} y={y - 4} width="8" height="8" fill="#eee8dd" />
                  </g>
                ) : (
                  <g key={index} onClick={() => onSelectBead(index)} className="cursor-pointer">
                    <circle cx={x} cy={y} r="13" fill={`url(#stone-${bead.stone.id})`} stroke={selectedBeadIndex === index ? '#b8965a' : '#ffffff66'} strokeWidth={selectedBeadIndex === index ? 4 : 1.5} />
                    <circle cx={x - 4} cy={y - 5} r="2.4" fill="#fff9e9" opacity=".8" />
                  </g>
                );
              })}
            </svg>
            <p className="absolute bottom-4 rounded-full bg-white/80 px-3 py-1 text-sm text-[#4c4036]">
              Thiết bị không hỗ trợ WebGL; đang hiển thị bản xem tĩnh.
            </p>
          </div>
        ) : null}
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#eee8dd]">
            <div className="h-52 w-52 animate-pulse rounded-full border-[18px] border-[#d6c6a8]/60 border-r-[#8b5f46]/70 sm:h-64 sm:w-64" />
            <span className="text-sm text-[#665847]" role="status">Đang chuẩn bị ánh sáng và chất liệu đá…</span>
          </div>
        )}
        {selectedBeadIndex !== null && !webglFailed && (
          <div className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-2 border border-[#c3a36a] bg-white/95 px-3 py-2 text-sm shadow-lg">
            <span>Hạt {selectedBeadIndex + 1}: {beads[selectedBeadIndex]?.stone.name}</span>
            <button type="button" className="underline" onClick={() => onSelectBead(null)}>Đóng</button>
          </div>
        )}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-between text-xs text-[#665847]">
          <span className="rounded-full bg-white/70 px-2 py-1">Kéo để xoay · Cuộn để phóng to</span>
          <span className="rounded-full bg-white/70 px-2 py-1">Ánh sáng xưởng chế tác</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 border-x border-b border-[#e2d9ca] bg-[#faf8f3] p-3">
        <button type="button" onClick={() => onDesignChange({ autoRotate: !design.autoRotate })} aria-pressed={design.autoRotate} className="inline-flex min-h-11 items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm hover:border-[#ad8952]">
          <RotateCcw className="h-4 w-4" /> Xoay tự động
        </button>
        <button type="button" onClick={() => apiRef.current?.setView('top')} className="inline-flex min-h-11 items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm hover:border-[#ad8952]">
          <Camera className="h-4 w-4" /> Góc nhìn từ trên
        </button>
        <button type="button" onClick={() => apiRef.current?.setView('angle')} className="inline-flex min-h-11 items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm hover:border-[#ad8952]">
          <Sparkles className="h-4 w-4" /> Góc nhìn nghiêng
        </button>
        <button type="button" onClick={() => { apiRef.current?.resetRotation(); onSelectBead(null); }} className="inline-flex min-h-11 items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm hover:border-[#ad8952]">
          <RotateCcw className="h-4 w-4" /> Đặt lại
        </button>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm">
          <input type="checkbox" checked={design.showOnWrist} onChange={(event) => onDesignChange({ showOnWrist: event.target.checked })} />
          Xem khi đeo
        </label>
        <button
          type="button"
          onClick={() => {
            const canvas = mountRef.current?.querySelector('canvas');
            if (!canvas) return;
            const link = document.createElement('a');
            link.download = 'vong-tay-thiet-ke-ptrangsuc.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
          }}
          disabled={webglFailed || loading}
          className="inline-flex min-h-11 items-center gap-2 border border-[#ded4c2] bg-white px-3 text-sm hover:border-[#ad8952] disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> Tải ảnh thiết kế
        </button>
      </div>
      <p className="sr-only" aria-live="polite">{summary}</p>
    </div>
  );
}

function createBeadGeometry(THREE: typeof import('three')): ThreeTypes.LatheGeometry {
  const points: ThreeTypes.Vector2[] = [];
  const opening = 0.24;
  for (let step = 0; step <= 48; step += 1) {
    const theta = Math.PI - opening - ((Math.PI - 2 * opening) * step) / 48;
    points.push(new THREE.Vector2(Math.sin(theta), Math.cos(theta)));
  }
  return new THREE.LatheGeometry(points, 40);
}

function createStoneTexture(
  THREE: typeof import('three'),
  color: string,
  textureKind: BraceletBead['stone']['texture'],
): ThreeTypes.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const seed = color.split('').reduce((sum, character) => sum + character.charCodeAt(0), 0);
    for (let index = 0; index < 460; index += 1) {
      const random = seededValue(seed + index);
      const light = random > 0.55;
      context.fillStyle = light
        ? `rgba(255, 247, 224, ${0.025 + random * 0.12})`
        : `rgba(24, 22, 23, ${0.02 + random * 0.1})`;
      const size = 1 + seededValue(index * 17 + seed) * (textureKind === 'matte' ? 7 : 4);
      context.beginPath();
      context.ellipse(
        seededValue(index * 7 + seed) * canvas.width,
        seededValue(index * 13 + seed) * canvas.height,
        size,
        size * 0.6,
        random * Math.PI,
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    if (textureKind === 'banded') {
      for (let index = 0; index < 7; index += 1) {
        context.beginPath();
        context.strokeStyle = `rgba(244, 238, 221, ${0.12 + index * 0.018})`;
        context.lineWidth = 3 + index % 3;
        context.moveTo(0, index * 21 + 5);
        context.bezierCurveTo(64, index * 20 - 8, 156, index * 22 + 15, 256, index * 19 + 3);
        context.stroke();
      }
    } else if (textureKind === 'rutilated') {
      for (let index = 0; index < 16; index += 1) {
        const x = seededValue(index * 11 + seed) * canvas.width;
        const y = seededValue(index * 19 + seed) * canvas.height;
        context.beginPath();
        context.strokeStyle = `rgba(255, 221, 130, ${0.18 + seededValue(index + seed) * 0.42})`;
        context.lineWidth = 0.6 + seededValue(index * 3 + seed) * 1.3;
        context.moveTo(x, y);
        context.lineTo(x + 24 + seededValue(index * 5 + seed) * 52, y - 16 + seededValue(index * 23 + seed) * 35);
        context.stroke();
      }
    } else if (textureKind === 'strawberry') {
      for (let index = 0; index < 28; index += 1) {
        context.beginPath();
        context.fillStyle = `rgba(255, 220, 190, ${0.2 + seededValue(index + seed) * 0.3})`;
        context.arc(seededValue(index * 5 + seed) * 256, seededValue(index * 9 + seed) * 128, 0.5 + seededValue(index * 13 + seed) * 1.4, 0, Math.PI * 2);
        context.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function disposeGroup(group: ThreeTypes.Group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((object) => {
      if (!(object instanceof Object) || !('isMesh' in object)) return;
      const mesh = object as ThreeTypes.Mesh;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        const textureMaterial = material as ThreeTypes.MeshStandardMaterial;
        textureMaterial.map?.dispose();
        textureMaterial.bumpMap?.dispose();
        material.dispose();
      });
    });
  }
}

function seededValue(seed: number): number {
  let value = seed + 0x6d2b79f5;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
}
