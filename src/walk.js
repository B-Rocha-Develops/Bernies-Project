// First-person walkthrough: drag to look around, WASD / arrow keys (or the
// on-screen pad) to walk. Simple collision against walls and furniture.

import * as THREE from 'three';

export class Walk {
  constructor(camera, dom, getColliders) {
    this.camera = camera;
    this.dom = dom;
    this.getColliders = getColliders;
    this.enabled = false;
    this.yaw = 0; this.pitch = 0;
    this.keys = new Set();
    this.pad = { fwd: 0, turn: 0 };
    this.eye = 64;
    this.ray = new THREE.Raycaster();
    this.dragging = false;
    this.moved = 0;

    window.addEventListener('keydown', (e) => {
      if (!this.enabled || e.target.closest?.('input,textarea,select')) return;
      this.keys.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  start(x, z, floorY, yaw = 0) {
    this.enabled = true;
    this.floorY = floorY;
    this.camera.position.set(x, floorY + this.eye, z);
    this.yaw = yaw; this.pitch = -0.05;
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.applyRotation();
  }
  stop() { this.enabled = false; this.keys.clear(); }

  applyRotation() {
    this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch));
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  // pointer handlers are called by main.js (which owns pointer routing)
  pointerDown(e) { this.dragging = true; this.moved = 0; this.lx = e.clientX; this.ly = e.clientY; }
  pointerMove(e) {
    if (!this.dragging) return;
    const dx = e.clientX - this.lx, dy = e.clientY - this.ly;
    this.lx = e.clientX; this.ly = e.clientY;
    this.moved += Math.abs(dx) + Math.abs(dy);
    this.yaw += dx * 0.004;
    this.pitch += dy * 0.004;
    this.applyRotation();
  }
  pointerUp() { this.dragging = false; return this.moved; }

  blocked(from, dir, dist) {
    const cols = this.getColliders();
    for (const h of [this.eye - 4, 30, 12]) {
      this.ray.set(new THREE.Vector3(from.x, this.floorY + h, from.z), dir);
      this.ray.far = dist + 10;
      const hit = this.ray.intersectObjects(cols, true)[0];
      if (hit) return true;
    }
    return false;
  }

  update(dt) {
    if (!this.enabled) return;
    const k = this.keys;
    let f = this.pad.fwd, s = 0, turn = this.pad.turn;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyA')) s -= 1;
    if (k.has('KeyD')) s += 1;
    if (k.has('ArrowLeft') || k.has('KeyQ')) turn -= 1;
    if (k.has('ArrowRight') || k.has('KeyE')) turn += 1;
    if (turn) { this.yaw -= turn * dt * 1.6; this.applyRotation(); }
    if (!f && !s) return;
    const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? 110 : 55) * dt;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = fwd.multiplyScalar(f).add(right.multiplyScalar(s));
    if (move.lengthSq() > 1) move.normalize();
    move.multiplyScalar(speed);
    const pos = this.camera.position;
    // try full move, then slide along each axis
    for (const m of [move, new THREE.Vector3(move.x, 0, 0), new THREE.Vector3(0, 0, move.z)]) {
      const d = m.length();
      if (d < 1e-4) continue;
      if (!this.blocked(pos, m.clone().normalize(), d)) { pos.add(m); break; }
    }
  }
}
