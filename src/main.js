import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';

const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dur = d => (calm ? 0 : d);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- renderer, camera, light ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#E8E6E1');
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
const world = new THREE.Group();
scene.add(world, new THREE.HemisphereLight('#ffffff', '#b9ae9c', 1.9));
const key = new THREE.DirectionalLight('#fff6e8', 1.6);
key.position.set(-5, 10, 6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
key.shadow.radius = 4;
key.shadow.normalBias = 0.02;
const fill = new THREE.DirectionalLight('#e6ecff', 0.4);
fill.position.set(7, 4, 3);
scene.add(key, fill);

// ---------- helpers ----------
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function mesh(geo, m, x = 0, y = 0, z = 0, parent = world) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
const box = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
function texture(w, h, draw, bg = '#fbfaf7') {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#161616'; g.textBaseline = 'top';
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const font = (g, size, weight = 500) => (g.font = `${weight} ${size}px Inter, system-ui, sans-serif`);
function write(g, text, x, y, max, size, weight) {
  font(g, size, weight);
  let line = '';
  for (const word of text.split(' ')) {
    if (line && g.measureText(`${line} ${word}`).width > max) {
      g.fillText(line, x, y); y += size * 1.2; line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  g.fillText(line, x, y);
  return y + size * 1.2;
}

async function start() {
  await Promise.race([
    Promise.all([500, 700, 800].map(w => document.fonts.load(`${w} 32px Inter`))),
    new Promise(r => setTimeout(r, 2000)),
  ]);

  // ---------- desk ----------
  mesh(box(15, 0.4, 7.6, 0.12), mat('#b98a58', { map: texture(1024, 512, g => {
    for (let i = 0; i < 180; i++) {
      g.strokeStyle = `rgba(95,58,25,${Math.random() * 0.18})`;
      g.lineWidth = 1 + Math.random() * 2;
      const y = Math.random() * 512;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + 8, 700, y - 8, 1024, y); g.stroke();
    }
  }, '#ffffff') }), 0, -0.2, 0);
  mesh(box(7, 0.02, 4, 0.01), mat('#77786f'), 0.8, 0.005, 0.2);
  const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.12 }), 0, -1.6, 0);
  floor.rotation.x = -Math.PI / 2;
  const alu = mat('#c9cbcc', { metalness: 0.45, roughness: 0.4 });
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 24), alu, -2.6, 0.06, 2.6).rotation.z = 1.4 + Math.PI;
  mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.8, 32), alu, 5.8, 0.4, -2);

  // ---------- station 1: A/B board ----------
  const board = new THREE.Group();
  board.position.set(-4.4, 1.45, -1);
  board.rotation.x = -0.12;
  board.userData = { station: 'test' };
  world.add(board);
  mesh(box(4.5, 2.7, 0.14), mat('#b88f66'), 0, 0, 0, board);
  mesh(box(4.7, 0.12, 0.5), alu, 0, -1.4, 0.15, board);
  const face = (letter, label, back) => texture(600, 750, g => {
    g.fillStyle = letter === 'A' ? '#d9d3c7' : '#cbd3c4'; g.fillRect(36, 36, 528, 460);
    g.fillStyle = '#161616';
    font(g, 200, 800); g.fillText(back ? (letter === 'A' ? '38%' : '62%') : letter, 80, 150);
    write(g, label, 44, 540, 510, 48, 700);
    if (back && letter === 'B') {
      g.translate(300, 410); g.rotate(-0.14);
      g.fillStyle = '#fbfaf7'; g.fillRect(-250, -55, 500, 110);
      g.strokeStyle = g.fillStyle = '#c4380f'; g.lineWidth = 9; g.strokeRect(-250, -55, 500, 110);
      font(g, 62, 800); g.textAlign = 'center'; g.fillText('B WON · +24%', 0, -30);
    }
  });
  const cards = [['A', 'Start My Plan — $49/wk'], ['B', 'See This Week\u2019s Menu']].map(([l, label], i) => {
    const card = new THREE.Group();
    card.position.set(i ? 1.05 : -1.05, 0, 0.2);
    card.rotation.z = i ? -0.04 : 0.04;
    card.userData = { station: 'test', card: true };
    const geo = new THREE.PlaneGeometry(1.8, 2.25);
    mesh(geo, mat('#fff', { map: face(l, label, false) }), 0, 0, 0.012, card);
    mesh(geo, mat('#fff', { map: face(l, label, true) }), 0, 0, -0.012, card).rotation.y = Math.PI;
    board.add(card);
    mesh(new THREE.SphereGeometry(0.08, 20, 16), mat('#e2531f'), card.position.x, 1.18, 0.3, board);
    return card;
  });
  let flipped = false;
  function flip(on) {
    flipped = on;
    cards.forEach((c, i) => {
      gsap.to(c.rotation, { y: on ? Math.PI : 0, x: 0, duration: dur(0.6), delay: dur(i * 0.08), ease: 'power2.inOut' });
      gsap.timeline().to(c.position, { z: 1.2, duration: dur(0.3) }).to(c.position, { z: 0.2, duration: dur(0.3) });
    });
  }

  // ---------- station 2: issue stack ----------
  const issues = [
    ['#84', 'Cutting the $9 tier doubled revenue', 'Cheap plans bring your loudest support tickets. Dropping one checkbox halved churn.', '2.1× ARPU', '#f2e6cf'],
    ['#81', 'Six words that fixed a stalled SaaS', 'They stopped selling AI workflows and started selling zero Friday spreadsheets.', '3.4× demos', '#dfe5da'],
    ['#79', 'How a $200k rebrand killed repeat orders', 'The new look won design awards. Customers stopped recognising it at checkout.', '−28% repeat', '#f0d9cc'],
  ];
  const books = issues.map(([n, title, excerpt, metric, color], i) => {
    const cover = mat('#fff', { map: texture(720, 960, g => {
      font(g, 40, 700); g.fillText(`Second Draft  ${n}`, 56, 56);
      const y = write(g, title, 56, 160, 610, 68, 800);
      write(g, excerpt, 56, y + 36, 610, 38, 500);
      g.fillRect(56, 770, 608, 6);
      font(g, 92, 800); g.fillText(metric, 56, 810);
    }, color) });
    const side = mat(color);
    const b = mesh(box(1.8, 0.11, 2.4, 0.015), side, 0.8, 0, 0);
    const top = mesh(new THREE.PlaneGeometry(1.76, 2.36), cover, 0, 0.057, 0, b);
    top.rotation.x = -Math.PI / 2;
    b.userData = { station: 'issues', book: i };
    return b;
  });
  let fanned = false, picked = -1;
  function arrange() {
    books.forEach((b, i) => {
      const up = picked === i;
      const p = up ? { x: 0.8, y: 1.6, z: 1 } : fanned ? { x: 0.8 + (i - 1) * 2.05, y: 0.075, z: 0 }
        : { x: 0.8, y: 0.075 + (2 - i) * 0.115, z: 0 };
      gsap.to(b.position, { ...p, duration: dur(0.7), ease: 'back.out(1.3)' });
      gsap.to(b.rotation, { x: up ? 0.9 : 0, y: up || fanned ? 0 : (i - 1) * 0.12, duration: dur(0.7), ease: 'back.out(1.3)' });
    });
  }
  arrange();

  // ---------- station 3: receipt printer ----------
  const printer = new THREE.Group();
  printer.position.set(5.2, 0, 2);
  printer.userData = { station: 'print' };
  world.add(printer);
  mesh(box(1.8, 1, 1.5, 0.22), mat('#f4f2ed', { roughness: 0.6 }), 0, 0.5, 0, printer);
  mesh(box(1.35, 0.04, 0.14, 0.015), mat('#222'), 0, 1.005, 0, printer);
  const lip = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.45, 24, 1, false, 0, Math.PI), alu, 0, 0.99, -0.18, printer);
  lip.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.055, 20, 16), mat('#ff6a1a', { emissive: '#ff4d00', emissiveIntensity: 0.8 }), 0.6, 0.55, 0.755, printer);

  const paperGeo = new THREE.PlaneGeometry(1.25, 2, 1, 24);
  const pos = paperGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.25 * Math.max(0, pos.getY(i)) ** 2);
  paperGeo.computeVertexNormals();
  const paperMat = mat('#fff', { side: THREE.DoubleSide, clippingPlanes: [new THREE.Plane(V(0, 1, 0), -1.02)] });
  const receipt = mesh(paperGeo, paperMat, 0, 0, 0.01, printer);
  receipt.visible = false;
  receipt.castShadow = false;
  function print(email) {
    paperMat.map?.dispose();
    paperMat.map = texture(625, 1000, g => {
      g.textAlign = 'center';
      let y = 70;
      for (const [t, s] of [['SECOND DRAFT', 62], ['READER #14,219', 50], ['NEXT ISSUE:', 36], ['TUESDAY 7 AM EST', 48]]) {
        font(g, s, 800); g.fillText(t, 312, y); y += s + 70;
      }
      let size = 40;
      do font(g, size--, 500); while (g.measureText(email).width > 560 && size > 12);
      g.fillText(email, 312, y + 40);
      for (let x = 40; x < 585; x += 24) g.fillRect(x, y, 12, 3);
    });
    paperMat.needsUpdate = true;
    receipt.visible = true;
    gsap.fromTo(receipt.position, { y: 0 }, { y: 2.02, duration: dur(1.8), ease: calm ? 'none' : 'steps(36)' });
  }

  // ---------- camera stations ----------
  // w, h = area that must stay in frame; distance adapts to the aspect ratio
  const views = {
    overview: { t: V(0, 0.4, 0), dir: V(0, 0.75, 1), w: 16, h: 8 },
    test: { t: V(-4.4, 1.3, -1), dir: V(0, 0.2, 1), w: 5.2, h: 4.4 },
    issues: { t: V(0.8, 0.2, 0.2), dir: V(0, 1.3, 1), w: 6.6, h: 4.6 },
    print: { t: V(5.2, 1.4, 2), dir: V(0, 0.3, 1), w: 3, h: 5 },
  };
  let station = 'overview', flying = false;
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, enablePan: false, minPolarAngle: 0.2, maxPolarAngle: 1.45, minAzimuthAngle: -0.8, maxAzimuthAngle: 0.8 });
  function fly(view, instant) {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(view.w / 2 / (tan * camera.aspect), view.h / 2 / tan);
    const to = view.dir.clone().normalize().multiplyScalar(d).add(view.t);
    const duration = instant ? 0 : dur(0.6);
    gsap.killTweensOf([camera.position, controls.target]);
    flying = true; controls.enabled = false;
    controls.minDistance = 0; controls.maxDistance = Infinity;
    gsap.to(controls.target, { x: view.t.x, y: view.t.y, z: view.t.z, duration, ease: 'power2.inOut' });
    gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration, ease: 'power2.inOut',
      onUpdate: () => camera.lookAt(controls.target),
      onComplete: () => { flying = false; controls.enabled = true; controls.minDistance = d * 0.7; controls.maxDistance = d * 1.3; } });
  }
  const current = () => picked < 0 ? views[station]
    : { t: V(0.8, 1.6, 1), dir: V(0, Math.cos(0.9), Math.sin(0.9)), w: 2.2, h: 3.4 };
  function go(name) {
    station = name;
    if (picked >= 0) { picked = -1; arrange(); }
    document.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === name));
    if (name !== 'print') document.activeElement?.blur();
    fly(current());
  }

  // ---------- input ----------
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), el = renderer.domElement;
  let down = null, hovered = null;
  function hit(e) {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    let o = ray.intersectObjects(world.children, true)[0]?.object;
    while (o && !o.userData.station) o = o.parent;
    return o;
  }
  el.addEventListener('pointermove', e => {
    const o = hit(e);
    el.style.cursor = o ? 'pointer' : 'grab';
    const card = station === 'test' && !flipped && o?.userData.card ? o : null;
    if (card === hovered) return;
    if (hovered && !flipped) gsap.to(hovered.rotation, { x: 0, duration: 0.25 });
    if (card) gsap.to(card.rotation, { x: -0.18, duration: 0.25 });
    hovered = card;
  });
  el.addEventListener('pointerdown', e => (down = [e.clientX, e.clientY]));
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const o = hit(e);
    if (!o) return;
    const u = o.userData;
    if (u.station !== station) return go(u.station);
    if (u.card && !flipped) flip(true);
    if (u.book !== undefined) {
      if (!fanned) fanned = true;
      else picked = picked === u.book ? -1 : u.book;
      arrange(); fly(current());
    }
  });
  document.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => go(b.dataset.go)));
  $('#subscribe').onclick = () => { go('print'); setTimeout(() => $('#email').focus(), 700); };
  $('#reset').onclick = () => flip(false);
  addEventListener('keydown', e => e.key === 'Escape' && go('overview'));
  $('#signup').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      return ($('#status').textContent = 'Enter a full email address, like you@company.com.');
    print(email); // demo only: send the address to your email provider here
    $('#status').textContent = 'You’re reader #14,219.';
    $('#email').blur();
  });

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 48 : 35;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    fly(current(), true);
  }
  addEventListener('resize', resize);
  resize();
  go('overview');

  // ---------- loop: parallax + anchored DOM ----------
  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; });
  const p = V(0, 0, 0);
  function anchor(node, point, show) {
    node.hidden = !show;
    if (!show) return;
    p.copy(point).project(camera);
    const w = node.offsetWidth;
    const x = THREE.MathUtils.clamp((p.x + 1) / 2 * innerWidth - w / 2, 16, innerWidth - w - 16);
    const y = THREE.MathUtils.clamp((1 - p.y) / 2 * innerHeight, 88, innerHeight - node.offsetHeight - 80);
    node.style.transform = `translate(${x}px, ${y}px)`;
  }
  renderer.setAnimationLoop(() => {
    const k = station === 'overview' && !calm ? 1 : 0;
    world.rotation.y += (pointer.x * 0.06 * k - world.rotation.y) * 0.06;
    world.rotation.x += (pointer.y * 0.025 * k - world.rotation.x) * 0.06;
    if (!flying) controls.update();
    anchor($('#caption'), V(-4.4, -0.15, -0.6), station === 'test' && flipped && !flying);
    anchor($('#signup'), V(5.2, 0, 2.8), station === 'print' && !flying);
    renderer.render(scene, camera);
  });
}
start();
