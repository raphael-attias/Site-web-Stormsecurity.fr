// Stormsecurity : hero 3D + interactions

document.getElementById('year').textContent = new Date().getFullYear();

// --- Mobile menu ---
const burger = document.getElementById('navBurger');
const navLinks = document.getElementById('navLinks');
if (burger && navLinks) {
  burger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  navLinks.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
}

// --- Scroll reveal ---
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach((el) => io.observe(el));

// --- Nav background on scroll ---
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.style.boxShadow = window.scrollY > 40 ? '0 1px 0 rgba(0,255,102,0.12)' : 'none';
}, { passive: true });

// --- 3D hero background (Three.js), optimisé : fond léger, mis en pause hors écran ---
(function initHero3D() {
  if (typeof THREE === 'undefined') return;
  const container = document.getElementById('bg-canvas');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 700;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = isMobile ? 34 : 22;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  // Point cloud, léger
  const COUNT = isMobile ? 120 : 220;
  const positions = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 36;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 40 - 6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0x00ff66,
    size: 0.09,
    transparent: true,
    opacity: 0.6,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);

  // Quelques lignes de liaison, sous-ensemble réduit pour rester léger
  const lineGeo = new THREE.BufferGeometry();
  const linePositions = [];
  const LINK_SUBSET = Math.min(COUNT, isMobile ? 40 : 80);
  for (let i = 0; i < LINK_SUBSET; i++) {
    const ax = positions[i * 3], ay = positions[i * 3 + 1], az = positions[i * 3 + 2];
    let closest = -1, closestDist = Infinity;
    for (let j = 0; j < LINK_SUBSET; j++) {
      if (j === i) continue;
      const bx = positions[j * 3], by = positions[j * 3 + 1], bz = positions[j * 3 + 2];
      const d = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
      if (d < closestDist) { closestDist = d; closest = j; }
    }
    if (closest !== -1 && closestDist < 70) {
      linePositions.push(ax, ay, az, positions[closest * 3], positions[closest * 3 + 1], positions[closest * 3 + 2]);
    }
  }
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePositions), 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.1 });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  scene.add(lines);

  // Icosaèdre filaire central, discret
  const icoGeo = new THREE.IcosahedronGeometry(isMobile ? 4 : 6, 1);
  const icoMat = new THREE.MeshBasicMaterial({ color: 0x00ff66, wireframe: true, transparent: true, opacity: isMobile ? 0.08 : 0.15 });
  const ico = new THREE.Mesh(icoGeo, icoMat);
  ico.position.set(0, isMobile ? -2 : 0, -4);
  scene.add(ico);

  let mouseX = 0, mouseY = 0;
  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5);
    mouseY = (e.clientY / window.innerHeight - 0.5);
  }, { passive: true });

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize);

  // Pause le rendu quand l'onglet n'est pas visible : économie CPU/GPU
  let running = true;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) animate();
  });

  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    if (!reduceMotion) {
      ico.rotation.y += 0.0016;
      ico.rotation.x += 0.0007;
      points.rotation.y += 0.00035;
      lines.rotation.y += 0.00035;
      camera.position.x += (mouseX * 3 - camera.position.x) * 0.02;
      camera.position.y += (-mouseY * 2 - camera.position.y) * 0.02;
      camera.lookAt(0, 0, 0);
    }
    renderer.render(scene, camera);
  }
  animate();
})();
