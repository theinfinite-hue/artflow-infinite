import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { state } from '../appState.js';
import { haptic, splashAt, uiSound } from '../ui/feedback.js';

const $ = (id) => document.getElementById(id);

let shapeIdCounter = 1;

function createShapeMesh(type, color1, color2, brightness) {
  const group = new THREE.Group();
  group.userData = { type, id: shapeIdCounter++, name: type, reactive: true };
  const mat = (c, wire = true) =>
    new THREE.MeshBasicMaterial({
      color: c,
      wireframe: wire,
      transparent: true,
      opacity: brightness
    });

  if (type === 'metatron') {
    const pts = [new THREE.Vector3(0, 0, 0)];
    for (let r = 1; r <= 2; r++)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        pts.push(new THREE.Vector3(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, 0));
      }
    const pairs = [];
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) pairs.push(pts[i], pts[j]);
    const geo = new THREE.BufferGeometry().setFromPoints(pairs);
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: color1, transparent: true, opacity: 0.75 })));
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), mat(color2)));
  } else if (type === 'flower') {
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 3;
      const x = i ? Math.cos(a) * 1.25 : 0;
      const y = i ? Math.sin(a) * 1.25 : 0;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.014, 6, 96),
        new THREE.MeshBasicMaterial({ color: i ? color1 : color2 })
      );
      ring.position.set(x, y, 0);
      group.add(ring);
    }
  } else if (type === 'icosahedron') {
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), mat(color1)));
  } else if (type === 'torus') {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(1.1 + i * 0.22, 0.014, 5, 100),
        new THREE.MeshBasicMaterial({ color: i % 2 ? color1 : color2 })
      );
      m.rotation.x = i * 0.28;
      group.add(m);
    }
  } else if (type === 'merkabah') {
    const a = new THREE.Mesh(new THREE.TetrahedronGeometry(1.9), mat(color1));
    const b = new THREE.Mesh(new THREE.TetrahedronGeometry(1.9), mat(color2));
    b.rotation.set(Math.PI, 0, Math.PI / 4);
    group.add(a, b);
  } else if (type === 'hypercube') {
    const a = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), mat(color1));
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), mat(color2));
    b.rotation.set(0.2, 0.2, 0.2);
    group.add(a, b);
    const v = [-1, 1];
    for (const x of v)
      for (const y of v)
        for (const z of v) {
          const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(x * 0.7, y * 0.7, z * 0.7),
              new THREE.Vector3(x * 1.3, y * 1.3, z * 1.3)
            ]),
            new THREE.LineBasicMaterial({ color: color1, transparent: true, opacity: 0.55 })
          );
          group.add(line);
        }
  } else if (type === 'sphere') {
    group.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 24), mat(color1)));
  } else if (type === 'box') {
    group.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat(color1)));
  } else if (type === 'octahedron') {
    group.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), mat(color1)));
  } else if (type === 'particles') {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(400 * 3);
    for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 6;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    group.add(
      new THREE.Points(
        g,
        new THREE.PointsMaterial({ color: color1, size: 0.04, transparent: true, opacity: 0.7 })
      )
    );
  } else {
    // fallback
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), mat(color1)));
  }

  // random gentle offset so multiple shapes don't stack
  group.position.set((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2);
  group.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
  group.scale.setScalar(0.7 + Math.random() * 0.5);
  return group;
}

export class VisualEngine {
  constructor(host) {
    this.host = host;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#05080f');
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
    this.camera.position.set(0, 0.6, 9);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
    host.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enabled = false; // toggled by tool

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.shapes = []; // { id, mesh, baseScale, ... }
    this.onShapeAdded = null;
    this.onShapeRemoved = null;
    this.onFrame = null;
    this.drawingPoints = [];
    this.drawLine = null;
    this.bgParticles = null;
    this.buildBackgroundParticles();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);

