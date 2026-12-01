import * as THREE from 'three';
import { riverBed, riverX, terrainHeight } from '../landscape';

export function createWaterMesh() {
  const material = new THREE.MeshStandardMaterial({ color: '#47968c', roughness: 0.35, transparent: true, opacity: 0.79, side: THREE.DoubleSide });
  const clock = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.riverClock = clock;
    shader.vertexShader = 'varying vec2 riverPoint;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nriverPoint = position.xz;');
    shader.fragmentShader = 'uniform float riverClock;\nvarying vec2 riverPoint;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float waves = sin(riverPoint.y * 3.9 + sin(riverPoint.x * 4.1) * 1.2 + riverClock * 2.1);
      float breaks = sin(riverPoint.x * 11.1 + riverPoint.y * 2.3 - riverClock * .85);
      float glint = smoothstep(.83, 1., waves) * smoothstep(.22, .93, breaks);
      diffuseColor.rgb *= .88 + .12 * sin(riverPoint.y * .85 + riverPoint.x * .48);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.80,.66), glint * .34);
    `);
  };
  const water = new THREE.Mesh(new THREE.BufferGeometry(), material);
  water.userData.clock = clock;
  water.castShadow = false;
  water.receiveShadow = true;
  return water;
}

export function updateRiverSurface(water: THREE.Mesh, riverLevel: number) {
  const vertices: number[] = [], indices: number[] = [];
  for (let i = 0; i <= 512; i++) {
    const z = i * 0.4 - 104, center = riverX(z), y = riverBed(z) + riverLevel;
    for (const sign of [-1, 1]) {
      let width = 0.1;
      while (width < 5 && terrainHeight(center + sign * width, z) < y) width += 0.05;
      vertices.push(center + sign * width, y + 0.01, z);
    }
    if (i < 512) { const j = i * 2; indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  water.geometry.dispose();
  water.geometry = geometry;
}
