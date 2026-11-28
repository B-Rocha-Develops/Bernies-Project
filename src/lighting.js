// Lighting rig. The point of the presets is paint testing: the same color looks
// very different under noon daylight, overcast light, and 2700K bulbs at night.

import * as THREE from 'three';
import { kelvinToRGB } from './materials.js';
import { polygonCentroid, ceilingAt } from './house-model.js';

export const LIGHT_PRESETS = {
  'Daylight + lights on (listing look)': { sun: 2.2, sunTemp: 5800, sunAz: 200, sunEl: 50, sky: 2.2, skyTemp: 6800, bulbs: true, bulbTemp: 4300, bulb: 0.45, exposure: 1.05 },
  'Midday sun': { sun: 2.6, sunTemp: 5800, sunAz: 200, sunEl: 55, sky: 2.2, skyTemp: 7500, bulbs: false, bulbTemp: 2700, bulb: 1, exposure: 1.0 },
  'Morning (east)': { sun: 2.0, sunTemp: 4800, sunAz: 100, sunEl: 22, sky: 2.0, skyTemp: 8000, bulbs: false, bulbTemp: 2700, bulb: 1, exposure: 1.05 },
  'Golden hour (west)': { sun: 1.9, sunTemp: 3300, sunAz: 265, sunEl: 10, sky: 1.4, skyTemp: 6500, bulbs: false, bulbTemp: 2700, bulb: 1, exposure: 1.1 },
  'Overcast': { sun: 0.25, sunTemp: 6500, sunAz: 200, sunEl: 50, sky: 3.0, skyTemp: 7000, bulbs: false, bulbTemp: 2700, bulb: 1, exposure: 1.1 },
  'Evening – 2700K warm bulbs': { sun: 0, sunTemp: 6500, sunAz: 200, sunEl: 50, sky: 0.15, skyTemp: 9000, bulbs: true, bulbTemp: 2700, bulb: 1.2, exposure: 1.1 },
  'Evening – 3000K soft white': { sun: 0, sunTemp: 6500, sunAz: 200, sunEl: 50, sky: 0.15, skyTemp: 9000, bulbs: true, bulbTemp: 3000, bulb: 1.2, exposure: 1.1 },
  'Evening – 4000K cool white': { sun: 0, sunTemp: 6500, sunAz: 200, sunEl: 50, sky: 0.15, skyTemp: 9000, bulbs: true, bulbTemp: 4000, bulb: 1.2, exposure: 1.1 },
  'Evening – 5000K daylight bulbs': { sun: 0, sunTemp: 6500, sunAz: 200, sunEl: 50, sky: 0.15, skyTemp: 9000, bulbs: true, bulbTemp: 5000, bulb: 1.2, exposure: 1.1 },
};
export const DEFAULT_LIGHTING = { preset: 'Daylight + lights on (listing look)', ...LIGHT_PRESETS['Daylight + lights on (listing look)'] };

export class Lighting {
  constructor(scene) {
    this.scene = scene;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f72, 1);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.15);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.8;
    this.bulbs = new THREE.Group();
    scene.add(this.hemi, this.ambient, this.sun, this.sun.target, this.bulbs);
  }

  /** Fit sun shadow camera to the house; place room bulbs for the visible levels. */
  setHouse(house, visibleLevelIds) {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const L of house.levels) {
      for (const w of L.walls) for (const p of [w.a, w.b]) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]); }
      minY = Math.min(minY, L.elevation); maxY = Math.max(maxY, L.elevation + L.height);
    }
    if (!Number.isFinite(minX)) { minX = minZ = 0; maxX = maxZ = 240; minY = 0; maxY = 96; }
    this.center = new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    this.radius = Math.max(maxX - minX, maxZ - minZ, maxY - minY) * 0.75 + 60;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -this.radius; cam.right = cam.top = this.radius;
    cam.near = 1; cam.far = this.radius * 4;
    cam.updateProjectionMatrix();

    this.bulbs.clear();
    for (const L of house.levels) {
      if (!visibleLevelIds.includes(L.id)) continue;
      for (const r of L.rooms) {
        const [cx, cz] = polygonCentroid(r.points);
        const light = new THREE.PointLight(0xffffff, 1, 0, 2);
        const ch = ceilingAt(r, cx, cz);
        light.position.set(cx, L.elevation + ch - 10, cz);
        light.userData.area = r.area;
        light.userData.h = ch - 10;
        this.bulbs.add(light);
      }
    }
  }

  apply(s) {
    // Eyes partially white-balance to the light they're in, so blend the raw
    // blackbody color ~40% toward neutral (a camera on "daylight" WB would show the full tint).
    const adapt = (k) => kelvinToRGB(k).lerp(new THREE.Color(1, 1, 1), 0.4);
    const sunColor = adapt(s.sunTemp);
    this.sun.color.copy(sunColor);
    this.sun.intensity = s.sun;
    this.sun.visible = s.sun > 0.01;
    const az = THREE.MathUtils.degToRad(s.sunAz), el = THREE.MathUtils.degToRad(s.sunEl);
    // azimuth: 0 = north (−y, the front of the plan, "up" on the page), clockwise
    const c = this.center || new THREE.Vector3();
    const R = (this.radius || 400) * 2;
    this.sun.position.set(c.x + Math.sin(az) * Math.cos(el) * R, c.y + Math.sin(el) * R, c.z - Math.cos(az) * Math.cos(el) * R);
    this.sun.target.position.copy(c);
    this.hemi.color.copy(adapt(s.skyTemp));
    this.hemi.groundColor.set(0xdedbd6); // light bounced off floors & walls (near-neutral)
    this.hemi.intensity = s.sky;
    // bulbs also bounce off floors/walls onto ceilings: approximate with tinted ambient
    // fill light: neutral in daytime, bulb-tinted at night
    const day = s.sun > 0.5 || s.sky > 1;
    this.ambient.color.copy(s.bulbs && !day ? adapt(s.bulbTemp) : new THREE.Color(1, 1, 1));
    this.ambient.intensity = day ? 0.35 : s.bulbs ? 0.1 + 0.3 * s.bulb : 0.05;
    const bc = adapt(s.bulbTemp);
    for (const b of this.bulbs.children) {
      b.visible = !!s.bulbs;
      b.color.copy(bc);
      // ~constant illuminance at the floor regardless of ceiling height; scale with room size
      const h = b.userData.h || 86;
      b.intensity = s.bulb * h * h * 0.75 * Math.min(2, Math.max(0.7, Math.sqrt(b.userData.area / 20000)));
    }
  }
}
