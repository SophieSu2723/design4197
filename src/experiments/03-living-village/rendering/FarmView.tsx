import { createValleyPlanting } from './valleyPlanting';
import { addResidentModel } from './resident';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { WorldState } from '../simulation';
import { Point, walkingHeight, bridgeZ, VillagerState } from '../population';
import { farmPosition, housePosition, riverX, riverBed, terrainHeight } from '../landscape';
import { createTerrainMesh, createValleySurroundings, updateTerrainColors } from './terrain';
import { createWaterMesh, updateRiverSurface } from './water';
import { createVegetation, grassGeometry, updateVegetation, VegetationRenderEntry, animateVegetation } from './vegetation';
import { createLandmarks, updateLandmarks, updateWalkedPaths, LandmarkEntries } from './exploration';
import { followsWornTrail, trailFootprint } from '../trails';
import { foragingRules } from '../foraging';
import { developmentOf, shopPosition } from '../development';
import { drawDevelopment } from './development';
import { villagePalettes } from './palette';
import type { PaletteName } from './palette';

const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
interface SceneState {
  root: THREE.Group; people: THREE.Group; bakery: THREE.Group; debug: THREE.Group; terrain: THREE.Mesh; water: THREE.Mesh; crops: THREE.Group;
  vegetation: VegetationRenderEntry[];
  camera: THREE.PerspectiveCamera; controls: OrbitControls;
  walkedPaths: THREE.Mesh; landmarks: LandmarkEntries;
  infrastructure: THREE.Group; bridgePlanks: THREE.Mesh[]; bridgeRails: THREE.Group; roofMaterial: THREE.MeshStandardMaterial;
}
export type CameraView = 'overview' | 'su' | 'mina' | 'farm' | 'bridge' | 'east' | 'ridge' | 'shop' | 'free';
export type DragMode = 'move' | 'orbit';
function dispose(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  root.traverse(object => { if (object instanceof THREE.Line) { geometries.add(object.geometry); materials.add(object.material as THREE.Material); } if (object instanceof THREE.Sprite) { object.material.map?.dispose(); materials.add(object.material); } if (object instanceof THREE.Mesh) { geometries.add(object.geometry); (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => materials.add(m)); } });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
}
interface FarmViewProps {
  world: WorldState;
  selected: number;
  onSelect: (id: number) => void;
  selectedResident?: VillagerState['id'];
  onSelectResident: (id: VillagerState['id']) => void;
  wireframe?: boolean;
  showTarget?: boolean;
  showSoil?: boolean;
  memory?: boolean;
  showTrails?: boolean;
  showLandmarkLabels?: boolean;
  paletteName?: PaletteName;
  cameraView?: CameraView;
  dragMode?: DragMode;
  onManualCamera?: () => void;
  resetKey?: number;
  onPlace?: (point: Point) => void;
  onSelectPlace?: (place: 'bridge' | 'shop') => void;
}

