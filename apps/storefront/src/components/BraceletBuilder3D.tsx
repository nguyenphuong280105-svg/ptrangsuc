'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';

export interface BraceletBuilderProps {
  onAddToCart?: (customItem: Record<string, unknown>) => void;
}

interface StoneConfig {
  n: string;
  c1: string;
  c2: string;
  p: number;
}

const ST: Record<string, StoneConfig> = {
  jade: { n: 'Ngọc bích', c1: '#38966a', c2: '#0d4630', p: 45000 },
  amethyst: { n: 'Thạch anh tím', c1: '#a77ddb', c2: '#4a2683', p: 38000 },
  agate: { n: 'Mã não đỏ', c1: '#b45c3e', c2: '#4a1a10', p: 30000 },
  obsidian: { n: 'Obsidian', c1: '#45454d', c2: '#0a0a0d', p: 25000 },
  rose: { n: 'Thạch anh hồng', c1: '#f6c4d0', c2: '#cf7d94', p: 32000 },
  tiger: { n: 'Mắt hổ', c1: '#dca23c', c2: '#5a3410', p: 28000 },
  none: { n: 'Không dùng', c1: '#ccc', c2: '#999', p: 0 }
};

const MENH: Record<string, [string, string]> = {
  Kim: ['rose', 'tiger'],
  Mộc: ['jade', 'obsidian'],
  Thủy: ['obsidian', 'amethyst'],
  Hỏa: ['agate', 'amethyst'],
  Thổ: ['tiger', 'agate']
};

interface CharmConfig {
  n: string;
  p: number;
  c: string;
}

const CH: Record<string, CharmConfig> = {
  coin: { n: 'Đồng tiền vàng', p: 120000, c: '#f0d48c' },
  hulu: { n: 'Hồ lô', p: 150000, c: '#38966a' },
  drop: { n: 'Giọt ngọc', p: 90000, c: '#a77ddb' },
  ring: { n: 'Vòng bình an', p: 110000, c: '#f6c4d0' },
  lotus: { n: 'Hoa sen', p: 140000, c: '#f2a0bd' },
  vn: { n: 'Việt Nam', p: 130000, c: '#c8102e' }
};

const DEF = {
  wrist: 16,
  d: 8,
  main: 'jade',
  acc: 'agate',
  charms: ['coin'],
  menh: ''
};

const vnd = (n: number) => Math.round(n).toLocaleString('vi-VN') + ' ₫';

