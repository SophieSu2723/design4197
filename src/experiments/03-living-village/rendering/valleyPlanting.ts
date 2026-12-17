import * as THREE from 'three';
import { sampleNoise } from '../../../utils/noise';
import { riverX, terrainHeight } from '../landscape';
import type { VillagePalette } from './palette';

export function createValleyPlanting(expanded: boolean, seed: number, palette: VillagePalette) {
  const group = new THREE.Group();
  const gust = { value: 0 }, clock = { value: 0 };
  const east = expanded ? 40 : 20;
  const flowers: THREE.Vector3[] = [];
  const trees: THREE.Vector3[] = [], shrubs: THREE.Vector3[] = [], rocks: THREE.Vector3[] = [], grass: THREE.Vector3[] = [];
  let state = (seed ^ 0x8ebc6af1) >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };

  for (let z = -97; z < 99; z += 2.2) for (let x = -97; x < 99; x += 2.2) {
    const px = x + random() * 2, pz = z + random() * 2, roll = random();
    if (px >= -20 && px <= east && Math.abs(pz) <= 20) continue;
    const bank = Math.abs(px - riverX(pz));
    if (bank < 1.65) continue;
    const slope = Math.hypot(terrainHeight(px + .5, pz) - terrainHeight(px - .5, pz), terrainHeight(px, pz + .5) - terrainHeight(px, pz - .5));
    const point = new THREE.Vector3(px, terrainHeight(px, pz), pz);
    const grove = sampleNoise(px * .065 + 33, pz * .065 + 91, seed + 13, 'value', 2, .55, 2);
    const woodland = THREE.MathUtils.smoothstep(grove, -.18, .42);
    const fringe = Math.max(-20 - px, px - east, Math.abs(pz) - 20);
    const density = 1 - THREE.MathUtils.smoothstep(fringe, 9, 46);
    const damp = 1 - THREE.MathUtils.smoothstep(bank, 2, 9);
    if (bank > 3 && slope < .85 && roll < woodland * .54 + .04) trees.push(point);
    else if (roll > .94 - damp * .23 - Math.min(.15, slope * .1)) rocks.push(point);
    else if (slope < .8 && roll < woodland * .66 + .11 + damp * .14) shrubs.push(point);
    // Cluster small tufts in the near meadow. Keep the same seed stream across expansion.
    if (density && slope < .85 && roll > woodland * .38) {
      for (let j = 0; j < 5 * density; j++) {
        const angle = j * 2.4 + roll * 12, radius = .22 + j * .19;
        const x = px + Math.sin(angle) * radius, z = pz + Math.cos(angle) * radius;
        if ((x >= -20 && x <= east && Math.abs(z) <= 20) || Math.abs(x - riverX(z)) < 1.7) continue;
        const tuft = new THREE.Vector3(x, terrainHeight(x,z), z);
        grass.push(tuft);
        if (grove < -.15 && roll < .55 && j % 2 === 0) flowers.push(tuft);
      }
    }
  }

  const transform = new THREE.Object3D();
  const tint = new THREE.Color();
  const instance = (points: THREE.Vector3[], geometry: THREE.BufferGeometry, color: string,
    shape: [number, number, number], lift: number, sizes: number[], flexible = false, shadows = true) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .94 });
    if (flexible) material.onBeforeCompile = shader => {
      shader.uniforms.valleyGust = gust;
      shader.uniforms.valleyClock = clock;
      shader.vertexShader = 'uniform float valleyGust;\nuniform float valleyClock;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        transformed.x += valleyGust * (0.35 + 0.17 * sin(valleyClock * 2.3 + instanceMatrix[3].x * .4)) * max(0.0, position.y + .3);
      `);
    };
    const mesh = new THREE.InstancedMesh(geometry, material, points.length);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    points.forEach((point, i) => {
      const scale = sizes[i];
      transform.position.copy(point);
      transform.position.y += lift * scale;
      transform.rotation.set(0, (i * 2.4) % (Math.PI * 2), 0);
      transform.scale.set(shape[0] * scale, shape[1] * scale, shape[2] * scale);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      tint.setScalar(.82 + (i % 13) / 55);
      mesh.setColorAt(i, tint);
    });
    group.add(mesh);
  };
  const sizes = (points: THREE.Vector3[]) => points.map(point => {
    const hash = Math.imul(Math.floor(point.x * 1024) ^ seed, 1597334677)
      ^ Math.imul(Math.floor(point.z * 1024), 3812015801);
    return .68 + (hash >>> 0) / 4294967296 * .79;
  });
  const treeSizes = sizes(trees);
  instance(trees, new THREE.CylinderGeometry(.08, .18, 2.4, 7), '#856644', [1, 1, 1], 1.2, treeSizes);
  instance(trees, new THREE.SphereGeometry(1, 10, 8), palette.canopy, [1.18, .93, 1.10], 2.45, treeSizes, true);
  instance(trees, new THREE.SphereGeometry(1, 9, 7), palette.grass, [.81, .74, .91], 2.98, treeSizes, true);
  instance(shrubs, new THREE.SphereGeometry(1, 8, 6), palette.shrub, [.57, .37, .64], .25, sizes(shrubs), true);
  instance(rocks, new THREE.IcosahedronGeometry(1, 1), palette.stone, [.77, .48, .59], .12, sizes(rocks));
  instance(grass, new THREE.ConeGeometry(1, 2, 4), palette.grass, [.085, .21, .09], .14, sizes(grass), true, false);
  instance(flowers, new THREE.IcosahedronGeometry(1, 0), palette.flower, [.095,.07,.095], .36, sizes(flowers), true, false);
  return { group, gust, clock };
}
