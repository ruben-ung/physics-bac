// Scena din hero: un cilindru de sticlă cu piston și gaz. V și T variază defazat, deci gazul parcurge un ciclu;
// p se calculează din pV = νRT. Fiecare moleculă are viteza ei (distribuție Maxwell aproximată): cele lente sunt
// turcoaz, cele rapide chihlimbar, iar toate accelerează cu √T.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function softDot(size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.85)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

export function mount(canvas) {
  if (!canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { canvas.closest('.hero-stage')?.classList.add('no-gl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 1.1, 9.4); camera.lookAt(0, 0.1, 0);

  const R = 1.2, H = 3.3, BOTTOM = -1.55;
  const rig = new THREE.Group(); scene.add(rig);

  // Sticla: transmisie fizică, cu margini luminoase
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true), new THREE.MeshPhysicalMaterial({
    color: 0xeaf6f5, roughness: 0.12, metalness: 0, transmission: 1, thickness: 0.15, ior: 1.25, transparent: true, opacity: 0.32,
    side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.1,
  }));
  glass.position.y = BOTTOM + H / 2; rig.add(glass);
  const rim = new THREE.MeshStandardMaterial({ color: 0xe6e9eb, metalness: 1, roughness: 0.2 });
  for (const y of [BOTTOM, BOTTOM + H]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.028, 16, 128), rim); t.rotation.x = Math.PI / 2; t.position.y = y; rig.add(t); }

  // Inel de lumină în loc de bază grea; strălucirea crește cu temperatura
  const glowTex = softDot(128);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xf2a65a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = BOTTOM - 0.02; rig.add(glow);
  const heatRing = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, 0.03, 12, 128), new THREE.MeshBasicMaterial({ color: 0xffc58a }));
  heatRing.rotation.x = Math.PI / 2; heatRing.position.y = BOTTOM + 0.02; rig.add(heatRing);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(R * 1.75, 0.006, 8, 200), new THREE.MeshBasicMaterial({ color: 0x5ad1c8, transparent: true, opacity: 0.35 }));
  orbit.rotation.x = Math.PI / 2.25; orbit.position.y = BOTTOM + H * 0.42; rig.add(orbit);

  // Piston satinat cu garnitură turcoaz
  const metal = new THREE.MeshStandardMaterial({ color: 0xd5d9dc, metalness: 1, roughness: 0.32 });
  const piston = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.22, 96), metal);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(R * 0.965, 0.026, 12, 128), new THREE.MeshBasicMaterial({ color: 0x5ad1c8 }));
  seal.rotation.x = Math.PI / 2;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.4, 32), metal); rod.position.y = 1.3;
  piston.add(head, seal, rod); rig.add(piston);

  // Moleculele: puncte moi, cu culoare după viteza proprie
  const COUNT = 260, pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3), vel = [], spd = [];
  const cold = new THREE.Color(0x5ad1c8), hot = new THREE.Color(0xffb26b), tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * (R - 0.1);
    pos.set([Math.cos(a) * rr, BOTTOM + 0.1 + Math.random() * 1.4, Math.sin(a) * rr], i * 3);
    vel.push(new THREE.Vector3().randomDirection());
    const s = Math.min(2.2, Math.hypot(...[0, 0, 0].map(() => (Math.random() + Math.random() + Math.random() - 1.5))) * 0.9 + 0.25); // ~Maxwell
    spd.push(s);
    tmp.copy(cold).lerp(hot, Math.min(1, (s - 0.25) / 1.4)); col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dots = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.15, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  rig.add(dots);

  scene.add(new THREE.HemisphereLight(0xdfefff, 0x15100c, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(4, 6, 5); scene.add(key);
  const warm = new THREE.PointLight(0xf2a65a, 0, 7); warm.position.set(0, BOTTOM + 0.4, 0); rig.add(warm);

  const roT = document.getElementById('ro-t'), roP = document.getElementById('ro-p');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px = 0, py = 0, tx = 0, ty = 0, t = 0, last = performance.now(), raf = 0, visible = true, lastRo = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    const phase = t * 0.4;
    const v = 0.5 + 0.5 * Math.sin(phase);
    const T = 300 + 300 * (0.5 + 0.5 * Math.sin(phase + 1.1));
    const k = (T - 300) / 300, top = BOTTOM + 1.2 + v * 1.55;
    piston.position.y = top + 0.11;
    glow.material.opacity = 0.18 + k * 0.5; warm.intensity = 0.5 + k * 3.5;
    heatRing.material.color.setHSL(0.08, 1, 0.55 + k * 0.2);

    const base = 0.9 * Math.sqrt(T / 300);
    for (let i = 0; i < COUNT; i++) {
      const w = vel[i], j = i * 3, s = base * spd[i] * dt;
      let x = pos[j] + w.x * s, y = pos[j + 1] + w.y * s, z = pos[j + 2] + w.z * s;
      const rr = Math.hypot(x, z), lim = R - 0.08;
      if (rr > lim) { const nx = x / rr, nz = z / rr, d = w.x * nx + w.z * nz; if (d > 0) { w.x -= 2 * d * nx; w.z -= 2 * d * nz; } x = nx * lim; z = nz * lim; }
      if (y < BOTTOM + 0.07) { y = BOTTOM + 0.07; w.y = Math.abs(w.y); }
      if (y > top - 0.05) { y = top - 0.05; w.y = -Math.abs(w.y); }
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;

    px += (tx - px) * 0.04; py += (ty - py) * 0.04;
    rig.rotation.y = px * 0.3 + t * 0.05; rig.rotation.x = py * 0.1;
    rig.position.y = Math.sin(t * 0.6) * 0.06;
    orbit.rotation.z = t * 0.15;
    renderer.render(scene, camera);

    if (now - lastRo > 140) {
      lastRo = now;
      roT.textContent = Math.round(T); roP.textContent = ((T / 300) / (0.55 + v * 0.9)).toFixed(2).replace('.', ',');
    }
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 38 : 30; camera.updateProjectionMatrix();
    if (reduce) frame(performance.now());
  }
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const onMove = e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', onMove);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !reduce) { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  io.observe(canvas);
  frame(performance.now());

  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove);
    geo.dispose(); renderer.dispose(); pmrem.dispose();
  };
}
