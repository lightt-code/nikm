/* ------------------------------------------------------------------ */
/* Santa's sleigh as a real 3D model (three.js).                       */
/* Everything is built from code, so there is no model file to load.   */
/* Drag / touch to turn it, arrows on the keyboard, double click = reset */
/* ------------------------------------------------------------------ */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const stage = document.getElementById('cardStage');
const holder = document.getElementById('santa');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  console.warn('WebGL is not available, showing the picture instead.', err);
}

if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;     // keeps the reds red
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'santa-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  holder.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  /* ---------------- lights ---------------- */
  const key = new THREE.DirectionalLight(0xfff0dc, 2.1);
  key.position.set(1.8, 7, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3.2; key.shadow.camera.right = 3.2;
  key.shadow.camera.top = 3.2; key.shadow.camera.bottom = -3.2;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 16;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xa9c8ff, 0.55); fill.position.set(-4, 2.2, -3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffb0a8, 0.7); rim.position.set(-2.5, 3.5, -4.5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2c22, 0.45));

  /* ---------------- materials ---------------- */
  const noise = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
  })();
  const velvet = (color) => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.7, metalness: 0, sheen: 0.55, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xd23a3a),
    bumpMap: noise, bumpScale: 0.5, envMapIntensity: 0.7
  });
  const M = {
    red: velvet(0xa30e18),
    darkRed: velvet(0x6c0910),
    gold: new THREE.MeshStandardMaterial({ color: 0xf0b13a, metalness: 1, roughness: 0.28, envMapIntensity: 1.35 }),
    snow: new THREE.MeshStandardMaterial({ color: 0xfbfcff, roughness: 0.92, bumpMap: noise, bumpScale: 0.3 }),
    fur: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, bumpMap: noise, bumpScale: 1.2 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xf1b39d, roughness: 0.55 }),
    cheek: new THREE.MeshStandardMaterial({ color: 0xe98d86, roughness: 0.6 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x24150f, roughness: 0.45 }),
    belt: new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.3, metalness: 0.1 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.2 }),
    green: velvet(0x1d5b3b),
    white: velvet(0xf3efe9),
    glass: new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff9a1f, emissiveIntensity: 1.5, roughness: 0.35 }),
    rein: new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.6 })
  };

  /* ---------------- helpers ---------------- */
  const model = new THREE.Group();
  scene.add(model);
  function mesh(geo, mat, parent = model, shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function limb(a, b, r, mat, parent = model) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = mesh(new THREE.CapsuleGeometry(r, Math.max(len - 2 * r, 0.001), 8, 16), mat, parent);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  }
  const v2 = (arr) => arr.map((p) => new THREE.Vector2(p[0], p[1]));

  /* ---------------- sleigh body ---------------- */
  const bottom = [[-1.5, 0.6], [-1.28, 0.34], [-0.6, 0.27], [0.3, 0.27], [1.0, 0.31], [1.38, 0.48], [1.54, 0.78]];
  const top = [[1.54, 0.78], [1.58, 1.04], [1.42, 1.1], [1.22, 0.96], [0.7, 0.82], [0, 0.76], [-0.7, 0.86], [-1.2, 1.1], [-1.48, 1.45], [-1.62, 1.6]];
  const profile = new THREE.Shape();
  profile.moveTo(bottom[0][0], bottom[0][1]);
  profile.splineThru(v2(bottom.slice(1)));
  profile.splineThru(v2(top.slice(1)));
  profile.lineTo(bottom[0][0], bottom[0][1]);
  const panelGeo = new THREE.ExtrudeGeometry(profile, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 5, curveSegments: 48 });
  panelGeo.translate(0, 0, -0.04);
  const PZ = 0.62;                                     // half width of the sleigh
  const topCurve = new THREE.SplineCurve(v2(top)).getPoints(160);

  for (const side of [1, -1]) {
    mesh(panelGeo, M.red).position.z = side * PZ;
    // gold rim along the top edge
    const rimCurve = new THREE.CatmullRomCurve3(topCurve.map((p) => new THREE.Vector3(p.x, p.y, side * PZ)));
    mesh(new THREE.TubeGeometry(rimCurve, 220, 0.048, 12, false), M.gold);
    // gold line along the bottom edge
    const botCurve = new THREE.SplineCurve(v2(bottom)).getPoints(120);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(botCurve.map((p) => new THREE.Vector3(p.x, p.y, side * PZ))), 160, 0.034, 10, false), M.gold);
  }
  // floor and seat
  mesh(new RoundedBoxGeometry(2.7, 0.1, 1.2, 3, 0.03), M.darkRed).position.set(-0.05, 0.3, 0);
  mesh(new RoundedBoxGeometry(0.95, 0.24, 1.08, 5, 0.08), M.red).position.set(-0.42, 0.47, 0);
  // back rest
  const back = mesh(new RoundedBoxGeometry(0.1, 0.9, 1.2, 4, 0.04), M.red);
  back.position.set(-1.52, 0.98, 0); back.rotation.z = 0.16;
  // front dash with a gold frame
  const dashFrame = mesh(new RoundedBoxGeometry(0.12, 0.74, 1.3, 4, 0.05), M.gold);
  dashFrame.position.set(1.32, 0.72, 0);
  const dash = mesh(new RoundedBoxGeometry(0.14, 0.62, 1.18, 4, 0.05), M.red);
  dash.position.set(1.36, 0.72, 0);

  /* gold snowflake emblems */
  function snowflake(size) {
    const g = new THREE.Group();
    const bar = (len, th) => new THREE.BoxGeometry(len, th, 0.03);
    for (let i = 0; i < 3; i++) {
      const arm = mesh(bar(size, size * 0.075), M.gold, g, false);
      arm.rotation.z = (i * Math.PI) / 3;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      for (const s of [-1, 1]) {
        const br = mesh(bar(size * 0.3, size * 0.06), M.gold, g, false);
        const rr = size * 0.3;
        br.position.set(Math.cos(a) * rr + Math.cos(a + s * 0.75) * size * 0.12, Math.sin(a) * rr + Math.sin(a + s * 0.75) * size * 0.12, 0);
        br.rotation.z = a + s * 0.75;
      }
    }
    mesh(new THREE.CylinderGeometry(size * 0.07, size * 0.07, 0.035, 16).rotateX(Math.PI / 2), M.gold, g, false);
    return g;
  }
  for (const side of [1, -1]) {
    const f = snowflake(0.4);
    f.position.set(0.15, 0.53, side * (PZ + 0.085));
    if (side < 0) f.rotation.y = Math.PI;
    model.add(f);
  }
  const frontFlake = snowflake(0.42);
  frontFlake.position.set(1.45, 0.72, 0); frontFlake.rotation.y = Math.PI / 2; model.add(frontFlake);

  /* ---------------- runners ---------------- */
  function spiralPts(cx, cy, r0, r1, a0, a1, n, mirror) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t;
      pts.push(new THREE.Vector3(cx + (mirror ? -1 : 1) * Math.cos(a) * r, cy + Math.sin(a) * r, 0));
    }
    return pts;
  }
  const RZ = 0.54;
  const frontSpiral = spiralPts(1.1, 0.46, 0.4, 0.13, -Math.PI / 2, Math.PI * 1.02, 34, false);
  const rearSpiral = spiralPts(-1.05, 0.37, 0.31, 0.11, -Math.PI / 2, Math.PI * 1.0, 28, true).reverse();
  const runnerPts = [...rearSpiral, new THREE.Vector3(-0.6, 0.06, 0), new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0.6, 0.06, 0), ...frontSpiral];
  for (const side of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3(runnerPts.map((p) => new THREE.Vector3(p.x, p.y, side * RZ)), false, 'centripetal');
    mesh(new THREE.TubeGeometry(curve, 360, 0.05, 14, false), M.gold);
    // posts from runner to body
    for (const x of [-0.75, 0.05, 0.8]) {
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 12), M.gold).position.set(x, 0.18, side * RZ);
    }
  }
  for (const x of [-0.75, 0.8]) {
    const bar = mesh(new THREE.CylinderGeometry(0.03, 0.03, 2 * RZ, 12), M.gold);
    bar.rotation.x = Math.PI / 2; bar.position.set(x, 0.14, 0);
  }

  /* ---------------- lanterns ---------------- */
  const lanternLights = [];
  for (const side of [1, -1]) {
    const L = new THREE.Group();
    L.position.set(1.43, 1.12, side * (PZ + 0.02));
    mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 20), M.gold, L);
    const glass = mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.24, 20), M.glass, L, false); glass.position.y = 0.15;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const bar = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), M.gold, L, false);
      bar.position.set(Math.cos(a) * 0.092, 0.15, Math.sin(a) * 0.092);
    }
    const roof = mesh(new THREE.ConeGeometry(0.15, 0.12, 20), M.gold, L); roof.position.y = 0.33;
    const ball = mesh(new THREE.SphereGeometry(0.03, 12, 10), M.gold, L, false); ball.position.y = 0.4;
    const cap = mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.snow, L); cap.scale.set(1, 0.45, 1); cap.position.y = 0.36;
    const light = new THREE.PointLight(0xffb347, 2.2, 2.6, 2); light.position.y = 0.15; L.add(light);
    lanternLights.push(light);
    model.add(L);
  }

  /* ---------------- Santa ---------------- */
  const santa = new THREE.Group();
  santa.position.set(-0.14, 0, 0);
  model.add(santa);
  // torso (bell shaped) + belly
  const torsoProfile = [[0.001, 0], [0.34, 0.01], [0.43, 0.14], [0.45, 0.32], [0.4, 0.5], [0.3, 0.68], [0.18, 0.78], [0.001, 0.82]].map((p) => new THREE.Vector2(p[0], p[1]));
  const torso = mesh(new THREE.LatheGeometry(torsoProfile, 40), M.red, santa);
  torso.position.y = 0.58; torso.scale.z = 1.05;
  const belly = mesh(new THREE.SphereGeometry(0.34, 32, 24), M.red, santa);
  belly.position.set(0.13, 0.92, 0); belly.scale.set(1, 0.95, 1.05);
  // belt and buckle
  const belt = mesh(new THREE.TorusGeometry(0.4, 0.042, 12, 48), M.belt, santa);
  belt.rotation.x = Math.PI / 2; belt.position.set(0.07, 0.86, 0); belt.scale.set(1.1, 1.0, 1);
  const buckleOuter = mesh(new RoundedBoxGeometry(0.05, 0.15, 0.15, 3, 0.02), M.gold, santa); buckleOuter.position.set(0.5, 0.86, 0);
  mesh(new RoundedBoxGeometry(0.06, 0.08, 0.08, 3, 0.02), M.belt, santa).position.set(0.51, 0.86, 0);
  // white fur hem and collar
  const hem = mesh(new THREE.TorusGeometry(0.42, 0.07, 14, 48), M.fur, santa); hem.rotation.x = Math.PI / 2; hem.position.set(0.02, 0.62, 0); hem.scale.set(1.08, 1, 1);
  const collar = mesh(new THREE.TorusGeometry(0.2, 0.075, 14, 36), M.fur, santa); collar.rotation.x = Math.PI / 2; collar.position.set(0.01, 1.36, 0);
  // white front strip of the coat
  const stripCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.14, 0.64, 0), new THREE.Vector3(0.46, 0.8, 0), new THREE.Vector3(0.5, 1.0, 0), new THREE.Vector3(0.34, 1.22, 0), new THREE.Vector3(0.18, 1.34, 0)]);
  mesh(new THREE.TubeGeometry(stripCurve, 40, 0.035, 10, false), M.fur, santa);
  for (const y of [0.0, 1]) { /* buttons */ }
  // shoulders, arms, mittens
  const hands = [];
  for (const side of [1, -1]) {
    const sh = new THREE.Vector3(-0.02, 1.2, side * 0.38);
    const el = new THREE.Vector3(0.25, 1.0, side * 0.46);
    const hand = new THREE.Vector3(0.52, 1.0, side * 0.34);
    mesh(new THREE.SphereGeometry(0.15, 20, 16), M.red, santa).position.copy(sh);
    limb(sh, el, 0.11, M.red, santa);
    limb(el, hand, 0.095, M.red, santa);
    const cuff = mesh(new THREE.TorusGeometry(0.1, 0.05, 12, 24), M.fur, santa);
    cuff.position.copy(hand).addScaledVector(new THREE.Vector3().subVectors(hand, el).normalize(), -0.07);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().subVectors(hand, el).normalize());
    const mitten = mesh(new THREE.SphereGeometry(0.105, 20, 16), M.leather, santa); mitten.position.copy(hand).add(new THREE.Vector3(0.05, -0.01, 0)); mitten.scale.set(1.15, 0.95, 0.95);
    hands.push(hand.clone().add(new THREE.Vector3(0.14, -0.04, 0)));
  }
  // legs and boots
  for (const side of [1, -1]) {
    limb(new THREE.Vector3(0.0, 0.68, side * 0.17), new THREE.Vector3(0.58, 0.74, side * 0.17), 0.14, M.red, santa);
    const boot = mesh(new RoundedBoxGeometry(0.3, 0.2, 0.2, 4, 0.07), M.leather, santa); boot.position.set(0.8, 0.58, side * 0.17);
    const bc = mesh(new THREE.TorusGeometry(0.115, 0.05, 12, 24), M.fur, santa); bc.rotation.y = Math.PI / 2; bc.position.set(0.66, 0.66, side * 0.17);
  }
  // head
  const head = new THREE.Group(); head.position.set(0.05, 1.6, 0); head.scale.setScalar(1.12); santa.add(head);
  mesh(new THREE.SphereGeometry(0.205, 40, 30), M.skin, head);
  const nose = mesh(new THREE.SphereGeometry(0.052, 20, 16), M.cheek, head); nose.position.set(0.2, -0.01, 0); nose.scale.set(1.05, 0.95, 1);
  for (const side of [1, -1]) {
    const eye = mesh(new THREE.SphereGeometry(0.03, 14, 12), M.eye, head, false); eye.position.set(0.185, 0.035, side * 0.078);
    const spark = mesh(new THREE.SphereGeometry(0.008, 8, 8), M.white, head, false); spark.position.set(0.208, 0.048, side * 0.07);
    const brow = mesh(new THREE.CapsuleGeometry(0.014, 0.07, 6, 10), M.fur, head, false); brow.position.set(0.18, 0.085, side * 0.082); brow.rotation.x = side * 0.3; brow.rotation.z = 0.15; brow.rotation.x += Math.PI / 2 * 0;
    const cheek = mesh(new THREE.SphereGeometry(0.055, 16, 12), M.cheek, head, false); cheek.position.set(0.15, -0.035, side * 0.125); cheek.scale.set(0.6, 0.8, 1);
    const hair = mesh(new THREE.SphereGeometry(0.095, 18, 14), M.fur, head); hair.position.set(-0.04, 0.0, side * 0.185); hair.scale.set(1, 1.2, 0.8);
    const stache = mesh(new THREE.SphereGeometry(0.075, 18, 14), M.fur, head); stache.position.set(0.19, -0.07, side * 0.06); stache.scale.set(0.9, 0.55, 1.3); stache.rotation.x = side * 0.35;
  }
  // beard: a cluster of soft lumps
  const beard = [[0.1, -0.27, 0, 0.22, 1.15], [0.16, -0.17, 0.12, 0.13, 1], [0.16, -0.17, -0.12, 0.13, 1], [0.11, -0.4, 0.0, 0.13, 1.1], [0.03, -0.24, 0.16, 0.12, 1], [0.03, -0.24, -0.16, 0.12, 1], [0.14, -0.3, 0.09, 0.1, 1], [0.14, -0.3, -0.09, 0.1, 1]];
  for (const [x, y, z, r, sy] of beard) { const b = mesh(new THREE.SphereGeometry(r, 22, 16), M.fur, head); b.position.set(x, y, z); b.scale.set(0.95, sy, 1); }
  // hat: bent cone with a fur brim and a pompom
  const H = 0.56, bendX = 0.36, drop = 0.14;
  const hatPts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; hatPts.push(new THREE.Vector2(0.215 * Math.pow(1 - t, 0.85) + 0.012, t * H)); }
  const hatGeo = new THREE.LatheGeometry(hatPts, 36);
  const hp = hatGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const u = hp.getY(i) / H;
    hp.setX(i, hp.getX(i) - bendX * Math.pow(u, 2.1));
    hp.setY(i, hp.getY(i) - drop * Math.pow(u, 3));
  }
  hatGeo.computeVertexNormals();
  const hat = new THREE.Group(); hat.position.set(-0.01, 0.15, 0); hat.rotation.z = -0.12; head.add(hat);
  mesh(hatGeo, M.red, hat);
  const brim = mesh(new THREE.TorusGeometry(0.205, 0.062, 16, 44), M.fur, hat); brim.rotation.x = Math.PI / 2; brim.position.y = 0.0;
  const pom = mesh(new THREE.SphereGeometry(0.075, 20, 16), M.fur, hat); pom.position.set(-bendX, H - drop, 0);
  const hatSnow = mesh(new THREE.SphereGeometry(0.1, 14, 10), M.snow, hat); hatSnow.position.set(-0.07, 0.32, 0.03); hatSnow.scale.set(1, 0.4, 1); hatSnow.visible = false;
  // reins
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? 1 : -1;
    const h = hands[i].clone().add(santa.position);
    const rc = new THREE.CatmullRomCurve3([h, new THREE.Vector3(h.x + 0.4, h.y - 0.05, side * 0.3), new THREE.Vector3(1.0, 0.98, side * 0.28), new THREE.Vector3(1.3, 1.02, side * 0.26)]);
    mesh(new THREE.TubeGeometry(rc, 40, 0.012, 6, false), M.rein, model, false);
  }

  /* ---------------- sack with gifts ---------------- */
  const sackProf = [[0.001, 0], [0.3, 0.02], [0.55, 0.16], [0.67, 0.42], [0.63, 0.68], [0.46, 0.92], [0.27, 1.07], [0.22, 1.16], [0.3, 1.28], [0.35, 1.37], [0.2, 1.36], [0.08, 1.3]].map((p) => new THREE.Vector2(p[0], p[1]));
  const sackGeo = new THREE.LatheGeometry(sackProf, 56);
  const sp = sackGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const a = Math.atan2(z, x), k = 1 + 0.05 * Math.sin(a * 5 + y * 4) + 0.03 * Math.sin(a * 9 - y * 6);
    sp.setX(i, x * k); sp.setZ(i, z * k);
  }
  sackGeo.computeVertexNormals();
  const SX = -1.04;                                    // x of the sack
  const sack = mesh(sackGeo, M.red); sack.position.set(SX, 0.36, 0); sack.scale.set(0.8, 0.84, 0.9); sack.rotation.z = 0.1;
  const tie = mesh(new THREE.TorusGeometry(0.235, 0.035, 12, 36), M.gold); tie.rotation.x = Math.PI / 2; tie.position.set(SX - 0.05, 1.3, 0); tie.rotation.y = 0;
  // a few white snowflake dots on the sack
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.4, y = 0.5 + (i % 3) * 0.2;
    const d = mesh(new THREE.CircleGeometry(0.035, 6), M.fur, model, false);
    const rr = 0.6;
    d.position.set(SX + Math.cos(a) * rr * 0.82 + 0.04, 0.36 + y * 0.84, Math.sin(a) * rr * 0.9);
    d.lookAt((d.position.x - SX) * 2 + SX, d.position.y, d.position.z * 2);
  }
  function gift(size, x, y, z, ry, mat, ribbon = M.gold) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; model.add(g);
    mesh(new RoundedBoxGeometry(size, size * 0.85, size, 3, size * 0.07), mat, g).position.y = size * 0.425;
    mesh(new THREE.BoxGeometry(size * 0.16, size * 0.87, size * 1.02), ribbon, g).position.y = size * 0.425;
    mesh(new THREE.BoxGeometry(size * 1.02, size * 0.87, size * 0.16), ribbon, g).position.y = size * 0.425;
    for (const s of [-1, 1]) { const bow = mesh(new THREE.TorusGeometry(size * 0.15, size * 0.04, 8, 20), ribbon, g); bow.position.set(s * size * 0.13, size * 0.93, 0); bow.rotation.set(0, s * 0.5, s * 0.9); bow.scale.set(1, 1.3, 1); }
    mesh(new THREE.SphereGeometry(size * 0.06, 10, 8), ribbon, g).position.y = size * 0.9;
  }
  gift(0.4, SX, 1.42, 0.04, 0.4, M.red);
  gift(0.3, SX + 0.2, 1.24, -0.3, -0.3, M.green);
  gift(0.28, SX - 0.15, 1.28, 0.32, 0.8, M.white);

  /* ---------------- snow lying on everything ---------------- */
  const snowGeo = new THREE.SphereGeometry(1, 12, 8);
  const lumps = [];
  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  for (const side of [1, -1]) {
    for (let i = 0; i < topCurve.length; i += 2) {
      const p = topCurve[i];
      const q = topCurve[Math.min(i + 2, topCurve.length - 1)], pr = topCurve[Math.max(i - 2, 0)];
      const slope = Math.abs((q.y - pr.y) / ((q.x - pr.x) || 1e-3));
      if (p.x > 1.3 || p.x < -1.25 || slope > 1.1) continue;       // not on the curl, the steep back or under the lantern
      lumps.push([p.x, p.y + 0.045, side * PZ + (rnd() - 0.5) * 0.05, 0.06 + rnd() * 0.05, 0.5 + rnd() * 0.2]);
    }
  }
  for (let i = 0; i < 26; i++) lumps.push([1.38 + (rnd() - 0.5) * 0.04, 1.1, (-0.58 + i * 0.0446), 0.05 + rnd() * 0.04, 0.55]);       // dash top
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28; lumps.push([SX - 0.04 + Math.cos(a) * 0.22, 1.36 + rnd() * 0.04, Math.sin(a) * 0.22, 0.07 + rnd() * 0.05, 0.55]); }   // sack neck
  for (const [x, y, z, r, sy] of [[SX, 1.8, 0.04, 0.16, 0.55], [SX + 0.2, 1.54, -0.3, 0.12, 0.5], [SX - 0.15, 1.56, 0.32, 0.11, 0.5], [-0.9, 0.06, 0.54, 0.06, 0.5], [0.5, 0.06, -0.54, 0.07, 0.5], [0.2, 0.06, 0.54, 0.05, 0.5], [1.05, 0.07, -0.54, 0.06, 0.5]]) lumps.push([x, y, z, r, sy]);
  const snowMesh = new THREE.InstancedMesh(snowGeo, M.snow, lumps.length);
  snowMesh.castShadow = true; snowMesh.receiveShadow = true;
  const tmp = new THREE.Object3D();
  lumps.forEach(([x, y, z, r, sy], i) => { tmp.position.set(x, y, z); tmp.scale.set(r * 1.3, r * sy, r * 1.3); tmp.updateMatrix(); snowMesh.setMatrixAt(i, tmp.matrix); });
  model.add(snowMesh);
  // shoulders and hat of Santa get a dusting too
  for (const side of [1, -1]) { const s = mesh(new THREE.SphereGeometry(0.1, 14, 10), M.snow, santa); s.position.set(-0.02, 1.34, side * 0.38); s.scale.set(1.1, 0.4, 1.1); }

  /* ---------------- ground shadow ---------------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.004; return m;
  })();
  scene.add(blob);

  /* ---------------- camera, size, controls ---------------- */
  const TARGET = new THREE.Vector3(0, 0.95, 0);
  const HOME_YAW = -1.0, HOME_PITCH = 0.3;
  let yaw = HOME_YAW, pitch = HOME_PITCH;
  let targetYaw = yaw, targetPitch = pitch, velYaw = 0, velPitch = 0;
  let dragging = false, lastX = 0, lastY = 0, lastMove = 0, lastInput = -1e9;
  let dist = 8;

  function resize() {
    const w = Math.max(stage.clientWidth, 10), h = Math.max(stage.clientHeight, 10);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const R = 2.05;                                           // radius of the model, so it fits at every angle
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    dist = R / Math.sin(Math.min(vHalf, hHalf)) * 0.88;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(stage);

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true; velYaw = velPitch = 0; lastX = e.clientX; lastY = e.clientY; lastInput = performance.now();
    stage.classList.add('is-dragging');
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    targetYaw += dx * 0.011;
    targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.004, 0.04, 0.85);
    velYaw = dx * 0.006; velPitch = 0;
    lastMove = lastInput = performance.now();
  });
  const stopDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    if (performance.now() - lastMove > 90) velYaw = 0;
    lastInput = performance.now();
    stage.classList.remove('is-dragging');
    try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  stage.addEventListener('pointerup', stopDrag);
  stage.addEventListener('pointercancel', stopDrag);
  stage.addEventListener('lostpointercapture', () => { dragging = false; stage.classList.remove('is-dragging'); });
  stage.addEventListener('dblclick', () => { targetYaw = HOME_YAW + Math.round((targetYaw - HOME_YAW) / (Math.PI * 2)) * Math.PI * 2; targetPitch = HOME_PITCH; velYaw = 0; lastInput = performance.now(); });
  holder.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.5 : 0.25;
    if (e.key === 'ArrowLeft') targetYaw -= step;
    if (e.key === 'ArrowRight') targetYaw += step;
    if (e.key === 'ArrowUp') targetPitch = THREE.MathUtils.clamp(targetPitch - 0.08, 0.04, 0.85);
    if (e.key === 'ArrowDown') targetPitch = THREE.MathUtils.clamp(targetPitch + 0.08, 0.04, 0.85);
    if (e.key === 'Home') { targetYaw = HOME_YAW; targetPitch = HOME_PITCH; }
    lastInput = performance.now();
  });

  /* ---------------- render loop ---------------- */
  let visible = true, last = performance.now(), clock = 0, first = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(stage);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) { last = now; return; }
    const dt = Math.min((now - last) / 1000, 0.05); last = now; clock += dt;
    const k60 = dt * 60;                                       // same feel at any frame rate
    if (!dragging) {
      targetYaw += velYaw * k60; velYaw *= Math.pow(0.94, k60); if (Math.abs(velYaw) < 0.0004) velYaw = 0;
      // when nobody touches it, it slowly turns by itself so it is clear that it is 3D
      if (!reduceMotion && now - lastInput > 3500 && velYaw === 0) targetYaw += dt * 0.22;
    }
    yaw += (targetYaw - yaw) * (1 - Math.pow(1 - 0.14, k60));
    pitch += (targetPitch - pitch) * (1 - Math.pow(1 - 0.12, k60));
    model.rotation.y = yaw;
    model.position.y = reduceMotion ? 0 : 0.05 + Math.sin(clock * 1.3) * 0.035;      // hovers a little
    model.rotation.z = reduceMotion ? 0 : Math.sin(clock * 0.9) * 0.012;
    lanternLights.forEach((l, i) => { l.intensity = 2.2 + Math.sin(clock * 5 + i * 2) * 0.18; });
    camera.position.set(TARGET.x, TARGET.y + Math.sin(pitch) * dist, TARGET.z + Math.cos(pitch) * dist);
    camera.lookAt(TARGET);
    renderer.render(scene, camera);
    if (first) { first = false; stage.classList.add('has-3d'); }
  }
  requestAnimationFrame(frame);
  window.__santa3d = { scene, model, camera, setView(y, p) { targetYaw = yaw = y; targetPitch = pitch = p; lastInput = performance.now(); velYaw = 0; } };
}
