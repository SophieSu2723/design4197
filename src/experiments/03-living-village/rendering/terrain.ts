import * as THREE from 'three';
import type { Ecology } from '../simulation';
import type { Landscape } from '../landscape';
import { cellIndex, riverX, terrainHeight } from '../landscape';
import { sampleNoise } from '../../../utils/noise';
import type { VillagePalette } from './palette';

export function createTerrainMesh(expanded = false) {
  const geometry = new THREE.PlaneGeometry(expanded ? 60 : 40, 40, expanded ? 192 : 128, 128);
  geometry.rotateX(-Math.PI / 2);
  if (expanded) geometry.translate(10, 0, 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setY(i, terrainHeight(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(position.count * 3), 3));
  const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  terrain.castShadow = true;
  terrain.receiveShadow = true;
  return terrain;
}

function landColor(color: THREE.Color, dry: THREE.Color, wet: THREE.Color, stone: THREE.Color, shore: THREE.Color,
  x: number, z: number, moisture: number, slope: number) {
  const patch = sampleNoise(x * .13 + 81, z * .13 + 17, 7, 'value', 3, .48, 2);
  const channel = Math.abs(x - riverX(z));
  color.copy(dry).lerp(wet, THREE.MathUtils.clamp(.27 + moisture * .35 + patch * .43, 0, 1));
  color.lerp(stone, THREE.MathUtils.smoothstep(slope, .44, .84) * .70);
  color.lerp(shore, (1 - THREE.MathUtils.smoothstep(channel, 1.1, 3.4)) * .75);
}

export function updateTerrainColors(terrain: THREE.Mesh, ecology: Ecology, landscape: Landscape, palette: VillagePalette, showSoil = false) {
  const positions = terrain.geometry.attributes.position;
  const colors = terrain.geometry.attributes.color;
  const color = new THREE.Color();
  const dry = new THREE.Color(showSoil ? '#b97d39' : palette.dry);
  const wet = new THREE.Color(showSoil ? '#287ab4' : palette.wet);
  const stone = new THREE.Color(palette.stone), shore = new THREE.Color(palette.shore);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i), cell = ecology.cells[cellIndex(x, z)];
    if (showSoil) color.copy(dry).lerp(wet, cell.soilMoisture);
    else landColor(color, dry, wet, stone, shore, x, z, cell.soilMoisture, landscape.cells[cellIndex(x, z)].slope);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  colors.needsUpdate = true;
}

/** Visual continuation outside the ecology grid. The inner edge uses the same elevation function. */
export function createValleySurroundings(expanded: boolean, palette: VillagePalette) {
  const east = expanded ? 40 : 20;
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const dry = new THREE.Color(palette.dry), wet = new THREE.Color(palette.wet);
  const stone = new THREE.Color(palette.stone), shore = new THREE.Color(palette.shore);
  const tint = new THREE.Color();
  const columns = [[-100, -20, 96], [-20, east, expanded ? 192 : 128], [east, 105, 96]];
  const rows = [[-105, -20, 100], [-20, 20, 128], [20, 105, 100]];
  for (let row = 0; row < rows.length; row++) for (let column = 0; column < columns.length; column++) {
    if (row === 1 && column === 1) continue;
    const [left, right, segmentsX] = columns[column], [back, front, segmentsZ] = rows[row];
    const geometry = new THREE.PlaneGeometry(right - left, front - back, segmentsX, segmentsZ);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate((left + right) / 2, 0, (back + front) / 2);
    const points = geometry.attributes.position, colors = [];
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), z = points.getZ(i);
      points.setY(i, terrainHeight(x, z));
      const slope = Math.atan(Math.hypot(terrainHeight(x + .25, z) - terrainHeight(x - .25, z),
        terrainHeight(x, z + .25) - terrainHeight(x, z - .25)) * 2);
      landColor(tint, dry, wet, stone, shore, x, z, .55, slope);
      colors.push(tint.r, tint.g, tint.b);
    }
    geometry.computeVertexNormals();
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
