import * as THREE from './three.module.min.js';

/* ─────────────────────────────────────────────────────────────
   자이언트플라워 미수꽃 — 3D hero
   절차적으로 만든 겹꽃(거베라) + 꽃봉오리 + 나비 + 꽃가루
   ───────────────────────────────────────────────────────────── */

const canvas = document.getElementById('flower-canvas');
const stage = document.getElementById('heroStage');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 920px)').matches;
const isSmall = window.matchMedia('(max-width: 640px)').matches;

function useFallback() {
  if (!stage) return;
  window.__sssu3d = 'fallback';
  stage.classList.add('no-webgl');
  const host = document.getElementById('cssFlower');
  if (host && !host.dataset.built) {
    host.dataset.built = '1';
    const n = 16;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'css-petal';
      const a = (i / n) * 360;
      const outer = i % 2 === 1;
      d.style.transform =
        'rotate(' + a + 'deg) rotateX(' + (outer ? 62 : 24) + 'deg) translateY(-' +
        (outer ? 34 : 22) + '%) scale(' + (outer ? 0.86 : 1) + ')';
      d.style.opacity = outer ? '0.92' : '1';
      d.style.filter = outer ? 'brightness(1.08)' : 'none';
      host.appendChild(d);
    }
  }
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isSmall,
    powerPreference: 'high-performance'
  });
  if (!renderer.getContext()) useFallback();
} catch (e) {
  renderer = null;
  useFallback();
}

