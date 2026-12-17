import LandscapeMemory from './LandscapeMemory';
import { useEffect, useState } from 'react';
import { bridgeOpen, developmentOf } from './development';
import { createDemo, seekDemo, stepDemo } from './demo';
import type { DemoPhase } from './demo';
import type { VillagerState } from './population';
import FarmView from './rendering/FarmView';
import type { CameraView } from './rendering/FarmView';
import type { PaletteName } from './rendering/palette';
import ResidentInspector from './ResidentInspector';
import { VillageAgentStates, VillageConditions } from './VillageDiagnostics';

const beats: Record<DemoPhase, { title: string; camera: CameraView; caption: string }> = {
  farming: { title: 'A day in the valley', camera: 'su', caption: 'Su walks to the empty fields and sows them on arrival.' },
  harvest: { title: 'The first harvest', camera: 'su', caption: 'Su gathers the ripe crops and carries them home. The reserve rises on arrival.' },
  arrival: { title: 'Mina arrives', camera: 'mina', caption: 'The harvest supports a visitor. In this run, Mina is invited and given a home after arriving.' },
  exploration: { title: 'A site on the east bank', camera: 'mina', caption: 'Mina explores across the bridge. Reaching the first landmark unlocks the eastern ridge and shop site.' },
  construction: { title: 'Mina builds the shop', camera: 'ridge', caption: 'Two completed work visits, on suitable days, turn the site into the community shop.' },
  delivery: { title: 'From farm to shop', camera: 'ridge', caption: 'Su carries surplus harvest across the valley. The shelves gain stock when Su arrives.' },
  storm: { title: 'The bridge goes out', camera: 'bridge', caption: 'Wind damages the crossing. Su shelters and the east bank becomes unreachable by bridge.' },
  repair: { title: 'Su heads to the bridge', camera: 'bridge', caption: 'Once the wind and water allow it, Su walks to the work site. Repairs count when Su arrives.' },
  resumed: { title: 'Life resumes', camera: 'shop', caption: 'The crossing is restored and Mina can work at the shop again.' },
};

export default function VillageDemo({ onClose, paletteName }: { onClose: () => void; paletteName: PaletteName }) {
  const [demo, setDemo] = useState(createDemo);
  const [paused, setPaused] = useState(false);
  const [memory, setMemory] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(true);
  const [inspected, setInspected] = useState<VillagerState['id'] | null>();
  const { world, phase } = demo;
  const beat = beats[phase];
  const development = developmentOf(world);
  const featuredResident = ['arrival', 'exploration', 'construction', 'resumed'].includes(phase) ? 'mina' : 'su';
  const resident = inspected === null ? null : world.population[inspected ?? featuredResident];
  useEffect(() => { setInspected(undefined); }, [phase]);

  useEffect(() => {
    if (paused || demo.done) return;
    const timer = window.setInterval(() => setDemo(current => stepDemo(current, 0.1)), 100);
    return () => window.clearInterval(timer);
  }, [paused, demo.done]);

  return <div className="noise-app village-app village-demo" data-phase={phase}>
    <header className="village-demo-header">
      <h1>Living Village</h1>
      <div className="village-demo-controls" aria-label="Demo controls">
        <button disabled={demo.done} onClick={() => setPaused(value => !value)}>{paused ? 'Resume demo' : 'Pause demo'}</button>
        <button onClick={() => { setDemo(createDemo()); setInspected(undefined); setPaused(false); }}>Replay</button>
        <label className="village-toolbar-field">Scene
          <select aria-label="Demo scene" value={demo.shotIndex} onChange={event => {
            const index = Number(event.target.value);
            setDemo(current => seekDemo(current, index));
            setPaused(true);
          }}>
            {demo.shots.map((shot, index) => <option key={shot.phase} value={index}>{beats[shot.phase].title}</option>)}
          </select>
        </label>
          <button aria-pressed={memory} title="Memory of the landscape" onClick={() => setMemory(value => !value)}>Memory</button>
        <button aria-pressed={showDiagnostics} onClick={() => setShowDiagnostics(value => !value)}>Debug view</button>
        <button onClick={onClose}>Back to village</button>
      </div>
    </header>
    <main className="village-demo-stage">
      <FarmView memory={memory} world={world} selected={-1} onSelect={() => undefined} selectedResident={resident?.id ?? (showDiagnostics ? featuredResident : undefined)}
        onSelectResident={setInspected} showTarget={showDiagnostics} showTrails={showDiagnostics} showLandmarkLabels={false}
        paletteName={paletteName} cameraView={beat.camera} />
          {memory && <LandscapeMemory world={world} close={() => setMemory(false)} />}
      {showDiagnostics && <><VillageConditions world={world} /><VillageAgentStates world={world} onSelect={setInspected} /></>}
      <span id="village-map-caption" hidden>Click a resident on the map to inspect their current action.</span>
      {resident && <div className="village-demo-inspector"><ResidentInspector resident={resident} world={world} onClose={() => setInspected(null)} /></div>}
    </main>
    <footer className="village-demo-story" aria-label="Current demo phase">
      <div>
        <span>Day {world.day} · {world.weather?.kind} · {demo.done ? 'Complete' : paused ? 'Paused' : 'Playing'}</span>
        <h2>{beat.title}</h2>
      </div>
      <p>{phase === 'repair' && bridgeOpen(world) && development.bridgeIntegrity < 1
        ? 'The bridge has reopened. Su will finish repairs on the next suitable day.' : beat.caption}</p>
    </footer>
  </div>;
}