    // pointer interactions
    this.renderer.domElement.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.renderer.domElement.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.renderer.domElement.addEventListener('pointerup', (e) => this.onPointerUp(e));
  }

  buildBackgroundParticles() {
    if (this.bgParticles) {
      this.scene.remove(this.bgParticles);
      this.bgParticles.geometry.dispose();
      this.bgParticles.material.dispose();
    }
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(600 * 3);
    for (let i = 0; i < p.length; i++) p[i] = (Math.random() - 0.5) * 28;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.bgParticles = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0x37e5ef, size: 0.02, transparent: true, opacity: 0.35 })
    );
    this.scene.add(this.bgParticles);
  }

  addShape(type) {
    const c1 = new THREE.Color(state.primaryColor);
    const c2 = new THREE.Color(state.secondaryColor);
    const mesh = createShapeMesh(type, c1, c2, state.brightness);
    this.root.add(mesh);
    const entry = {
      id: mesh.userData.id,
      mesh,
      type,
      baseScale: mesh.scale.x,
      color1: state.primaryColor,
      color2: state.secondaryColor
    };
    this.shapes.push(entry);
    state.shapes = this.shapes;
    this.onShapeAdded?.(entry);
    this.updateShapeCount();
    this.select(entry.id);
    uiSound.whoosh();
    haptic(18);
    return entry;
  }

  select(id) {
    state.selectedId = id;
    this.shapes.forEach((s) => {
      s.mesh.traverse((o) => {
        if (o.material && o.material.opacity !== undefined) {
          o.material.opacity = s.id === id ? Math.min(1, state.brightness + 0.25) : state.brightness * 0.85;
        }
      });
    });
    const hud = $('selection-hud');
    if (id) {
      const s = this.shapes.find((x) => x.id === id);
      $('sel-name').textContent = s ? `${s.type} #${s.id}` : 'Shape';
      hud.hidden = false;
    } else {
      hud.hidden = true;
    }
  }

  deleteSelected() {
    if (!state.selectedId) return;
    const idx = this.shapes.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    const [removed] = this.shapes.splice(idx, 1);
    this.onShapeRemoved?.(removed);
    this.root.remove(removed.mesh);
    removed.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => m.dispose());
      }
    });
    state.selectedId = null;
    $('selection-hud').hidden = true;
    this.updateShapeCount();
    uiSound.click();
    haptic(25);
  }

  clearAll() {
    while (this.shapes.length) {
      state.selectedId = this.shapes[0].id;
      this.deleteSelected();
    }
  }

  applyColorToSelected(c1, c2) {
    const s = this.shapes.find((x) => x.id === state.selectedId);
    if (!s) return;
    s.color1 = c1;
    s.color2 = c2 || c1;
    const col1 = new THREE.Color(c1);
    const col2 = new THREE.Color(c2 || c1);
    let i = 0;
    s.mesh.traverse((o) => {
      if (o.material && o.material.color) {
        o.material.color = i++ % 2 === 0 ? col1 : col2;
      }
    });
    uiSound.tick();
    haptic(10);
  }

  updateShapeCount() {
    $('shape-count').textContent = `${this.shapes.length} shape${this.shapes.length === 1 ? '' : 's'}`;
  }

  setTool(tool) {
    state.tool = tool;
    this.controls.enabled = tool === 'orbit';
    document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    this.renderer.domElement.style.cursor =
      tool === 'draw' ? 'crosshair' : tool === 'brush' ? 'cell' : tool === 'orbit' ? 'grab' : 'default';
  }

  onPointerDown(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (state.tool === 'select' || state.tool === 'brush') {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.root.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && !obj.userData.id && obj.parent) obj = obj.parent;
        if (obj && obj.userData.id) {
          this.select(obj.userData.id);
          if (state.tool === 'brush') {
            this.applyColorToSelected(state.primaryColor, state.secondaryColor);
            splashAt(e.clientX, e.clientY, state.primaryColor);
          }
          haptic(8);
          return;
        }
      } else if (state.tool === 'select') {
        this.select(null);
      }
    }

    if (state.tool === 'draw') {
      this.drawingPoints = [];
      this._drawing = true;
      this.addDrawPoint(e);
    }
  }

  onPointerMove(e) {
    if (state.tool === 'draw' && this._drawing) {
      this.addDrawPoint(e);
    }
  }

  onPointerUp() {
    if (state.tool === 'draw' && this._drawing) {
      this._drawing = false;
      this.finalizeDrawing();
    }
  }

  addDrawPoint(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera({ x, y }, this.camera);
    // project onto z=0 plane
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const target = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, target);
    if (target) {
      this.drawingPoints.push(target.clone());
      if (this.drawLine) {
        this.root.remove(this.drawLine);
        this.drawLine.geometry.dispose();
      }
      if (this.drawingPoints.length > 1) {
        const geo = new THREE.BufferGeometry().setFromPoints(this.drawingPoints);
        this.drawLine = new THREE.Line(
          geo,
          new THREE.LineBasicMaterial({ color: state.primaryColor, linewidth: 2 })
        );
        this.root.add(this.drawLine);
      }
    }
  }

  finalizeDrawing() {
    if (this.drawingPoints.length < 3) {
      if (this.drawLine) {
        this.root.remove(this.drawLine);
        this.drawLine.geometry.dispose();
        this.drawLine = null;
      }
      this.drawingPoints = [];
      return;
    }
    // Convert path to a simple closed shape (line loop + optional fill approximation via tube)
    const curve = new THREE.CatmullRomCurve3(this.drawingPoints, true);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.min(120, this.drawingPoints.length * 2), 0.04, 6, true),
      new THREE.MeshBasicMaterial({
        color: state.primaryColor,
        wireframe: false,
        transparent: true,
        opacity: state.brightness
      })
    );
    tube.userData = { type: 'drawing', id: shapeIdCounter++, name: 'drawing', reactive: true };
    this.root.add(tube);
    const entry = {
      id: tube.userData.id,
      mesh: tube,
      type: 'drawing',
      baseScale: 1,
      color1: state.primaryColor,
      color2: state.secondaryColor
    };
    this.shapes.push(entry);
    this.onShapeAdded?.(entry);
    if (this.drawLine) {
      this.root.remove(this.drawLine);
      this.drawLine.geometry.dispose();
      this.drawLine = null;
    }
    this.drawingPoints = [];
    this.updateShapeCount();
    this.select(tube.userData.id);
    uiSound.whoosh();
    haptic(20);
  }

  bands(fft) {
    if (!fft) return { bass: 0, mid: 0, high: 0 };
    const avg = (a, b) => {
      let s = 0;
      for (let i = a; i < b; i++) s += fft[i] || 0;
      return s / Math.max(1, b - a) / 255;
    };
    return { bass: avg(1, 8), mid: avg(8, 48), high: avg(48, 160) };
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const fft = state.audio?.fft();
    const bands = this.bands(fft);
    this.onFrame?.(dt, bands);
    const active = state.visualMode !== 'independent';
    const pulse = state.visualMode === 'audio' && active ? 0 : Math.sin(t * Math.PI * 2 * state.pulse);
    const audioExpand = active ? bands.bass * state.bassMap : 0;

    this.shapes.forEach((s, i) => {
      const mesh = s.mesh;
      const scale = s.baseScale * (1 + audioExpand * 0.45 + pulse * 0.03 * state.depth);
      mesh.scale.setScalar(scale);
      mesh.rotation.y += dt * (0.06 + bands.mid * state.midMap * 0.7) * state.rotation * (i % 2 ? 1 : -0.85);
      mesh.rotation.x += dt * (0.03 + bands.high * state.highMap * 0.35);
      mesh.rotation.z = Math.sin(t * 0.11 + i) * 0.1 * state.depth;
    });

    if (this.bgParticles) {
      this.bgParticles.rotation.y -= dt * 0.02;
      this.bgParticles.rotation.x += dt * 0.008;
      this.bgParticles.material.opacity = 0.25 + bands.high * 0.35;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // readouts (shared)
    const lowEl = $('low-readout');
    if (lowEl) {
      // optional legacy readouts may not exist
    }
  }

  resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  screenshot() {
    const a = document.createElement('a');
    a.download = `artflow-infinite-${Date.now()}.png`;
    a.href = this.renderer.domElement.toDataURL('image/png');
    a.click();
  }
}
