import * as THREE from 'three';
import type { VillagerState } from '../population';

export function addResidentModel(actor: THREE.Group, id: VillagerState['id']) {
  const su = id === 'su';
  const shape = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    actor.add(mesh);
    return mesh;
  };
  const oval = (color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = shape(new THREE.SphereGeometry(1, 16, 12), color, x, y, z);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  };
  const hair = su ? '#38281f' : '#6b476d';
  for (const side of [-1, 1]) {
    oval('#785035', side * .105, .14, .025, .084, .14, .10);
    oval('#e2b892', side * .23, .58, .034, .066, .15, .067);
  }
  shape(new THREE.CylinderGeometry(.13, .25, .37, 18), su ? '#49414a' : '#67516b', 0, .40, 0);
  oval(su ? '#f1dfc3' : '#9a8257', 0, .66, 0, .18, .24, .13);
  oval('#ecc4a1', 0, 1, .035, .209, .219, .181);
  oval(hair, 0, 1.085, -.047, .229, .186, .173);
  if (su) {
    for (const side of [-1, 1]) {
      oval(hair, side * .188, .833, -.061, .078, .252, .103);
      oval('#fbebd1', side * .045, .79, .124, .052, .041, .022);
    }
  } else {
    oval(hair, -.12, .956, -.08, .124, .164, .125);
    oval('#efd6a1', 0, .51, .112, .137, .162, .035);
    oval('#87533c', .19, .43, .087, .117, .103, .065);
  }
  for (const side of [-1, 1]) {
    oval('#3b2821', side * .073, 1.01, .197, .018, .026, .012);
    oval('#d69b85', side * .116, .956, .181, .036, .021, .012);
  }
}
