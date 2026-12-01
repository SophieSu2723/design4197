import { useState } from 'react';
import { createLivingWorld } from './experiments/03-living-village/simulation';
import VillageWorkspace from './experiments/03-living-village/VillageWorkspace';
import NoiseWorkspace from './experiments/01-noise-field/NoiseWorkspace';
import VoxelWorkspace from './experiments/02-voxel-terrain/VoxelWorkspace';
import './components/WorkspaceTabs.css';

export default function App() {
  const [village, setVillage] = useState(() => createLivingWorld());
  const [tab, setTab] = useState<'noise' | 'voxel' | 'village'>('village');
  return <div className="workspace-shell">
    <nav className="workspace-tabs" aria-label="Assignment workspaces">
      <span>FIELD / LAB <small>ASSIGNMENT 01</small></span>
      <button aria-pressed={tab === 'noise'} onClick={() => setTab('noise')}>01 / Noise field</button>
      <button aria-pressed={tab === 'voxel'} onClick={() => setTab('voxel')}>02 / Voxel terrain</button>
      <button aria-pressed={tab === 'village'} onClick={() => setTab('village')}>03 / Living Village</button>
    </nav>
    {tab === 'noise' ? <NoiseWorkspace /> : tab === 'voxel' ? <VoxelWorkspace /> : <VillageWorkspace world={village} setWorld={setVillage} />}
  </div>;
}
