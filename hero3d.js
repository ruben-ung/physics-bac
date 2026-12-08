// Scena din hero: un cilindru cu piston și molecule de gaz. V și T variază defazat,
// deci gazul parcurge un ciclu; p se calculează din pV = νRT. Culoarea moleculelor urmează T.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function mount(canvas) {
  if (!canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { canvas.closest('.hero-stage')?.classList.add('no-gl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 1.4, 9.2);
  camera.lookAt(0, 0.1, 0);

  const R = 1.25, H = 3.4, BOTTOM = -1.6;
  const rig = new THREE.Group(); scene.add(rig);

  // Sticla
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, H, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xcfe7ea, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }),
  );
  glass.position.y = BOTTOM + H / 2; rig.add(glass);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd8dde0, metalness: 1, roughness: 0.25 });
  for (const y of [BOTTOM, BOTTOM + H]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 12, 96), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = y; rig.add(ring);
  }

  // Bază și încălzitor
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.35, R * 1.45, 0.32, 64), new THREE.MeshStandardMaterial({ color: 0x1a1f22, metalness: 0.6, roughness: 0.45 }));
  base.position.y = BOTTOM - 0.17; rig.add(base);
  const heatMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xf2a65a, emissiveIntensity: 0.3, roughness: 0.6 });
  const heater = new THREE.Mesh(new THREE.TorusGeometry(R * 0.7, 0.05, 12, 80), heatMat);
  heater.rotation.x = Math.PI / 2; heater.position.y = BOTTOM + 0.02; rig.add(heater);

  // Piston și tijă
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: 1, roughness: 0.22 });
  const piston = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.26, 64), metal);
  const seal = new THREE.Mesh(new THREE.TorusGeometry(R * 0.96, 0.03, 10, 80), new THREE.MeshStandardMaterial({ color: 0x5ad1c8, emissive: 0x1b5a55, roughness: 0.4 }));
  seal.rotation.x = Math.PI / 2;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 24), metal);
  rod.position.y = 1.2;
  piston.add(head, seal, rod); rig.add(piston);

  // Moleculele
  const COUNT = 140;
  const mols = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }), COUNT);
  rig.add(mols);
  const pos = [], vel = [];
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * (R - 0.12);
    pos.push(new THREE.Vector3(Math.cos(a) * rr, BOTTOM + 0.1 + Math.random() * 1.5, Math.sin(a) * rr));
    vel.push(new THREE.Vector3().randomDirection());
  }

  scene.add(new THREE.HemisphereLight(0xffffff, 0x101418, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 5); scene.add(key);
  const warm = new THREE.PointLight(0xf2a65a, 0, 6); warm.position.set(0, BOTTOM + 0.3, 0); rig.add(warm);

  const cold = new THREE.Color(0x5ad1c8), hot = new THREE.Color(0xf2a65a), col = new THREE.Color(), m4 = new THREE.Matrix4();
  const roT = document.getElementById('ro-t'), roP = document.getElementById('ro-p');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px = 0, py = 0, tx = 0, ty = 0, t = 0, last = performance.now(), raf = 0, visible = true, lastRo = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    const phase = t * 0.45;
    const v = 0.5 + 0.5 * Math.sin(phase);              // volum normalizat
    const T = 300 + 300 * (0.5 + 0.5 * Math.sin(phase + 1.1)); // 300…600 K
    const top = BOTTOM + 1.25 + v * 1.55;                // fața de jos a pistonului
    piston.position.y = top + 0.13;
    const k = (T - 300) / 300;
    heatMat.emissiveIntensity = 0.25 + k * 2.2; warm.intensity = k * 3;
    col.copy(cold).lerp(hot, k); mols.material.color.copy(col);

    const speed = 1.1 * Math.sqrt(T / 300);              // v ∝ √T
    for (let i = 0; i < COUNT; i++) {
      const p = pos[i], w = vel[i];
      p.addScaledVector(w, speed * dt);
      const rr = Math.hypot(p.x, p.z), lim = R - 0.08;
      if (rr > lim) { const nx = p.x / rr, nz = p.z / rr, d = w.x * nx + w.z * nz; if (d > 0) { w.x -= 2 * d * nx; w.z -= 2 * d * nz; } p.x = nx * lim; p.z = nz * lim; }
      if (p.y < BOTTOM + 0.08) { p.y = BOTTOM + 0.08; w.y = Math.abs(w.y); }
      if (p.y > top - 0.06) { p.y = top - 0.06; w.y = -Math.abs(w.y); }
      mols.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    }
    mols.instanceMatrix.needsUpdate = true;

    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    rig.rotation.y = px * 0.35 + t * 0.06; rig.rotation.x = py * 0.12;
    renderer.render(scene, camera);

    if (now - lastRo > 120) { // cifrele se schimbă rar, ca să rămână lizibile
      lastRo = now;
      const p = (T / 300) / (0.55 + v * 0.9);
      roT.textContent = Math.round(T); roP.textContent = p.toFixed(2).replace('.', ',');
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
    renderer.dispose(); pmrem.dispose();
  };
}
