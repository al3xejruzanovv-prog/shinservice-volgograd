/* ШинСервис — интерактивная 3D-сцена на главной (THREE r128 UMD) */
(function () {
  'use strict';

  if (!window.THREE) { return; }

  var container = document.getElementById('scene3d');
  if (!container) { return; }

  var REDUCED = false;
  try {
    REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { REDUCED = false; }

  /* ---------- Рендерер / сцена / камера ---------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch (e) {
    return; /* WebGL недоступен — сцена не критична */
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x1a1f26, 1);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1f26);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  var TARGET = new THREE.Vector3(0, 0.75, 0);

  /* ---------- Свет ---------- */
  var keyLight = new THREE.DirectionalLight(0xfff0e0, 1.05);
  keyLight.position.set(6, 9, 5);
  scene.add(keyLight);

  scene.add(new THREE.AmbientLight(0x3d4350, 0.9));

  var rimLight = new THREE.DirectionalLight(0x6a7b96, 0.4);
  rimLight.position.set(-6, 4, -7);
  scene.add(rimLight);

  /* ---------- Материалы ---------- */
  var bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1f3a5f, metalness: 0.6, roughness: 0.35
  });
  var glassMat = new THREE.MeshStandardMaterial({
    color: 0x14181d, metalness: 0.4, roughness: 0.2
  });
  var trimMat = new THREE.MeshStandardMaterial({
    color: 0x23272e, metalness: 0.3, roughness: 0.6
  });
  var headMat = new THREE.MeshStandardMaterial({
    color: 0xdfe8f2, emissive: 0xbfd0e0, emissiveIntensity: 0.9, roughness: 0.3
  });
  var tailMat = new THREE.MeshStandardMaterial({
    color: 0x8a1414, emissive: 0x8a1414, emissiveIntensity: 0.7, roughness: 0.4
  });
  var tireMat = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.9, metalness: 0.0 });
  var rimMat = new THREE.MeshStandardMaterial({
    color: 0xb9c0c8, metalness: 0.85, roughness: 0.3, emissive: 0x000000
  });

  /* ---------- Кузов ---------- */
  var car = new THREE.Group();

  function bodyProfile() {
    var s = new THREE.Shape();
    s.moveTo(2.35, 0.42);          /* передний бампер, низ */
    s.lineTo(2.42, 0.62);          /* бампер */
    s.lineTo(2.40, 0.86);          /* капот, перед */
    s.lineTo(1.35, 1.00);          /* капот */
    s.lineTo(0.45, 1.38);          /* лобовое стекло → крыша */
    s.lineTo(-0.75, 1.36);         /* крыша */
    s.lineTo(-1.75, 1.02);         /* заднее стекло */
    s.lineTo(-2.32, 0.95);        /* багажник */
    s.lineTo(-2.40, 0.75);        /* задний бампер */
    s.lineTo(-2.30, 0.42);        /* низ сзади */
    s.lineTo(2.35, 0.42);
    return s;
  }

  function cabinProfile() {
    var s = new THREE.Shape();
    s.moveTo(1.28, 1.00);
    s.lineTo(0.46, 1.41);         /* лобовое */
    s.lineTo(-0.74, 1.39);         /* крыша */
    s.lineTo(-1.68, 1.03);        /* заднее стекло */
    s.lineTo(1.28, 1.00);
    return s;
  }

  var BODY_W = 1.72;

  var bodyGeo = new THREE.ExtrudeGeometry(bodyProfile(), {
    depth: BODY_W, steps: 1, bevelEnabled: true,
    bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2
  });
  bodyGeo.translate(0, 0, -BODY_W / 2);
  var bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.userData.hotspot = 'body';
  car.add(bodyMesh);

  var CABIN_W = BODY_W + 0.06; /* чуть шире кузова — виден «стеклянный» пояс */
  var cabinGeo = new THREE.ExtrudeGeometry(cabinProfile(), {
    depth: CABIN_W, steps: 1, bevelEnabled: true,
    bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1
  });
  cabinGeo.translate(0, 0, -CABIN_W / 2);
  var cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.userData.hotspot = 'body';
  car.add(cabinMesh);

  function box(w, h, d, mat) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  }

  /* Пороги */
  var sillL = box(3.0, 0.14, 0.10, trimMat);
  sillL.position.set(0, 0.40, BODY_W / 2 - 0.02);
  car.add(sillL);
  var sillR = sillL.clone();
  sillR.position.z = -BODY_W / 2 + 0.02;
  car.add(sillR);

  /* Бамперы */
  var bumpF = box(0.16, 0.30, BODY_W - 0.06, trimMat);
  bumpF.position.set(2.40, 0.55, 0);
  car.add(bumpF);
  var bumpR = box(0.16, 0.30, BODY_W - 0.06, trimMat);
  bumpR.position.set(-2.40, 0.55, 0);
  car.add(bumpR);

  /* Решётка */
  var grille = box(0.05, 0.16, 0.9, new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.8 }));
  grille.position.set(2.47, 0.80, 0);
  car.add(grille);

  /* Фары («ангельские глазки») */
  [-1, 1].forEach(function (side) {
    var lamp = box(0.10, 0.12, 0.34, headMat);
    lamp.position.set(2.44, 0.86, side * 0.58);
    car.add(lamp);
  });

  /* Задние фонари */
  [-1, 1].forEach(function (side) {
    var lamp = box(0.08, 0.14, 0.38, tailMat);
    lamp.position.set(-2.42, 0.84, side * 0.58);
    car.add(lamp);
  });

  /* Зеркала */
  [-1, 1].forEach(function (side) {
    var m = box(0.16, 0.10, 0.20, trimMat);
    m.position.set(0.82, 1.06, side * (BODY_W / 2 + 0.08));
    car.add(m);
  });

  /* Антенна-«плавник» */
  var fin = box(0.28, 0.12, 0.05, trimMat);
  fin.position.set(-1.95, 1.10, 0);
  car.add(fin);

  /* ---------- Колёса ---------- */
  var wheels = [];

  function makeWheel(radius, width) {
    var g = new THREE.Group();       /* позиционируется и поворачивается */
    var spinner = new THREE.Group(); /* вращается вокруг оси */
    g.add(spinner);

    var tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 28),
      tireMat
    );
    spinner.add(tire);

    var rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 24),
      rimMat
    );
    spinner.add(rim);

    for (var i = 0; i < 5; i++) {
      var spoke = box(width * 0.9, radius * 1.1, 0.05, rimMat);
      spoke.rotation.y = (i / 5) * Math.PI * 2;
      spinner.add(spoke);
    }

    var cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, width + 0.06, 12),
      rimMat
    );
    spinner.add(cap);

    g.userData.hotspot = 'wheel';
    g.userData.spinner = spinner;
    g.userData.rimMat = rimMat;
    wheels.push(g);
    return g;
  }

  var AXLE_F = 1.45, AXLE_R = -1.45;
  var TRACK = 0.80;

  [[AXLE_F, 0.34, 0.25], [AXLE_R, 0.37, 0.30]].forEach(function (cfg) {
    var x = cfg[0], r = cfg[1], w = cfg[2];
    [-1, 1].forEach(function (side) {
      var wheel = makeWheel(r, w);
      wheel.rotation.x = Math.PI / 2;  /* ось цилиндра → вдоль Z */
      wheel.position.set(x, r, side * TRACK);
      car.add(wheel);
    });
  });

  scene.add(car);

  /* ---------- Пол ---------- */
  var floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  var grid = new THREE.GridHelper(30, 30, 0x2e343e, 0x272c34);
  grid.position.y = 0.002;
  scene.add(grid);

  /* ---------- Орбитальное управление (без OrbitControls) ---------- */
  var theta = 0.9;
  var phi = 1.18;               /* от вертикали */
  var radius = 11.2;
  var RADIUS_MIN = 4, RADIUS_MAX = 16;
  var PHI_MIN = 0.45, PHI_MAX = 1.42;

  var pointers = {};             /* pointerId -> {x,y} */
  var dragStart = null;
  var dragging = false;
  var lastPinchDist = 0;
  var idleTimer = 0;             /* мс с последнего взаимодействия */

  function applyCamera() {
    var sp = Math.sin(phi), cp = Math.cos(phi);
    camera.position.set(
      TARGET.x + radius * sp * Math.sin(theta),
      TARGET.y + radius * cp,
      TARGET.z + radius * sp * Math.cos(theta)
    );
    camera.lookAt(TARGET);
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var el = renderer.domElement;

  el.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    dragStart = { x: e.clientX, y: e.clientY, theta: theta, phi: phi };
    dragging = false;
    lastPinchDist = 0;
    idleTimer = 0;
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', function (e) {
    var ids = Object.keys(pointers);

    if (!pointers[e.pointerId]) {
      /* простой hover — курсор по колёсам */
      updateHover(e);
      return;
    }

    pointers[e.pointerId].x = e.clientX;
    pointers[e.pointerId].y = e.clientY;
    idleTimer = 0;

    if (ids.length >= 2) {
      /* pinch-zoom двумя пальцами */
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDist > 0) {
        radius = clamp(radius * (lastPinchDist / d), RADIUS_MIN, RADIUS_MAX);
      }
      lastPinchDist = d;
      dragging = true;
      return;
    }

    if (!dragStart) { return; }
    var dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) { dragging = true; }
    if (dragging) {
      theta = dragStart.theta - dx * 0.006;
      phi = clamp(dragStart.phi - dy * 0.005, PHI_MIN, PHI_MAX);
    }
  });

  function endPointer(e) {
    var wasClick = !dragging && dragStart;
    delete pointers[e.pointerId];
    lastPinchDist = 0;
    if (!Object.keys(pointers).length) {
      dragStart = null;
      dragging = false;
    }
    if (wasClick) { handleClick(e); }
  }
  el.addEventListener('pointerup', endPointer);
  el.addEventListener('pointercancel', endPointer);

  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    radius = clamp(radius * (e.deltaY > 0 ? 1.1 : 0.9), RADIUS_MIN, RADIUS_MAX);
    idleTimer = 0;
  }, { passive: false });

  /* ---------- Райкаст ---------- */
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2();

  function castAt(clientX, clientY) {
    var rect = el.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects([car], true);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object, hop = null;
      while (o && !hop) {
        if (o.userData && o.userData.hotspot) { hop = o.userData.hotspot; }
        o = o.parent;
      }
      if (hop === 'wheel') { return 'wheel'; }
      if (hop === 'body') { return 'body'; }
    }
    return null;
  }

  function handleClick(e) {
    var hit = castAt(e.clientX, e.clientY);
    if (hit === 'wheel' && window.__openModal) { window.__openModal('modal-tire'); }
    else if (hit === 'body' && window.__openModal) { window.__openModal('modal-car'); }
  }

  function updateHover(e) {
    var hit = castAt(e.clientX, e.clientY);
    el.style.cursor = hit === 'wheel' ? 'pointer' : 'grab';
    /* лёгкая подсветка дисков при hover колеса */
    for (var i = 0; i < wheels.length; i++) {
      var m = wheels[i].userData.rimMat;
      m.emissive.setHex(hit === 'wheel' ? 0x30150c : 0x000000);
    }
  }

  /* ---------- Resize ---------- */
  function resize() {
    var w = container.clientWidth || 1;
    var h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(container);
  } else {
    window.addEventListener('resize', resize);
  }

  /* ---------- Цикл анимации ---------- */
  var visible = true;
  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden;
  });

  var clock = new THREE.Clock();

  function frame() {
    if (visible && container.isConnected) {
      var dt = clock.getDelta();
      idleTimer += dt * 1000;

      if (!REDUCED && idleTimer > 3000) {
        theta += 0.0012;
        for (var i = 0; i < wheels.length; i++) {
          wheels[i].userData.spinner.rotation.y -= 0.01;
        }
      }
      applyCamera();
      renderer.render(scene, camera);
    } else {
      clock.getDelta(); /* сброс накопленной дельты */
    }
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
})();