if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.15, 9.4);

  /* lights — 따뜻한 창가 느낌 */
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x2b231c, 1.15);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff2dc, 3.1);
  key.position.set(3.2, 5.2, 6.4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffd9a0, 1.5);
  rim.position.set(-5.4, 1.4, 2.2);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xb6394d, 0.85);
  fill.position.set(-2.4, -4.2, 4.2);
  scene.add(fill);

  const glow = new THREE.PointLight(0xe5a93c, 12, 14, 2);
  glow.position.set(-1.6, 3.4, 3.2);
  scene.add(glow);

  /* ── textures ── */
  function petalTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 128, 256);
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(120,105,95,0.22)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 256);
    g.strokeStyle = 'rgba(110,60,45,0.16)';
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const x = 6 + u * 116;
      g.lineWidth = i % 2 ? 0.7 : 1.1;
      g.beginPath();
      g.moveTo(64, 252);
      g.quadraticCurveTo(64 + (x - 64) * 0.35, 150, x, 8);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  function dotTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,244,214,1)');
    grd.addColorStop(0.35, 'rgba(255,232,180,0.75)');
    grd.addColorStop(1, 'rgba(255,232,180,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const petalMap = petalTexture();
  const dotMap = dotTexture();

  /* ── petal geometry ── */
  function makePetalGeometry() {
    const segU = 8, segV = 20, len = 1, halfW = 0.33;
    const pos = [], uv = [], col = [], idx = [];
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      const t = 1 - Math.pow(1 - v, 1.45);
      const s = Math.sin(Math.PI * Math.pow(t, 0.62));
      let w = halfW * (0.10 + 0.90 * Math.pow(s, 0.5));
      if (t > 0.9) {
        const k = (t - 0.9) / 0.1;
        w *= Math.sqrt(Math.max(0, 1 - k * k));
      }
      for (let i = 0; i <= segU; i++) {
        const u = (i / segU) * 2 - 1;
        const x = u * w + 0.04 * t * t;
        const y = t * len;
        const cup = -0.13 * u * u * (0.4 + 0.6 * t);
        const bend = 0.22 * Math.pow(t, 2.2);
        const ruffle = 0.016 * Math.sin(u * Math.PI * 3) * Math.pow(t, 3);
        pos.push(x, y, cup + bend + ruffle);
        uv.push(i / segU, v);
        const shade = (0.47 + 0.53 * Math.pow(t, 0.75)) * (0.88 + 0.12 * (1 - u * u));
        col.push(shade, shade, shade);
      }
    }
    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * (segU + 1) + i;
        const b = a + 1;
        const c = a + segU + 1;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  const petalGeo = makePetalGeometry();

  /* ── flower ── */
  const flower = new THREE.Group();
  flower.position.set(0, 0.55, 0);
  flower.rotation.set(-0.13, 0, 0);
  scene.add(flower);

  const rings = isSmall
    ? [
        { count: 9, radius: 0.28, len: 0.56, tilt: 28, z: 0.36, color: '#6d1424', offset: 0.18 },
        { count: 11, radius: 0.46, len: 0.68, tilt: 17, z: 0.24, color: '#7b1929', offset: 0.0 },
        { count: 13, radius: 0.64, len: 0.80, tilt: 7, z: 0.10, color: '#8a1f30', offset: 0.24 },
        { count: 15, radius: 0.82, len: 0.90, tilt: -3, z: -0.02, color: '#982234', offset: 0.08 },
        { count: 16, radius: 0.98, len: 0.98, tilt: -13, z: -0.16, color: '#a62639', offset: 0.32 }
      ]
    : [
        { count: 12, radius: 0.30, len: 0.58, tilt: 28, z: 0.38, color: '#6d1424', offset: 0.18 },
        { count: 14, radius: 0.50, len: 0.70, tilt: 17, z: 0.26, color: '#7b1929', offset: 0.0 },
        { count: 16, radius: 0.70, len: 0.82, tilt: 7, z: 0.12, color: '#8a1f30', offset: 0.22 },
        { count: 18, radius: 0.88, len: 0.92, tilt: -3, z: -0.02, color: '#982234', offset: 0.06 },
        { count: 20, radius: 1.02, len: 1.0, tilt: -13, z: -0.16, color: '#a62639', offset: 0.3 }
      ];

  const petals = [];
  const startAt = performance.now() / 1000;

  rings.forEach((ring, ri) => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ring.color),
      map: petalMap,
      vertexColors: true,
      roughness: 0.63,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < ring.count; i++) {
      const outer = new THREE.Object3D();
      outer.rotation.z = (i / ring.count) * Math.PI * 2 + ring.offset;
      const inner = new THREE.Object3D();
      inner.position.set(0, ring.radius, ring.z);
      inner.rotation.x = 1.42;
      const mesh = new THREE.Mesh(petalGeo, mat);
      const varied = ring.len * (0.95 + Math.random() * 0.1);
      mesh.scale.setScalar(varied * 0.6);
      mesh.rotation.z = (Math.random() - 0.5) * 0.09;
      inner.position.z += (Math.random() - 0.5) * 0.035;
      inner.add(mesh);
      outer.add(inner);
      flower.add(outer);
      petals.push({
        inner,
        mesh,
        closed: 1.42,
        target: ring.tilt * Math.PI / 180 + (Math.random() - 0.5) * 0.05,
        scale: varied,
        delay: 0.28 + ri * 0.05 + (i / ring.count) * 0.16,
        phase: Math.random() * Math.PI * 2,
        jitter: (Math.random() - 0.5) * 0.03
      });
    }
  });

  /* green sepals behind the head */
  {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#33513f'),
      map: petalMap,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 9; i++) {
      const outer = new THREE.Object3D();
      outer.rotation.z = (i / 9) * Math.PI * 2 + 0.2;
      const inner = new THREE.Object3D();
      inner.position.set(0, 0.42, -0.2);
      inner.rotation.x = -0.55;
      const mesh = new THREE.Mesh(petalGeo, mat);
      mesh.scale.set(0.42, 0.55, 0.42);
      inner.add(mesh);
      outer.add(inner);
      flower.add(outer);
    }
  }

  /* seed head */
  const head = new THREE.Group();
  head.position.set(0, 0, 0.42);
  const headCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 30, 20),
    new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.92, metalness: 0.02 })
  );
  headCore.scale.set(1, 1, 0.55);
  head.add(headCore);

  const florets = isSmall ? 150 : 260;
  const floretGeo = new THREE.IcosahedronGeometry(0.026, 0);
  const floretMesh = new THREE.InstancedMesh(
    floretGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05, vertexColors: false }),
    florets
  );
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < florets; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.41;
    const zz = Math.sqrt(Math.max(0, 1 - (r / 0.44) * (r / 0.44))) * 0.24;
    dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, zz);
    dummy.scale.setScalar(0.6 + Math.random() * 0.9);
    dummy.updateMatrix();
    floretMesh.setMatrixAt(i, dummy.matrix);
    const v = 0.35 + Math.random() * 0.65;
    tint.setRGB(0.36 * v + 0.06, 0.25 * v + 0.04, 0.16 * v + 0.02);
    floretMesh.setColorAt(i, tint);
  }
  floretMesh.instanceMatrix.needsUpdate = true;
  if (floretMesh.instanceColor) floretMesh.instanceColor.needsUpdate = true;
  head.add(floretMesh);
  flower.add(head);

  /* stem + leaves */
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.22),
    new THREE.Vector3(-0.06, -0.75, -0.34),
    new THREE.Vector3(0.14, -1.8, -0.55),
    new THREE.Vector3(-0.16, -2.85, -0.72),
    new THREE.Vector3(0.08, -3.7, -0.8)
  ]);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3d5c46, roughness: 0.85, metalness: 0 });
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 32, 0.05, 7, false), stemMat);
  flower.add(stem);

  function leaf(x, y, z, rz, s) {
    const m = new THREE.Mesh(
      petalGeo,
      new THREE.MeshStandardMaterial({ color: 0x3f6049, roughness: 0.8, side: THREE.DoubleSide, map: petalMap, vertexColors: true })
    );
    m.position.set(x, y, z);
    m.rotation.set(0.2, 0, rz);
    m.scale.set(s * 0.5, s, s * 0.5);
    flower.add(m);
  }
  leaf(-0.12, -1.35, -0.42, 2.5, 0.78);
  leaf(0.2, -2.05, -0.55, 0.75, 0.62);

  /* bud */
  const bud = new THREE.Group();
  bud.position.set(-1.78, -1.28, -0.55);
  const budPetalMat = new THREE.MeshStandardMaterial({
    color: 0x8a1c2d, map: petalMap, vertexColors: true, roughness: 0.66, side: THREE.DoubleSide
  });
  for (let i = 0; i < 7; i++) {
    const o = new THREE.Object3D();
    o.rotation.z = (i / 7) * Math.PI * 2;
    const inn = new THREE.Object3D();
    inn.position.set(0, 0.07, 0);
    inn.rotation.x = 1.3;
    const m = new THREE.Mesh(petalGeo, budPetalMat);
    m.scale.set(0.26, 0.42, 0.26);
    inn.add(m);
    o.add(inn);
    bud.add(o);
  }
  const calyx = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.42, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x3d5c46, roughness: 0.85, side: THREE.DoubleSide })
  );
  calyx.position.set(0, -0.16, 0);
  calyx.rotation.x = Math.PI;
  bud.add(calyx);
  const budStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.032, 1.05, 6),
    stemMat
  );
  budStem.position.set(0.04, -0.72, 0);
  budStem.rotation.z = 0.08;
  bud.add(budStem);
  flower.add(bud);

  /* pollen */
  const pollenCount = isSmall ? 90 : 190;
  const pollenPos = new Float32Array(pollenCount * 3);
  const pollenSeed = [];
  for (let i = 0; i < pollenCount; i++) {
    pollenPos[i * 3] = (Math.random() - 0.5) * 7.4;
    pollenPos[i * 3 + 1] = -2.6 + Math.random() * 5.6;
    pollenPos[i * 3 + 2] = -1.4 + Math.random() * 3.2;
    pollenSeed.push({ speed: 0.06 + Math.random() * 0.12, drift: Math.random() * Math.PI * 2 });
  }
  const pollenGeo = new THREE.BufferGeometry();
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollen = new THREE.Points(pollenGeo, new THREE.PointsMaterial({
    size: 0.055,
    map: dotMap,
    color: 0xffe1a8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  }));
  scene.add(pollen);

  /* butterflies */
  function wingGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0, 0.04);
    s.bezierCurveTo(0.16, 0.46, 0.55, 0.6, 0.7, 0.34);
    s.bezierCurveTo(0.8, 0.16, 0.66, 0.02, 0.44, -0.02);
    s.bezierCurveTo(0.6, -0.1, 0.56, -0.36, 0.32, -0.4);
    s.bezierCurveTo(0.14, -0.42, 0.05, -0.2, 0, -0.06);
    s.lineTo(0, 0.04);
    return new THREE.ShapeGeometry(s, 18);
  }
  const wingGeo = wingGeometry();

  function butterfly(color, size) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: 0.5,
      metalness: 0.06,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(color).multiplyScalar(0.12)
    });
    const left = new THREE.Group();
    const right = new THREE.Group();
    const wl = new THREE.Mesh(wingGeo, mat);
    const wr = new THREE.Mesh(wingGeo, mat);
    wr.scale.x = -1;
    left.add(wl);
    right.add(wr);
    g.add(left, right);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.012, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x2c2418, roughness: 0.7 })
    );
    g.add(body);
    g.scale.setScalar(size);
    scene.add(g);
    return { group: g, left, right, phase: Math.random() * 6, t: Math.random() * 6, radius: 0.65, height: 0, speed: 0.26 + Math.random() * 0.08, center: new THREE.Vector3() };
  }

  const flies = [
    butterfly('#e6ad44', 0.5),
    butterfly('#cf7a82', 0.38)
  ];
  flies[0].center = new THREE.Vector3(2.35, 1.5, 0);
  flies[1].center = new THREE.Vector3(-2.45, -0.95, 0);

  /* ── camera fit ── */
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vFov = camera.fov * Math.PI / 180;
    const wantH = isSmall ? 6.9 : 6.15;
    let dist = (wantH / 2) / Math.tan(vFov / 2);
    const wantW = 5.0;
    const visibleW = wantH * camera.aspect;
    if (visibleW < wantW) dist = (wantW / camera.aspect / 2) / Math.tan(vFov / 2);
    camera.position.z = dist;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);

  /* ── interaction ── */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isMobile) {
    window.addEventListener('pointermove', e => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }
  let dragging = false;
  canvas.addEventListener('pointerdown', e => { dragging = true; });
  window.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') return;
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollP = 0;
  function onScroll() {
    scrollP = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.9)));
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── loop ── */
  let visible = true;
  if (window.IntersectionObserver) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(stage);
  }

  const clock = new THREE.Clock();
  let elapsed = 0;

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || document.hidden) return;
    elapsed += dt;
    const now = elapsed;

    /* bloom */
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const raw = (now - p.delay) / 1.55;
      const k = Math.max(0, Math.min(1, raw));
      const e = 1 - Math.pow(1 - k, 3);
      const idle = reduceMotion ? 0 : Math.sin(now * 0.65 + p.phase) * 0.014 * e;
      p.inner.rotation.x = p.closed + (p.target - p.closed) * e + idle + p.jitter * e;
      const s = (0.58 + 0.42 * e) * p.scale;
      p.mesh.scale.set(s, s, s);
    }

    /* pointer + scroll driven rotation */
    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;
    const sway = reduceMotion ? 0 : Math.sin(now * 0.42) * 0.012;
    flower.rotation.y = pointer.x * 0.42 + scrollP * 0.55 + sway;
    flower.rotation.x = -0.13 + pointer.y * 0.16;
    flower.rotation.z = Math.sin(now * 0.33) * 0.012;
    flower.position.y = 0.55 - scrollP * 0.5 + (reduceMotion ? 0 : Math.sin(now * 0.55) * 0.02);
    camera.position.x = pointer.x * 0.22;
    camera.position.y = 0.15 - pointer.y * 0.14;
    camera.lookAt(0, 0.15, 0);

    /* bud */
    bud.rotation.z = Math.sin(now * 0.5 + 1.2) * 0.05 - 0.08;
    bud.rotation.x = Math.sin(now * 0.4) * 0.05;

    /* pollen drift */
    const arr = pollenGeo.attributes.position.array;
    for (let i = 0; i < pollenCount; i++) {
      const s = pollenSeed[i];
      arr[i * 3 + 1] += s.speed * dt * (reduceMotion ? 0 : 1);
      arr[i * 3] += Math.sin(now * 0.4 + s.drift) * dt * 0.05;
      if (arr[i * 3 + 1] > 3.1) arr[i * 3 + 1] = -2.7;
    }
    pollenGeo.attributes.position.needsUpdate = true;

    /* butterflies */
    if (!reduceMotion) {
      flies.forEach(f => {
        f.t += dt * f.speed;
        const t = f.t;
        f.group.position.set(
          f.center.x + Math.sin(t) * f.radius,
          f.center.y + Math.sin(t * 2.1 + f.phase) * 0.42,
          0.55 + Math.cos(t * 1.7) * 0.4
        );
        f.group.rotation.z = Math.sin(t * 1.4) * 0.28;
        f.group.rotation.y = Math.cos(t) * 0.22;
        const flap = 0.14 + (Math.sin(now * 8 + f.phase) * 0.5 + 0.5) * 0.62;
        f.left.rotation.y = -flap;
        f.right.rotation.y = flap;
      });
    } else {
      flies.forEach(f => {
        f.group.position.set(f.center.x, f.center.y, 0.8);
      });
    }

    renderer.render(scene, camera);
  }

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    useFallback();
  });

  if (reduceMotion) {
    elapsed = 5;
  }
  window.__sssu3d = 'webgl';
  frame();
}