export const BraceletBuilder3D: React.FC<BraceletBuilderProps> = ({ onAddToCart }) => {
  const [wrist, setWrist] = useState<number>(DEF.wrist);
  const [d, setD] = useState<number>(DEF.d);
  const [mainStone, setMainStone] = useState<string>(DEF.main);
  const [accStone, setAccStone] = useState<string>(DEF.acc);
  const [selectedCharms, setSelectedCharms] = useState<string[]>(DEF.charms);
  const [menh, setMenh] = useState<string>(DEF.menh);

  const [toastMsg, setToastMsg] = useState<string>('');
  const [showToast, setShowToast] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    groupG: THREE.Group;
    groupT: THREE.Group;
    pedestal: THREE.Mesh;
    cord: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    texCache: Record<string, THREE.CanvasTexture>;
    matCache: Record<string, THREE.MeshPhysicalMaterial>;
    popVal: { val: number };
    dragState: { isDragging: boolean; lx: number; ly: number };
    animId: number;
  } | null>(null);

  const triggerToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setShowToast(false), 2200);
  }, []);

  // Calculate bead count
  const beadCount = useMemo(() => Math.round((wrist * 10 + 16) / d), [wrist, d]);
  const circumferenceCm = useMemo(() => ((beadCount * d) / 10).toFixed(1).replace('.', ','), [beadCount, d]);

  // Price breakdown
  const { priceLines, totalPrice } = useMemo(() => {
    const f = Math.pow(d / 8, 2);
    let am = 0;
    let mm = 0;
    const n = beadCount;

    for (let i = 0; i < n; i++) {
      if (selectedCharms.some((_, j) => Math.round((j * n) / selectedCharms.length) === i)) continue;
      if (accStone !== 'none' && i % 5 === 3) am++;
      else mm++;
    }

    const lines: [string, number][] = [[`${ST[mainStone]?.n || 'Đá chính'} × ${mm}`, mm * (ST[mainStone]?.p || 0) * f]];
    if (am && accStone !== 'none') {
      lines.push([`${ST[accStone]?.n || 'Đá phụ'} × ${am}`, am * (ST[accStone]?.p || 0) * f]);
    }
    selectedCharms.forEach((k) => {
      if (CH[k]) lines.push([`Charm ${CH[k].n.toLowerCase()}`, CH[k].p]);
    });
    lines.push(['Dây thun & công chế tác', 60000]);

    const total = lines.reduce((sum, line) => sum + line[1], 0);
    return { priceLines: lines, totalPrice: total };
  }, [beadCount, d, mainStone, accStone, selectedCharms]);

  // Texture and material helpers
  const getTexture = useCallback((k: string) => {
    if (!threeRef.current) return null;
    const { texCache } = threeRef.current;
    if (texCache[k]) return texCache[k];

    const s = ST[k];
    if (!s) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (!g) return null;

    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, s.c1);
    gr.addColorStop(1, s.c2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 46; i++) {
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,.15)' : 'rgba(0,0,0,.2)';
      g.lineWidth = 1 + Math.random() * 5;
      g.beginPath();
      let x = Math.random() * 256;
      let y = Math.random() * 256;
      g.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        x += Math.random() * 90 - 45;
        y += Math.random() * 90 - 45;
        g.lineTo(x, y);
      }
      g.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache[k] = t;
    return t;
  }, []);

  const getMaterial = useCallback(
    (k: string) => {
      if (!threeRef.current) return new THREE.MeshBasicMaterial();
      const { matCache } = threeRef.current;
      if (matCache[k]) return matCache[k];

      const texture = getTexture(k);
      const m = new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.4
      });
      matCache[k] = m;
      return m;
    },
    [getTexture]
  );

  // Build Charm 3D
  const addCharmToGroup = useCallback(
    (k: string, a: number, px: number, pz: number, r: number) => {
      if (!threeRef.current) return;
      const { groupG, gold } = threeRef.current;
      const c = new THREE.Group();
      const key = mainStone;

      const M = (g: THREE.BufferGeometry, m: THREE.Material) => {
        const o = new THREE.Mesh(g, m);
        o.castShadow = true;
        c.add(o);
        return o;
      };

      // Vector hướng tâm từ (0, 0) qua tâm hạt (px, pz)
      const nx = Math.cos(a);
      const nz = Math.sin(a);

      // Đặt charm vươn ra ngoài chuỗi hạt trên mặt bục pedestal
      // Mặt bục có cao độ y = -r - 0.01. Charm được đặt tại y = -r + 0.12 (nằm trên bục)
      const charmDistance = r + 0.52;
      const charmX = px + nx * charmDistance;
      const charmZ = pz + nz * charmDistance;
      const charmY = -r + 0.14;

      // Khoen nối bằng vàng từ hạt đến charm
      const bailRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 16, 32), gold);
      bailRing.position.set(px + nx * (r + 0.1), -r + 0.18, pz + nz * (r + 0.1));
      bailRing.rotation.set(0, -a, Math.PI / 2);
      bailRing.castShadow = true;
      groupG.add(bailRing);

      if (k === 'coin') {
        // Đồng tiền vàng hoàng gia
        M(new THREE.CylinderGeometry(0.52, 0.52, 0.09, 48), gold);
        M(new THREE.BoxGeometry(0.19, 0.12, 0.19), new THREE.MeshStandardMaterial({ color: 0x241408, roughness: 0.9 }));
        const rim = M(new THREE.TorusGeometry(0.48, 0.03, 16, 48), gold);
        rim.rotation.x = Math.PI / 2;
        const inRim = M(new THREE.TorusGeometry(0.24, 0.02, 16, 36), gold);
        inRim.rotation.x = Math.PI / 2;
      } else if (k === 'vn') {
        // Charm Việt Nam (sơn mài đỏ & sao vàng 3D)
        const red = new THREE.MeshPhysicalMaterial({ color: 0xc8102e, roughness: 0.25, clearcoat: 1 });
        M(new THREE.CylinderGeometry(0.52, 0.52, 0.09, 48), red);
        const rim = M(new THREE.TorusGeometry(0.5, 0.035, 16, 48), gold);
        rim.rotation.x = Math.PI / 2;

        const sh = new THREE.Shape();
        const pp: [number, number][] = [];
        for (let i = 0; i < 10; i++) {
          const q = i % 2 ? 0.14 : 0.35;
          const t = (Math.PI * i) / 5;
          pp.push([Math.sin(t) * q, Math.cos(t) * q]);
        }
        sh.moveTo(pp[0][0], pp[0][1]);
        pp.slice(1).forEach((p) => sh.lineTo(p[0], p[1]));
        sh.closePath();

        const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
        const star = M(sg, gold);
        star.rotation.x = -Math.PI / 2;
        star.position.y = 0.05;
      } else if (k === 'ring') {
        // Vòng Bình An (khóa bình an ngọc tự nhiên)
        const jadeMat = getMaterial(key);
        const donut = M(new THREE.TorusGeometry(0.44, 0.18, 32, 64), jadeMat);
        donut.rotation.x = Math.PI / 2;
        M(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 24), gold);
        const clasp = M(new THREE.TorusGeometry(0.18, 0.03, 16, 32), gold);
        clasp.position.z = -0.42;
      } else if (k === 'hulu') {
        // Hồ Lô chiêu tài ngọc bích
        const jadeMat = getMaterial(key);
        const sTop = M(new THREE.SphereGeometry(0.24, 32, 24), jadeMat);
        sTop.position.z = -0.25;
        const waist = M(new THREE.TorusGeometry(0.16, 0.03, 16, 32), gold);
        waist.position.z = 0;
        waist.rotation.x = Math.PI / 2;
        const sBot = M(new THREE.SphereGeometry(0.36, 32, 24), jadeMat);
        sBot.position.z = 0.35;
        const bottomSeal = M(new THREE.SphereGeometry(0.08, 16, 12), gold);
        bottomSeal.position.z = 0.68;
      } else if (k === 'drop') {
        // Giọt ngọc phong thủy
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          pts.push(new THREE.Vector2(0.36 * Math.sin(Math.PI * t) * (0.35 + 0.65 * t), -0.1 - t * 0.95));
        }
        const texture = getTexture(key);
        const dropMesh = M(
          new THREE.LatheGeometry(pts, 32),
          new THREE.MeshPhysicalMaterial({
            map: texture,
            roughness: 0.1,
            clearcoat: 1,
            side: THREE.DoubleSide,
            envMapIntensity: 1.4
          })
        );
        dropMesh.rotation.x = -Math.PI / 2;
        dropMesh.position.z = 0.2;
        const cap = M(new THREE.SphereGeometry(0.12, 16, 12), gold);
        cap.position.z = -0.4;
      } else if (k === 'lotus') {
        // Hoa sen nở rộ dát vàng
        const pk = new THREE.MeshPhysicalMaterial({ color: 0xf2a0bd, roughness: 0.25, clearcoat: 0.8 });
        const pl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 0.9 });
        const pg = new THREE.SphereGeometry(0.12, 16, 12);
        for (let i = 0; i < 8; i++) {
          const t = (i / 8) * Math.PI * 2;
          const p = M(pg, pk);
          p.scale.set(0.45, 2.2, 1);
          p.position.set(Math.cos(t) * 0.28, 0.04, Math.sin(t) * 0.28);
          p.rotation.y = -t;
          p.rotation.z = 0.55;
        }
        for (let i = 0; i < 6; i++) {
          const t = ((i + 0.5) / 6) * Math.PI * 2;
          const p = M(pg, pl);
          p.scale.set(0.45, 1.7, 0.9);
          p.position.set(Math.cos(t) * 0.18, 0.08, Math.sin(t) * 0.18);
          p.rotation.y = -t;
          p.rotation.z = 0.35;
        }
        const center = M(new THREE.SphereGeometry(0.1, 16, 12), gold);
        center.position.set(0, 0.08, 0);
      }

      // Đặt charm nằm trên mặt bục và nghiêng 35 độ hướng về phía camera
      c.position.set(charmX, charmY, charmZ);
      c.rotation.set(0.35, -a, 0);
      c.scale.setScalar(0.85);
      groupG.add(c);
    },
    [mainStone, getMaterial, getTexture]
  );

  // Build bracelet 3D geometry
  const buildBracelet = useCallback(() => {
    if (!threeRef.current) return;
    const { groupG, groupT, pedestal, cord, gold, popVal } = threeRef.current;

    // Dispose old children in G
    while (groupG.children.length > 0) {
      const child = groupG.children.pop();
      if (child) {
        child.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            if (node.geometry) node.geometry.dispose();
          }
        });
      }
    }

    const n = beadCount;
    const r = d / 20;
    const Rr = (n * d) / (2 * Math.PI) / 10;
    const gs = new THREE.SphereGeometry(r, 48, 32);
    const cpos = selectedCharms.map((_, j) => Math.round((j * n) / selectedCharms.length));

    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = Math.cos(a) * Rr;
      const pz = Math.sin(a) * Rr;
      const ci = cpos.indexOf(i);
      const isCh = ci >= 0;
      const k = accStone !== 'none' && i % 5 === 3 ? accStone : mainStone;

      const m = new THREE.Mesh(gs, isCh ? gold : getMaterial(k));
      m.position.set(px, 0, pz);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      m.castShadow = true;
      groupG.add(m);

      if (isCh) {
        addCharmToGroup(selectedCharms[ci], a, px, pz, r);
      }
    }

    const st = new THREE.Mesh(new THREE.TorusGeometry(Rr, 0.035, 8, 120), cord);
    st.rotation.x = Math.PI / 2;
    groupG.add(st);

    pedestal.position.y = -r - 0.36;
    groupT.position.y = 0;
    popVal.val = 0;
  }, [beadCount, d, mainStone, accStone, selectedCharms, getMaterial, addCharmToGroup]);

  // Three.js Mount & Animation Loop
  useEffect(() => {
    const box = stageRef.current;
    if (!box) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(box.clientWidth, box.clientHeight);
    box.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, box.clientWidth / box.clientHeight, 0.1, 100);
    camera.position.set(0, 10, 15);
    camera.lookAt(0, -0.3, 0);

    // Studio Reflection Environment Map
    const envScene = new THREE.Scene();
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 4;
    envCanvas.height = 256;
    const envCtx = envCanvas.getContext('2d');
    if (envCtx) {
      const grad = envCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#a8917c');
      grad.addColorStop(1, '#2c1a16');
      envCtx.fillStyle = grad;
      envCtx.fillRect(0, 0, 4, 256);
    }
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.colorSpace = THREE.SRGBColorSpace;
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide })));

    [
      [-20, 25, 10],
      [25, 15, -15],
      [0, 30, 25]
    ].forEach((p) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 5), side: THREE.DoubleSide }));
      m.position.set(p[0], p[1], p[2]);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    });

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(envScene, 0.02).texture;
    pmremGenerator.dispose();

    // Lights
    scene.add(new THREE.HemisphereLight(0xffe9d0, 0x3a1210, 0.5));
    const keyLight = new THREE.DirectionalLight(0xfff0dc, 1.5);
    keyLight.position.set(-5, 11, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb27a, 0.7);
    rimLight.position.set(6, 4, -7);
    scene.add(rimLight);

    // Pedestal
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.1, 0.7, 96), new THREE.MeshStandardMaterial({ color: 0x5b1a22, roughness: 0.96 }));
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // Groups
    const groupT = new THREE.Group();
    const groupG = new THREE.Group();
    scene.add(groupT);
    groupT.add(groupG);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8ac45, metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x151010, roughness: 0.6 });

    const popVal = { val: 0 };
    const dragState = { isDragging: false, lx: 0, ly: 0 };

    threeRef.current = {
      renderer,
      scene,
      camera,
      groupG,
      groupT,
      pedestal,
      cord: cordMat,
      gold: goldMat,
      texCache: {},
      matCache: {},
      popVal,
      dragState,
      animId: 0
    };

    // Resize observer
    const handleResize = () => {
      if (!box) return;
      const w = box.clientWidth;
      const h = box.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(box);

    // Drag events
    const onPointerDown = (e: PointerEvent) => {
      dragState.isDragging = true;
      dragState.lx = e.clientX;
      dragState.ly = e.clientY;
      box.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState.isDragging) return;
      groupG.rotation.y += (e.clientX - dragState.lx) * 0.012;
      groupT.rotation.x = Math.max(-0.35, Math.min(0.6, groupT.rotation.x + (e.clientY - dragState.ly) * 0.004));
      dragState.lx = e.clientX;
      dragState.ly = e.clientY;
    };

    const onPointerUp = () => {
      dragState.isDragging = false;
    };

    box.addEventListener('pointerdown', onPointerDown);
    box.addEventListener('pointermove', onPointerMove);
    box.addEventListener('pointerup', onPointerUp);
    box.addEventListener('pointercancel', onPointerUp);

    const vel = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.0035;

    let startTime = performance.now();
    const loop = () => {
      const t = performance.now() - startTime;
      if (!dragState.isDragging) {
        groupG.rotation.y += vel;
      }
      popVal.val = Math.min(1, popVal.val + 0.045);
      const ease = 1 - Math.pow(1 - popVal.val, 3);
      groupG.scale.setScalar(0.82 + 0.18 * ease);
      groupT.position.y = Math.sin(t / 1100) * 0.04;

      renderer.render(scene, camera);
      threeRef.current!.animId = requestAnimationFrame(loop);
    };

    threeRef.current.animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(threeRef.current?.animId || 0);
      resizeObs.disconnect();
      box.removeEventListener('pointerdown', onPointerDown);
      box.removeEventListener('pointermove', onPointerMove);
      box.removeEventListener('pointerup', onPointerUp);
      box.removeEventListener('pointercancel', onPointerUp);
      if (renderer.domElement && box.contains(renderer.domElement)) {
        box.removeChild(renderer.domElement);
      }
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // Update 3D model whenever parameters change
  useEffect(() => {
    buildBracelet();
  }, [buildBracelet]);

  // Handlers
  const handleRandomize = () => {
    const keys = Object.keys(ST).filter((x) => x !== 'none');
    const randomMain = keys[Math.floor(Math.random() * keys.length)];
    let randomAcc = keys[Math.floor(Math.random() * keys.length)];
    while (randomAcc === randomMain) {
      randomAcc = keys[Math.floor(Math.random() * keys.length)];
    }
    setMainStone(randomMain);
    setAccStone(randomAcc);
    setMenh('');
  };

  const handleReset = () => {
    setWrist(DEF.wrist);
    setD(DEF.d);
    setMainStone(DEF.main);
    setAccStone(DEF.acc);
    setSelectedCharms(DEF.charms);
    setMenh(DEF.menh);
  };

  const handleSelectMenh = (mKey: string) => {
    const pair = MENH[mKey];
    if (pair) {
      setMainStone(pair[0]);
      setAccStone(pair[1]);
      setMenh(mKey);
    }
  };

  const handleToggleCharm = (cKey: string) => {
    if (selectedCharms.includes(cKey)) {
      setSelectedCharms(selectedCharms.filter((x) => x !== cKey));
    } else if (selectedCharms.length < 3) {
      setSelectedCharms([...selectedCharms, cKey]);
    } else {
      triggerToast('Chọn tối đa 3 charm');
    }
  };

  const handleAddToCartClick = () => {
    triggerToast('Đã thêm vòng tay thiết kế vào giỏ hàng');
    if (onAddToCart) {
      const customItem = {
        id: `custom-${Date.now()}`,
        productId: 'vong-tay-thiet-ke-3d',
        productName: `Vòng Tay 3D - ${ST[mainStone]?.n || 'Đá phong thủy'}${accStone !== 'none' ? ` & ${ST[accStone]?.n}` : ''}`,
        unitPrice: totalPrice,
        quantity: 1,
        wristSizeMm: wrist * 10,
        beadSizeMm: d,
        imageUrl: '/images/products/vong-tay-luc-phi-thuy-phat-thu/thumbnail.webp',
        customSnapshot: {
          mainStone: ST[mainStone]?.n,
          secondaryStone: accStone !== 'none' ? ST[accStone]?.n : 'Không dùng',
          charms: selectedCharms.map((k) => CH[k]?.n).filter(Boolean).join(', ') || 'Không charm',
          cordType: 'elastic',
          wristCm: wrist,
          beadMm: d,
          beadCount,
          menh: menh || 'Tự chọn',
          breakdown: priceLines
        }
      };
      onAddToCart(customItem);
    }
  };

  // SVGs for Charms
  const CHARM_ICONS: Record<string, React.ReactNode> = {
    coin: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <radialGradient id="chm-coin" cx=".35" cy=".3" r=".85">
            <stop offset="0" stopColor="#fff0b8" />
            <stop offset=".55" stopColor="#d8ac45" />
            <stop offset="1" stopColor="#7a5518" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="9" r="5" fill="none" stroke="#d8ac45" strokeWidth="2.5" />
        <circle cx="32" cy="37" r="22" fill="url(#chm-coin)" />
        <circle cx="32" cy="37" r="18" fill="none" stroke="#7a5518" strokeOpacity=".55" strokeWidth="1.5" />
        <rect x="26" y="31" width="12" height="12" fill="#2a1608" stroke="#f0d48c" strokeWidth="1" />
        <path d="M18 28a17 17 0 0 1 12-9" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    hulu: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <radialGradient id="chm-hulu" cx=".35" cy=".3" r=".85">
            <stop offset="0" stopColor="#8fe0b4" />
            <stop offset=".5" stopColor="#23885a" />
            <stop offset="1" stopColor="#0b3a26" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="7" r="4" fill="none" stroke="#d8ac45" strokeWidth="2.2" />
        <circle cx="32" cy="43" r="17" fill="url(#chm-hulu)" />
        <circle cx="32" cy="22" r="11" fill="url(#chm-hulu)" />
        <ellipse cx="32" cy="31" rx="9" ry="2.6" fill="#d8ac45" />
        <ellipse cx="26" cy="19" rx="3" ry="2" fill="#fff" fillOpacity=".5" />
        <ellipse cx="24" cy="39" rx="4" ry="3" fill="#fff" fillOpacity=".4" />
      </svg>
    ),
    drop: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <radialGradient id="chm-drop" cx=".35" cy=".4" r=".85">
            <stop offset="0" stopColor="#d9c0f5" />
            <stop offset=".5" stopColor="#8d5fd0" />
            <stop offset="1" stopColor="#3d1f70" />
          </radialGradient>
        </defs>
        <path d="M32 9C32 9 13 32 13 43a19 19 0 0 0 38 0C51 32 32 9 32 9Z" fill="url(#chm-drop)" />
        <ellipse cx="24" cy="42" rx="3.5" ry="9" fill="#fff" fillOpacity=".35" transform="rotate(12 24 42)" />
        <circle cx="32" cy="8" r="5" fill="none" stroke="#d8ac45" strokeWidth="2.5" />
      </svg>
    ),
    ring: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <linearGradient id="chm-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fde4ec" />
            <stop offset=".5" stopColor="#e59ab0" />
            <stop offset="1" stopColor="#a8546c" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="9" r="5" fill="none" stroke="#d8ac45" strokeWidth="2.5" />
        <circle cx="32" cy="38" r="18" fill="none" stroke="url(#chm-ring)" strokeWidth="11" />
        <circle cx="32" cy="38" r="21" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="22 110" strokeDashoffset="-8" />
      </svg>
    ),
    lotus: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <radialGradient id="chm-lotus" cx=".5" cy="1" r="1">
            <stop offset="0" stopColor="#fff3f7" />
            <stop offset=".6" stopColor="#f6adc6" />
            <stop offset="1" stopColor="#d9648f" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="8" r="4.5" fill="none" stroke="#d8ac45" strokeWidth="2.3" />
        <g fill="url(#chm-lotus)" stroke="#c95a84" strokeWidth=".8" transform="translate(32 46)">
          <ellipse cx="0" cy="-14" rx="7" ry="16" transform="rotate(-66)" />
          <ellipse cx="0" cy="-14" rx="7" ry="16" transform="rotate(66)" />
          <ellipse cx="0" cy="-14" rx="7.5" ry="17" transform="rotate(-34)" />
          <ellipse cx="0" cy="-14" rx="7.5" ry="17" transform="rotate(34)" />
          <ellipse cx="0" cy="-15" rx="7.5" ry="18" />
        </g>
        <circle cx="32" cy="45" r="2.6" fill="#d8ac45" />
      </svg>
    ),
    vn: (
      <svg viewBox="0 0 64 64" className="w-10 h-10 flex-none">
        <defs>
          <radialGradient id="chm-vn" cx=".35" cy=".3" r=".9">
            <stop offset="0" stopColor="#ff5a6e" />
            <stop offset=".55" stopColor="#c8102e" />
            <stop offset="1" stopColor="#7d0a1c" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="8" r="4.5" fill="none" stroke="#d8ac45" strokeWidth="2.3" />
        <circle cx="32" cy="38" r="22" fill="url(#chm-vn)" stroke="#d8ac45" strokeWidth="2.5" />
        <polygon points="32,24 35.06,32.79 44.36,32.98 36.95,38.61 39.64,47.52 32,42.2 24.36,47.52 27.05,38.61 19.64,32.98 28.94,32.79" fill="#ffd84a" transform="translate(0 1)" />
      </svg>
    )
  };

  return (
    <div className="b3d-container">
      <style jsx global>{`
        :root {
          --b3d-bg: #f4efe8;
          --b3d-card: #fffcf8;
          --b3d-ink: #2b1a18;
          --b3d-mut: #7b6b63;
          --b3d-line: #e5d9ca;
          --b3d-wine: #3a1214;
          --b3d-gold: #c8a04a;
          --b3d-gold2: #e6cb86;
          --b3d-sel: #3a1214;
          --b3d-selt: #f3dfae;
        }
        .b3d-container {
          max-width: 1020px;
          margin: 0 auto;
          width: 100%;
          min-width: 0;
          overflow: hidden;
          color: var(--b3d-ink);
          font-family: "Times New Roman", Times, serif;
          line-height: 1.55;
        }
        .b3d-title {
          font-family: "Times New Roman", Times, serif;
          font-size: clamp(26px, 3.8vw, 38px);
          margin: 0 0 6px;
          letter-spacing: -0.01em;
          line-height: 1.15;
          color: var(--b3d-ink);
        }
        .b3d-lead {
          color: var(--b3d-mut);
          max-width: 60ch;
          margin: 0 0 22px;
          font-size: 16px;
        }
        .b3d-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          gap: 18px;
          align-items: start;
          width: 100%;
        }
        .b3d-grid > section {
          min-width: 0;
          width: 100%;
        }
        .b3d-stagewrap {
          border-radius: 14px;
          overflow: hidden;
          background: #140807;
          box-shadow: 0 16px 36px -16px rgba(40, 10, 10, 0.5);
          position: relative;
        }
        .b3d-stage {
          height: min(44vh, 390px);
          min-height: 280px;
          background: radial-gradient(ellipse at 50% 38%, #6b2a2c 0%, #32100f 48%, #120706 100%);
          cursor: grab;
          touch-action: pan-y;
          position: relative;
        }
        .b3d-stage:active {
          cursor: grabbing;
        }
        .b3d-stage canvas {
          display: block;
          width: 100%;
          height: 100%;
        }
        .b3d-badge {
          position: absolute;
          top: 10px;
          left: 12px;
          color: #f3dfae;
          font-size: 12.5px;
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(20, 8, 8, 0.6);
          padding: 6px 11px;
          border-radius: 99px;
          backdrop-filter: blur(6px);
          z-index: 2;
          pointer-events: none;
        }
        .b3d-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #35d08a;
          box-shadow: 0 0 0 3px rgba(53, 208, 138, 0.2);
        }
        .b3d-hint {
          position: absolute;
          right: 12px;
          top: 10px;
          color: #e6cb86;
          font-size: 12.5px;
          font-style: italic;
          background: rgba(20, 8, 8, 0.6);
          padding: 6px 11px;
          border-radius: 99px;
          z-index: 2;
          pointer-events: none;
        }
        .b3d-specs {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          background: #1d0d0c;
          border-top: 1px solid #4a2523;
        }
        .b3d-specs div {
          padding: 9px 12px;
          color: #c9b49b;
          font-size: 12.5px;
        }
        .b3d-specs div + div {
          border-left: 1px solid #4a2523;
        }
        .b3d-specs b {
          display: block;
          font-family: "Times New Roman", Times, serif;
          font-size: 17.5px;
          font-weight: 700;
          color: #f3dfae;
        }
        .b3d-panel {
          background: var(--b3d-card);
          border: 1px solid var(--b3d-line);
          border-radius: 14px;
          padding: 18px;
        }
        .b3d-panel h2 {
          font-family: "Times New Roman", Times, serif;
          font-size: 20px;
          font-weight: 700;
          margin: 0 0 14px;
          color: var(--b3d-ink);
        }
        .b3d-row {
          margin-bottom: 16px;
        }
        .b3d-lab {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 8px;
          font-family: "Times New Roman", Times, serif;
        }
        .b3d-lab-title {
          font-family: "Times New Roman", Times, serif;
          font-size: 15px;
          font-weight: 600;
          color: var(--b3d-ink);
        }
        .b3d-lab-val {
          font-family: "Times New Roman", Times, serif;
          font-size: 19px;
          font-weight: 700;
          color: var(--b3d-ink);
        }
        .b3d-slider {
          width: 100%;
          appearance: none;
          height: 6px;
          border-radius: 99px;
          outline: none;
          background: linear-gradient(90deg, var(--b3d-gold) var(--p, 33%), var(--b3d-line) var(--p, 33%));
        }
        .b3d-slider::-webkit-slider-thumb {
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fff3cf, var(--b3d-gold));
          border: 2px solid #fff;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
          cursor: pointer;
        }
        .b3d-slider::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: var(--b3d-gold);
          border: 2px solid #fff;
          cursor: pointer;
        }
        .b3d-ticks {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          color: var(--b3d-mut);
          margin-top: 8px;
        }
        .b3d-seg {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
        }
        .b3d-seg button,
        .b3d-chips button {
          font: inherit;
          font-size: 14px;
          cursor: pointer;
          border: 1px solid var(--b3d-line);
          background: transparent;
          color: var(--b3d-ink);
          border-radius: 10px;
          padding: 9px 0;
          transition: 0.2s;
        }
        .b3d-seg button.on,
        .b3d-chips button.on {
          background: var(--b3d-sel);
          color: var(--b3d-selt);
          border-color: var(--b3d-sel);
        }
        .b3d-seg button:hover:not(.on),
        .b3d-chips button:hover:not(.on) {
          border-color: var(--b3d-gold);
        }
        .b3d-sw {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .b3d-sw button {
          font: inherit;
          font-size: 13px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--b3d-line);
          background: transparent;
          color: var(--b3d-ink);
          border-radius: 12px;
          padding: 8px 10px;
          text-align: left;
          transition: 0.2s;
        }
        .b3d-sw button.on {
          border-color: var(--b3d-gold);
          box-shadow: 0 0 0 2px var(--b3d-gold) inset;
        }
        .b3d-sw i {
          flex: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          box-shadow: inset -3px -4px 6px rgba(0, 0, 0, 0.35), inset 3px 3px 5px rgba(255, 255, 255, 0.4);
        }
        .b3d-chm {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
        }
        .b3d-chm button {
          font: inherit;
          font-size: 13px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 9px;
          border: 1px solid var(--b3d-line);
          background: transparent;
          color: var(--b3d-ink);
          border-radius: 12px;
          padding: 8px 10px;
          text-align: left;
          line-height: 1.25;
          transition: 0.2s;
        }
        .b3d-chm button.on {
          border-color: var(--b3d-gold);
          box-shadow: 0 0 0 2px var(--b3d-gold) inset;
        }
        .b3d-chm svg {
          filter: drop-shadow(0 5px 4px rgba(60, 30, 10, 0.35));
          transition: transform 0.25s;
        }
        .b3d-chm button:hover svg,
        .b3d-chm button.on svg {
          transform: translateY(-3px) scale(1.06);
        }
        .b3d-chm small {
          color: var(--b3d-mut);
          font-size: 12px;
          display: block;
        }
        .b3d-chips {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        .b3d-chips button {
          padding: 6px 12px;
          font-size: 13px;
          border-radius: 99px;
        }
        .b3d-sum {
          border-top: 1px dashed var(--b3d-line);
          padding-top: 16px;
          font-size: 13.5px;
        }
        .b3d-sum p {
          display: flex;
          justify-content: space-between;
          margin: 0 0 6px;
          color: var(--b3d-mut);
        }
        .b3d-total {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin: 12px 0 14px;
        }
        .b3d-total b {
          font-family: "Times New Roman", Times, serif;
          font-size: 24px;
          font-weight: 700;
          color: var(--b3d-ink);
        }
        .b3d-cta {
          width: 100%;
          font-family: "Times New Roman", Times, serif;
          font-size: 16px;
          font-weight: 700;
          border: 0;
          border-radius: 12px;
          padding: 14px;
          cursor: pointer;
          color: #2a1011;
          background: linear-gradient(135deg, #f0d48c, #c8a04a);
          box-shadow: 0 10px 24px -10px rgba(200, 160, 74, 0.8);
          transition: transform 0.15s, box-shadow 0.15s;
        }
        .b3d-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 28px -10px rgba(200, 160, 74, 0.9);
        }
        .b3d-cta:active {
          transform: none;
        }
        .b3d-sub {
          display: flex;
          gap: 8px;
          margin-top: 10px;
        }
        .b3d-sub button {
          flex: 1;
          font: inherit;
          font-size: 15px;
          padding: 11px;
          border-radius: 10px;
          border: 1px solid var(--b3d-line);
          background: transparent;
          color: var(--b3d-ink);
          cursor: pointer;
          transition: 0.15s;
        }
        .b3d-sub button:hover {
          border-color: var(--b3d-gold);
        }
        .b3d-toast {
          position: fixed;
          left: 50%;
          bottom: calc(24px + env(safe-area-inset-bottom, 0px));
          transform: translate(-50%, 40px);
          opacity: 0;
          background: var(--b3d-wine);
          color: #f3dfae;
          padding: 12px 20px;
          border-radius: 99px;
          transition: 0.3s;
          z-index: 9999;
          font-size: 15px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
          pointer-events: none;
        }
        .b3d-toast.show {
          transform: translate(-50%, 0);
          opacity: 1;
        }
        @media (max-width: 900px) {
          .b3d-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .b3d-panel {
            padding: 14px;
          }
          .b3d-hint {
            display: none;
          }
          .b3d-sw {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .b3d-chm {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .b3d-sw button,
          .b3d-chm button {
            min-width: 0;
            padding: 7px 8px;
            font-size: 12px;
          }
        }
      `}</style>

      <h1 className="b3d-title">Tự thiết kế vòng tay 3D</h1>
      <p className="b3d-lead">Chọn đá, chọn charm, xoay 360° và xem giá minh bạch từng hạt. Vòng của bạn được mô phỏng đúng kích thước cổ tay.</p>

      <div className="b3d-grid">
        {/* Left Section: 3D Stage & Specs */}
        <section>
          <div className="b3d-stagewrap">
            <div ref={stageRef} className="b3d-stage" id="stage" />
            <div className="b3d-badge">
              <span className="b3d-dot" />
              <span>
                Mô phỏng chu vi cổ tay: {wrist} cm ({beadCount} hạt {d} mm)
              </span>
            </div>
            <div className="b3d-hint">Kéo để xoay</div>
            <div className="b3d-specs">
              <div>
                <b>{beadCount}</b>hạt đá
              </div>
              <div>
                <b>{d} mm</b>đường kính hạt
              </div>
              <div>
                <b>{circumferenceCm} cm</b>chu vi vòng
              </div>
            </div>
          </div>
        </section>

        {/* Right Section: Configuration Panel */}
        <section className="b3d-panel">
          <h2>Tùy chỉnh thiết kế</h2>

          {/* Wrist size */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Chu vi cổ tay</span>
              <span className="b3d-lab-val">{wrist} cm</span>
            </div>
            <input
              type="range"
              min="14"
              max="20"
              step="0.5"
              value={wrist}
              className="b3d-slider"
              style={{ '--p': `${((wrist - 14) / 6) * 100}%` } as React.CSSProperties}
              onChange={(e) => setWrist(Number(e.target.value))}
              aria-label="Chu vi cổ tay"
            />
            <div className="b3d-ticks">
              <span>14 cm</span>
              <span>17 cm</span>
              <span>20 cm</span>
            </div>
          </div>

          {/* Bead size */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Đường kính hạt đá</span>
            </div>
            <div className="b3d-seg">
              {[6, 8, 10, 12].map((val) => (
                <button key={val} type="button" className={d === val ? 'on' : ''} onClick={() => setD(val)}>
                  {val} mm
                </button>
              ))}
            </div>
          </div>

          {/* Primary stone */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Đá chủ đạo</span>
            </div>
            <div className="b3d-sw">
              {Object.keys(ST)
                .filter((k) => k !== 'none')
                .map((k) => {
                  const s = ST[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      className={mainStone === k ? 'on' : ''}
                      onClick={() => {
                        setMainStone(k);
                        setMenh('');
                      }}
                    >
                      <i style={{ background: `radial-gradient(circle at 35% 30%, ${s.c1}, ${s.c2})` }} />
                      <span>{s.n}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Secondary stone */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Đá phụ (cứ 5 hạt xen 1 hạt)</span>
            </div>
            <div className="b3d-sw">
              {Object.keys(ST).map((k) => {
                const s = ST[k];
                return (
                  <button
                    key={k}
                    type="button"
                    className={accStone === k ? 'on' : ''}
                    onClick={() => {
                      setAccStone(k);
                      setMenh('');
                    }}
                  >
                    <i style={{ background: `radial-gradient(circle at 35% 30%, ${s.c1}, ${s.c2})` }} />
                    <span>{s.n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feng Shui recommendation */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Gợi ý theo mệnh</span>
            </div>
            <div className="b3d-chips">
              {Object.keys(MENH).map((mKey) => (
                <button key={mKey} type="button" className={menh === mKey ? 'on' : ''} onClick={() => handleSelectMenh(mKey)}>
                  {mKey}
                </button>
              ))}
            </div>
          </div>

          {/* Charms */}
          <div className="b3d-row">
            <div className="b3d-lab">
              <span className="b3d-lab-title">Charm (chọn tối đa 3)</span>
            </div>
            <div className="b3d-chm">
              {Object.keys(CH).map((k) => {
                const charm = CH[k];
                const isSelected = selectedCharms.includes(k);
                return (
                  <button key={k} type="button" className={isSelected ? 'on' : ''} onClick={() => handleToggleCharm(k)}>
                    {CHARM_ICONS[k]}
                    <span>
                      {charm.n}
                      <small>{vnd(charm.p)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="b3d-sum">
            {priceLines.map(([name, price], idx) => (
              <p key={idx}>
                <span>{name}</span>
                <span>{vnd(price)}</span>
              </p>
            ))}
          </div>

          {/* Total Price */}
          <div className="b3d-total">
            <span>Tạm tính</span>
            <b>{vnd(totalPrice)}</b>
          </div>

          {/* CTA Button */}
          <button type="button" className="b3d-cta" onClick={handleAddToCartClick}>
            Thêm vào giỏ hàng
          </button>

          {/* Action Sub-buttons */}
          <div className="b3d-sub">
            <button type="button" onClick={handleRandomize}>
              Phối ngẫu nhiên
            </button>
            <button type="button" onClick={handleReset}>
              Đặt lại
            </button>
          </div>
        </section>
      </div>

      {/* Floating Toast Notification */}
      <div className={`b3d-toast ${showToast ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  );
};