export default function FarmView({ world, selected, onSelect, selectedResident, onSelectResident, wireframe = false, showTarget = false, showSoil = false, memory = false, showTrails = true, showLandmarkLabels = true, paletteName = 'meadow', cameraView = 'overview', dragMode = 'move', onManualCamera, resetKey = 0, onPlace, onSelectPlace }: FarmViewProps) {
  const host = useRef<HTMLDivElement>(null), view = useRef<SceneState | null>(null);
  const selectRef = useRef(onSelect); selectRef.current = onSelect;
  const selectResidentRef = useRef(onSelectResident); selectResidentRef.current = onSelectResident;
  const placementRef = useRef({ active: world.population.placementMode, onPlace }); placementRef.current = { active: world.population.placementMode, onPlace };
  const selectPlaceRef = useRef(onSelectPlace); selectPlaceRef.current = onSelectPlace;
  const settlement = world.population.settlement;
  const [error, setError] = useState(false);
  const landscape = world.landscape;
  const worldRef = useRef(world); worldRef.current = world;
  const cameraViewRef = useRef(cameraView); cameraViewRef.current = cameraView;
  const valleyPlanting = useRef<ReturnType<typeof createValleyPlanting> | null>(null);
  const palette = villagePalettes[paletteName];
  const paletteRef = useRef(palette); paletteRef.current = palette;
  const manualCameraRef = useRef(onManualCamera); manualCameraRef.current = onManualCamera;
  const lastCamera = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    const container = host.current!; let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { setError(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', 'Living valley map. Click a resident or farm plot to inspect.');
    renderer.domElement.setAttribute('aria-describedby', 'village-map-caption');
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const sky = new THREE.Color(paletteRef.current.sky), stormSky = new THREE.Color('#7d91a5');
    const sunColor = new THREE.Color(), stormSun = new THREE.Color('#abc2df');
    scene.background = sky;
    const haze = new THREE.Fog(sky, landscape.expanded ? 105 : 91, landscape.expanded ? 180 : 165);
    scene.fog = haze;
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200); camera.position.set(32, 31, 40);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.screenSpacePanning = false;
    controls.zoomToCursor = true;
    controls.target.set(-2, 1, 0);
    controls.minDistance = 8;
    controls.maxDistance = 112;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.cursor.set(landscape.expanded ? 8 : -2, 1, 0);
    controls.maxTargetRadius = 75;
    if (cameraViewRef.current === 'free' && lastCamera.current) {
      camera.position.copy(lastCamera.current.position);
      controls.target.copy(lastCamera.current.target);
    }
    controls.update();
    const ambient = new THREE.HemisphereLight(0xfffaf0, 0x91a58d, 1.6);
    scene.add(ambient);
    const light = new THREE.DirectionalLight(0xffefd3, 2.4); light.position.set(-24, 32, 16); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); Object.assign(light.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 90 }); light.shadow.bias = -0.001; scene.add(light);
    const root = new THREE.Group(); scene.add(root);
    // Deterministic display particles; they never write simulation state.
    const rainPositions = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) { rainPositions[i * 3] = ((i * 17.37) % 40) - 20; rainPositions[i * 3 + 1] = (i * 0.73) % 18; rainPositions[i * 3 + 2] = ((i * 11.71) % 40) - 20; }
    const rainGeometry = new THREE.BufferGeometry(); rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: '#cdeaf7', size: 0.14, transparent: true, opacity: 0.76 })); root.add(rain);
    const flowGeometry = new THREE.BufferGeometry(), flowPositions = new Float32Array(100 * 3); flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
    const flow = new THREE.Points(flowGeometry, new THREE.PointsMaterial({ color: '#c9e8de', size: 0.12, transparent: true, opacity: 0.7 })); root.add(flow);
    const addMesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh; };
    const terrain = createTerrainMesh(landscape.expanded); root.add(terrain);
    const walkedPaths = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    walkedPaths.receiveShadow = true; root.add(walkedPaths);
    const landmarks = createLandmarks(root, landscape.expanded);
    const water = createWaterMesh(); root.add(water);
    const crops = new THREE.Group(), people = new THREE.Group(), bakery = new THREE.Group(), debug = new THREE.Group(); root.add(crops, people, bakery, debug);
    const infrastructure = new THREE.Group(); root.add(infrastructure);
    // Paths follow terrain, excluding plants during world generation.
    const pathMaterial = material('#c7a574');
    const path = (ax: number, az: number, bx: number, bz: number) => {
      const vertices: number[] = [], indices: number[] = [], dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz), px = -dz / length * 0.5, pz = dx / length * 0.5;
      for (let i = 0; i <= 40; i++) { const x = ax + dx * i / 40, z = az + dz * i / 40; for (const side of [-1, 1]) vertices.push(x + side * px, terrainHeight(x + side * px, z + side * pz) + 0.035, z + side * pz); if (i < 40) { const j = i * 2; indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.setIndex(indices); g.computeVertexNormals(); addMesh(g, pathMaterial);
    };
    path(-5, 1, -5, 9.5); path(-10, 9.5, riverX(9.5) - 5, 9.5); path(riverX(9.5) + 5, 9.5, 19.5, 9.5);
    const bridgeWood = material('#ab825a');
    const bridgePlanks: THREE.Mesh[] = [];
    for (let x = riverX(bridgeZ) - 5; x < riverX(bridgeZ) + 5; x += 0.35) {
      bridgePlanks.push(addMesh(new THREE.BoxGeometry(0.33, 0.16, 1.4), bridgeWood, x, walkingHeight({ x, z: bridgeZ }) - 0.08, bridgeZ));
    }
    const bridgeRails = new THREE.Group();
    root.add(bridgeRails);
    for (const side of [-1, 1]) {
      const z = bridgeZ + side * .64, center = riverX(bridgeZ);
      for (let i = 0; i <= 8; i++) {
        const x = center - 4.7 + i * 1.175;
        const y = walkingHeight({ x, z: bridgeZ });
        const post = addMesh(new THREE.BoxGeometry(.13, .90, .15), bridgeWood, x, y + .38, z);
        bridgeRails.add(post);
        if (i < 8) {
          const x2 = x + 1.175, y2 = walkingHeight({ x: x2, z: bridgeZ });
          const rail = addMesh(new THREE.BoxGeometry(Math.hypot(1.175, y2 - y), .12, .14), bridgeWood, (x + x2) / 2, (y + y2) / 2 + .73, z);
          rail.rotation.z = Math.atan2(y2 - y, 1.175);
          bridgeRails.add(rail);
        }
      }
    }
    // Farmhouse: foundation, plaster walls, pitched roof, rafters, chimney, windows, porch.
    const hx = housePosition.x, hz = housePosition.z, hy = terrainHeight(hx, hz);
    addMesh(new THREE.BoxGeometry(4.4, 0.35, 3.4), material('#77796c'), hx, hy + 0.16, hz);
    addMesh(new THREE.BoxGeometry(4, 2.2, 3), material('#ebd7b0'), hx, hy + 1.35, hz);
    const roofMaterial = material(paletteRef.current.roof);
    for (const side of [-1, 1]) { const roof = addMesh(new THREE.BoxGeometry(4.65, 0.14, 2.12), roofMaterial, hx, hy + 2.85, hz + side * 0.85); roof.rotation.x = side * Math.PI / 5; }
    const tiles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.085, .09, .31, 7), roofMaterial, 224);
    const tile = new THREE.Object3D();
    const tileTint = new THREE.Color();
    let tileIndex = 0;
    for (const side of [-1, 1]) for (let row = 0; row < 7; row++) for (let column = 0; column < 16; column++) {
      const slope = side * Math.PI / 5, dz = -.95 + row * .31;
      tile.position.set(hx - 2.16 + column * .288, hy + 2.96 - Math.sin(slope) * dz, hz + side * .85 + Math.cos(slope) * dz);
      tile.rotation.x = Math.PI / 2 + slope;
      tile.updateMatrix();
      tiles.setMatrixAt(tileIndex, tile.matrix);
      tiles.setColorAt(tileIndex++, tileTint.setScalar(.75 + ((column * 13 + row * 7) % 11) * .034));
    }
    tiles.castShadow = true;
    root.add(tiles);
    const shutters = material('#87946e');
    for (const x of [hx - 1.68, hx - .62, hx + .62, hx + 1.68]) {
      addMesh(new THREE.BoxGeometry(.23, .81, .09), shutters, x, hy + 1.52, hz + 1.62);
    }
    addMesh(new THREE.BoxGeometry(0.55, 2.1, 0.6), material('#807769'), hx + 1.2, hy + 2.8, hz + 0.5);
    const wood = material('#635a46'), glass = material('#455c60');
    addMesh(new THREE.BoxGeometry(0.75, 1.5, 0.06), wood, hx, hy + 1.05, hz + 1.53);
    for (const side of [-1, 1]) { addMesh(new THREE.BoxGeometry(0.85, 0.9, 0.08), wood, hx + side * 1.15, hy + 1.5, hz + 1.54); addMesh(new THREE.BoxGeometry(0.63, 0.69, 0.09), glass, hx + side * 1.15, hy + 1.5, hz + 1.57); }
    addMesh(new THREE.BoxGeometry(3.6, 0.12, 0.9), wood, hx, hy + 0.3, hz + 1.9);
    for (const side of [-1, 1]) addMesh(new THREE.CylinderGeometry(0.065, 0.065, 1.9, 6), wood, hx + side * 1.65, hy + 1.25, hz + 2.2);
    // Rounded stones at the waterline tie the clear shallows into the bank.
    const riverStone = new THREE.IcosahedronGeometry(1, 1);
    const mossStone = material('#a99d77');
    const stones = new THREE.InstancedMesh(riverStone, mossStone, 112);
    const pebble = new THREE.Object3D();
    const stoneTint = new THREE.Color();
    for (let i = 0; i < stones.count; i++) {
      const z = -24 + (i % 56) * .86;
      const side = i < 56 ? -1 : 1;
      const size = .12 + (Math.sin(i * 3.8) + 1) * .11;
      const x = riverX(z) + side * (1.05 + (Math.cos(i * 2.1) + 1) * .66);
      pebble.position.set(x, terrainHeight(x, z) + size * .15, z);
      pebble.rotation.set(.1, i * 2.4, .18);
      pebble.scale.set(size * 1.55, size * .66, size);
      pebble.updateMatrix();
      stones.setMatrixAt(i, pebble.matrix);
      stones.setColorAt(i, stoneTint.set(i % 4 ? '#d5ceb5' : '#a8b674'));
    }
    stones.receiveShadow = true;
    root.add(stones);
    for (const side of [-1, 1]) {
      const x = riverX(bridgeZ) + side * 3.85;
      const base = terrainHeight(x, bridgeZ);
      const stone = material('#cbbda0');
      for (let course = 0; course < 3; course++) for (let block = 0; block < 3; block++) {
        const support = addMesh(new THREE.BoxGeometry(.68, .19, .45), stone,
          x + (course % 2 ? .11 : 0), base + .05 + course * .18, bridgeZ - .45 + block * .45);
        support.rotation.y = (block - 1) * .045;
      }
    }
    const vegetation = createVegetation(landscape, root);
    view.current = { root, terrain, water, crops, people, bakery, debug, vegetation, camera, controls, walkedPaths, landmarks, infrastructure, bridgePlanks, bridgeRails, roofMaterial };
    const resize = () => { const r = container.getBoundingClientRect(); renderer.setSize(r.width, r.height); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(container); resize();
    const raycaster = new THREE.Raycaster();
    let down: { x: number; y: number; id: number; canSelect: boolean; dragged: boolean } | null = null;
    const manualCamera = () => {
      if (cameraViewRef.current === 'free') return;
      cameraViewRef.current = 'free';
      manualCameraRef.current?.();
    };
    const pointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) {
        if (down) down.canSelect = false;
        if (e.pointerType === 'touch') manualCamera();
        return;
      }
      down = { x: e.clientX, y: e.clientY, id: e.pointerId, canSelect: e.button === 0 && !e.shiftKey && !e.metaKey && !e.ctrlKey, dragged: false };
    };
    const pointerMove = (e: PointerEvent) => {
      if (down?.id !== e.pointerId || down.dragged || Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 5) return;
      down.dragged = true;
      renderer.domElement.style.cursor = 'grabbing';
      manualCamera();
    };
    const clearPointer = () => { down = null; renderer.domElement.style.removeProperty('cursor'); };
    const pointerUp = (e: PointerEvent) => {
      const start = down;
      if (!start || start.id !== e.pointerId) return;
      clearPointer();
      if (start.dragged || !start.canSelect || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
      const bounds = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2((e.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (e.clientY - bounds.top) / bounds.height * 2);
      raycaster.setFromCamera(pointer, camera);
      if (placementRef.current.active) {
        const ground = raycaster.intersectObject(terrain)[0];
        if (ground) placementRef.current.onPlace?.({ x: ground.point.x, z: ground.point.z });
        return;
      }
      let resident = raycaster.intersectObject(people, true)[0]?.object;
      while (resident?.parent && resident.parent !== people) resident = resident.parent;
      if (resident?.name === 'su' || resident?.name === 'mina') {
        selectResidentRef.current(resident.name);
        return;
      }
      const plot = raycaster.intersectObject(crops, true)[0]?.object.userData.plotId;
      if (typeof plot === 'number') { selectRef.current(plot); return; }
      const deck = raycaster.intersectObjects(bridgePlanks).find(hit => hit.object.visible);
      const ground = raycaster.intersectObject(terrain)[0]?.point;
      if (deck || (ground && Math.abs(ground.z - bridgeZ) < 0.9 && Math.abs(ground.x - riverX(bridgeZ)) < 5)) {
        selectPlaceRef.current?.('bridge');
      } else if (ground && landscape.expanded && Math.hypot(ground.x - shopPosition.x, ground.z - shopPosition.z) < 3.5) {
        selectPlaceRef.current?.('shop');
      }
    };
    renderer.domElement.addEventListener('pointerdown', pointerDown); renderer.domElement.addEventListener('pointerup', pointerUp);
    renderer.domElement.addEventListener('pointermove', pointerMove);
    renderer.domElement.addEventListener('pointercancel', clearPointer);
    let previousTime = 0, visualTime = 0, stormLight = 0;
    renderer.setAnimationLoop((time: number) => {
      const dt = previousTime ? Math.min(0.1, (time - previousTime) / 1000) : 0; previousTime = time; visualTime += dt;
      const current = worldRef.current, wet = Math.min(1, (current.weather?.rainfallMm ?? 0) / 20);
      const { windKph: wind, bridgeIntegrity } = developmentOf(current);
      const coolLight = wind >= 55 ? 1 : Math.max(wet * 0.5, (1 - bridgeIntegrity) * 0.7);
      stormLight = THREE.MathUtils.damp(stormLight, coolLight, 2, dt);
      sky.set(paletteRef.current.sky).lerp(stormSky, stormLight);
      haze.color.copy(sky);
      light.color.copy(sunColor.set(paletteRef.current.sun).lerp(stormSun, stormLight));
      light.intensity = 3.05 - stormLight * 2.0;
      ambient.intensity = 2.12 - stormLight * 0.77;
      haze.near = Math.max(39, camera.position.distanceTo(controls.target) + 8) - stormLight * 12;
      haze.far = haze.near + 67 - stormLight * 18;
      if (valleyPlanting.current) {
        valleyPlanting.current.gust.value = wind / 120;
        valleyPlanting.current.clock.value = visualTime;
      }
      water.userData.clock.value = visualTime;
      animateVegetation(vegetation, wind, visualTime, dt, current.population.su, current.population.mina);
      rain.visible = wet > 0; rainGeometry.setDrawRange(0, Math.ceil(700 * wet));
      for (let i = 0; i < 700; i++) { rainPositions[i * 3 + 1] -= dt * 12; rainPositions[i * 3] += dt * wind * 0.07; if (rainPositions[i * 3] > (landscape.expanded ? 40 : 20)) rainPositions[i * 3] = -20; if (rainPositions[i * 3 + 1] < terrainHeight(rainPositions[i * 3], rainPositions[i * 3 + 2])) rainPositions[i * 3 + 1] = 24; }
      rainGeometry.attributes.position.needsUpdate = true;
      for (let i = 0; i < 100; i++) { const z = 20 - ((i * 0.4 + visualTime * (0.3 + current.ecology.dischargeM3 * 0.04)) % 40); flowPositions[i * 3] = riverX(z) + Math.sin(i * 7.1) * 0.08; flowPositions[i * 3 + 1] = riverBed(z) + current.ecology.riverLevel + 0.04; flowPositions[i * 3 + 2] = z; }
      flowGeometry.attributes.position.needsUpdate = true;
      const follow = cameraViewRef.current === 'su' ? current.population.su : cameraViewRef.current === 'mina' ? current.population.mina : null;
      if (follow) {
        const target = new THREE.Vector3(follow.position.x, walkingHeight(follow.position) + 0.6, follow.position.z);
        const delta = target.sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
        camera.position.add(delta); controls.target.add(delta);
      }
      controls.update(); renderer.render(scene, camera);
    });
    return () => {
      lastCamera.current = { position: camera.position.clone(), target: controls.target.clone() };
      observer.disconnect(); renderer.setAnimationLoop(null); controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', pointerDown);
      renderer.domElement.removeEventListener('pointerup', pointerUp);
      renderer.domElement.removeEventListener('pointermove', pointerMove);
      renderer.domElement.removeEventListener('pointercancel', clearPointer);
      rainGeometry.dispose(); (rain.material as THREE.Material).dispose();
      flowGeometry.dispose(); (flow.material as THREE.Material).dispose();
      dispose(root); renderer.dispose(); container.removeChild(renderer.domElement); view.current = null;
    };
  }, [landscape]);
  useEffect(() => {
    const state = view.current; if (!state) return;
    updateTerrainColors(state.terrain, world.ecology, world.landscape, palette, showSoil);
    updateRiverSurface(state.water, world.ecology.riverLevel);
    dispose(state.crops); state.crops.clear();
    world.plots.forEach(plot => {
      const p = farmPosition(plot.id), height = terrainHeight(p.x, p.z), moisture = Math.min(1, plot.waterMm / world.parameters.soilCapacityMm);
      const soil = material('#bc905e'); soil.color.lerp(new THREE.Color('#805b48'), moisture); if (plot.id === selected) soil.emissive.set('#12312d');
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.1, 1.85), soil); bed.position.set(p.x, height + 0.03, p.z); bed.userData.plotId = plot.id; bed.receiveShadow = true; state.crops.add(bed);
      if (!plot.crop) return;
      const leaf = grassGeometry(), leafMat = material('#be8b4d'); leafMat.color.lerp(new THREE.Color('#72a854'), plot.crop.health); leafMat.side = THREE.DoubleSide;
      for (let n = 0; n < 9; n++) { const x = p.x + (n % 3 - 1) * 0.48, z = p.z + (Math.floor(n / 3) - 1) * 0.48; const mesh = new THREE.Mesh(leaf, leafMat); mesh.position.set(x, height + 0.09, z); mesh.scale.setScalar(0.4 + plot.crop.growth * 1.3); mesh.rotation.y = n * 2.4; mesh.userData.plotId = plot.id; mesh.castShadow = true; state.crops.add(mesh); if (plot.crop.growth >= 1 && plot.crop.health > 0) { const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 5), material('#a34e42')); fruit.position.set(x + 0.08, height + 0.22, z); fruit.userData.plotId = plot.id; state.crops.add(fruit); } }
    });
  }, [world.ecology, world.plots, world.parameters, world.landscape, selected, settlement, showSoil, palette]);
  useEffect(() => {
    const root = view.current?.root;
    if (!root) return;
    const surroundings = createValleySurroundings(!!landscape.expanded, palette);
    const planting = createValleyPlanting(!!landscape.expanded, world.parameters.seed, palette);
    valleyPlanting.current = planting;
    surroundings.add(planting.group);
    root.add(surroundings);
    return () => {
      valleyPlanting.current = null;
      if (surroundings.parent) { root.remove(surroundings); dispose(surroundings); }
    };
  }, [landscape, palette, world.parameters.seed]);
  useEffect(() => {
    const state = view.current;
    if (!state) return;
    state.roofMaterial.color.set(palette.roof);
    (state.water.material as THREE.MeshStandardMaterial).color.set(palette.water);
    state.vegetation.forEach(({ mesh, sites, dynamic }) => {
      const kind = sites[0]?.kind;
      const color = kind === 'tree' ? (dynamic ? palette.canopy : '#9b7951')
        : kind === 'rock' ? palette.stone : kind && palette[kind];
      if (color) (mesh.material as THREE.MeshStandardMaterial).color.set(color);
    });
  }, [palette, landscape]);
  useEffect(() => {
    const state = view.current; if (!state) return;
    updateWalkedPaths(state.walkedPaths, world.population.trails ?? {}, memory);
    updateVegetation(state.vegetation, world.ecology, settlement, trailFootprint(world.population.trails ?? {}), world.development);
  }, [world.population.trails, world.ecology, settlement, landscape, world.development, memory]);
  useEffect(() => {
    const state = view.current; if (!state) return;
    dispose(state.infrastructure); state.infrastructure.clear(); drawDevelopment(state.infrastructure, worldRef.current);
    const integrity = developmentOf(worldRef.current).bridgeIntegrity;
    state.bridgeRails.visible = integrity >= .55;
    const middle = Math.floor(state.bridgePlanks.length / 2);
    state.bridgePlanks.forEach((plank, i) => {
      plank.visible = integrity >= 0.55 || Math.abs(i - middle) > 4;
      plank.rotation.z = integrity < 0.9 ? (i % 3 - 1) * (1 - integrity) * 0.35 : 0;
    });
  }, [world.development, world.ecology.riverLevel, landscape]);
  useEffect(() => { if (view.current) view.current.walkedPaths.visible = memory || showTrails; }, [memory, showTrails, landscape]);
  useEffect(() => { view.current?.landmarks.forEach(({ label }) => { label.visible = showLandmarkLabels; }); }, [showLandmarkLabels, landscape]);
  useEffect(() => {
    const state = view.current; if (!state) return;
    updateLandmarks(state.landmarks, state.landmarks.map(e => !!world.population.su.placeMemories?.[e.place.id]), state.landmarks.map(e => !!world.population.mina?.placeMemories?.[e.place.id]));
  }, [world.population.su.placeMemories, world.population.mina?.placeMemories, landscape]);
  useEffect(() => {
    const state = view.current; if (!state) return;
    const people = [world.population.su, ...(world.population.mina ? [world.population.mina] : [])];
    for (const old of [...state.people.children]) if (!people.some(p => p.id === old.name)) { dispose(old); state.people.remove(old); }
    people.forEach(person => {
      let actor = state.people.getObjectByName(person.id) as THREE.Group | undefined;
      if (!actor) {
        actor = new THREE.Group(); actor.name = person.id;
        addResidentModel(actor, person.id);
        if (person.id === 'su') {
          const crate = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.34, 0.34), material('#d6a862'));
          crate.name = 'delivery-crate';
          crate.position.set(0, 0.52, 0.3);
          crate.castShadow = true;
          // Hidden cargo must not intercept resident clicks.
          crate.raycast = () => {};
          actor.add(crate);
        }
        const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 48;
        const ctx = canvas.getContext('2d'); if (ctx) { ctx.fillStyle = '#0e171bdd'; ctx.fillRect(0, 0, 128, 48); ctx.font = '22px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#d8e1df'; ctx.fillText(person.name, 64, 32); }
        const texture = new THREE.CanvasTexture(canvas), label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })); label.position.y = 1.65; label.scale.set(1.25, 0.47, 1); actor.add(label); state.people.add(actor);
      }
      actor.position.set(person.position.x, walkingHeight(person.position), person.position.z);
      const crate = actor.getObjectByName('delivery-crate');
      if (crate) crate.visible = (person.farmCargo ?? 0) > 0 || (person.cargoFood ?? 0) > 0 || (person.wildFood ?? 0) > 0;
      const next = person.route[0]; if (next) actor.rotation.y = Math.atan2(next.x - person.position.x, next.z - person.position.z);
    });
  }, [world.population, landscape, cameraView]);
  // Selection and route overlays read the same live state as the inspector.
  useEffect(() => {
    const state = view.current; if (!state) return; dispose(state.debug); state.debug.clear();
    const person = selectedResident ? world.population[selectedResident] : world.population.mina;
    if (!person) return;
    const lift = (p: Point) => new THREE.Vector3(p.x, walkingHeight(p) + 0.2, p.z);
    const addRing = (p: Point, radius: number, color: string) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.12, 24), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(lift(p));
      ring.renderOrder = 10;
      state.debug.add(ring);
    };
    if (selectedResident) addRing(person.position, 0.52, '#91efcb');
    if (!showTarget) return;
    if (selectedResident === 'su') {
      const sensor = Array.from({ length: 40 }, (_, i) => {
        const angle = i * Math.PI / 20, radius = foragingRules.senseRadius;
        return lift({ x: person.position.x + Math.cos(angle) * radius, z: person.position.z + Math.sin(angle) * radius });
      });
      const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sensor), new THREE.LineBasicMaterial({ color: '#91efcb', depthTest: false, transparent: true, opacity: 0.5 }));
      outline.renderOrder = 10;
      state.debug.add(outline);
    }
    const target = person.destination ?? person.activity?.targetPosition;
    if (target && (person.routeIssue || person.route.length > 0 || !selectedResident)) {
      addRing(target, 0.35, person.routeIssue ? '#ed9a7c' : '#e0c46c');
    }
    if (person.route.length > 0) {
      const geometry = new THREE.BufferGeometry();
      const positions: THREE.Vector3[] = [], colors: number[] = [];
      const ordinary = new THREE.Color('#e0c46c'), worn = new THREE.Color('#91efcb');
      let from = person.position;
      for (const to of person.route) {
        const trails = world.population.trails;
        const color = trails && followsWornTrail(trails, from, to) ? worn : ordinary;
        positions.push(lift(from), lift(to));
        colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
        from = to;
      }
      geometry.setFromPoints(positions);
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const line = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: true, transparent: true, opacity: 0.53 }));
      line.renderOrder = 10;
      state.debug.add(line);
    }
  }, [world.population, selectedResident, showTarget, landscape]);
  useEffect(() => {
    const state = view.current; if (!state) return; dispose(state.bakery); state.bakery.clear();
    if (!settlement) return;
    const { x, z } = settlement.position, y = terrainHeight(x, z);
    const add = (g: THREE.BufferGeometry, color: string, dx: number, dy: number, dz: number) => { const mesh = new THREE.Mesh(g, material(color)); mesh.position.set(x + dx, y + dy, z + dz); mesh.castShadow = true; mesh.receiveShadow = true; state.bakery.add(mesh); return mesh; };
    add(new THREE.BoxGeometry(3, 0.6, 3), '#7a786d', 0, 0.1, 0);
    add(new THREE.BoxGeometry(2.7, 1.9, 2.7), '#c2b89c', 0, 1.2, 0);
    for (const sign of [-1, 1]) { const roof = add(new THREE.BoxGeometry(3.15, 0.15, 1.85), '#6d6655', 0, 2.5, sign * 0.72); roof.rotation.x = sign * Math.PI / 5; }
    add(new THREE.BoxGeometry(0.65, 1.3, 0.08), '#665542', 0, 0.95, 1.38);
    add(new THREE.BoxGeometry(0.7, 0.6, 0.1), '#627a78', 0.85, 1.3, 1.38);
    add(new THREE.BoxGeometry(0.5, 1.5, 0.5), '#80776a', -0.7, 2.5, -0.5);
    add(new THREE.BoxGeometry(2.2, 0.15, 0.75), '#8c7b5e', 0, 0.35, 1.7);
  }, [settlement, landscape]);
  useEffect(() => { if (view.current) (view.current.terrain.material as THREE.MeshStandardMaterial).wireframe = wireframe; }, [wireframe, landscape]);
  useEffect(() => {
    const controls = view.current?.controls;
    if (!controls) return;
    controls.mouseButtons.LEFT = dragMode === 'move' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = dragMode === 'move' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    controls.touches.ONE = dragMode === 'move' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  }, [dragMode, landscape]);
  useEffect(() => {
    const state = view.current; if (!state || cameraView === 'free') return;
    state.controls.enableDamping = false;
    state.controls.update();
    const person = cameraView === 'su' ? worldRef.current.population.su : cameraView === 'mina' ? worldRef.current.population.mina : null;
    if (person) { const { x, z } = person.position; state.controls.target.set(x, walkingHeight(person.position) + 0.6, z); state.camera.position.copy(state.controls.target).add(new THREE.Vector3(6, 10, 10)); }
    else if (cameraView === 'farm') { state.controls.target.set(-7, 1.5, 2); state.camera.position.set(9, 19, 23); }
    else if (cameraView === 'bridge') { state.controls.target.set(1, 1.1, 8.2); state.camera.position.set(10, 12, 21); }
    else if (cameraView === 'shop') { state.controls.target.set(23, terrainHeight(25, 9) + 1, 8); state.camera.position.set(29, terrainHeight(25, 9) + 11, 21); }
    else if (cameraView === 'ridge') { state.controls.target.set(21, 6, 7); state.camera.position.set(30, 20, 24); }
    else if (cameraView === 'east') { state.controls.target.set(12, 2, 5); state.camera.position.set(30, 26, 32); }
    else if (worldRef.current.population.autonomousFarm) { state.controls.target.set(-2.5, 2.7, 1); state.camera.position.set(11, 11, 27); }
    else if (landscape.expanded) { state.controls.target.set(8, 3, 0); state.camera.position.set(52, 42, 52); }
    else { state.controls.target.set(-2, 1, 0); state.camera.position.set(32, 31, 40); }
    if (cameraView === 'overview' && state.camera.aspect < 1.35) {
      const offset = state.camera.position.clone().sub(state.controls.target);
      state.camera.position.copy(state.controls.target).addScaledVector(offset, Math.min(2.2, 1.35 / state.camera.aspect));
    }
    state.controls.update();
    state.controls.enableDamping = true;
  }, [cameraView, landscape, resetKey]);
  return <div className="noise-viewport" style={{ cursor: world.population.placementMode ? 'crosshair' : 'grab' }} ref={host}>{error && <p className="noise-webgl-error">WebGL is unavailable. World-state diagnostics and daily controls remain available.</p>}</div>;
}
