import { bridgeOpen, developmentOf, shopOpen, tuneStorm } from './development';
import { hasUnfinishedRoutine, inviteMina, movePopulation, settleMina } from './population';
import { advanceDay, createLivingWorld, updateEcologyParameters } from './simulation';
import type { WorldState } from './simulation';

export type DemoPhase = 'farming' | 'harvest' | 'arrival' | 'exploration' | 'construction' | 'delivery' | 'storm' | 'repair' | 'resumed';
type Shot = { phase: DemoPhase; frames: WorldState[]; hold: number };
export interface DemoState {
  world: WorldState;
  phase: DemoPhase;
  shots: Shot[];
  shotIndex: number;
  elapsed: number;
  done: boolean;
}

const secondsPerFrame = .15;

export function createDemo(): DemoState {
  let world = createLivingWorld();
  let recent: WorldState[] = [world];
  const shots: Shot[] = [];
  const seen = new Set<DemoPhase>();
  const add = (phase: DemoPhase, lookback: number, hold: number, frame: WorldState) => {
    if (seen.has(phase)) return;
    seen.add(phase);
    shots.push({ phase, frames: lookback ? [...recent.slice(-lookback), frame] : [frame], hold });
  };

  for (let day = 0; day < 46 && !seen.has('resumed'); day++) {
    if (seen.has('delivery') && !seen.has('storm')) {
      world = tuneStorm(updateEcologyParameters(world, { rainChance: 0 }), { queuedStorm: true });
    }
    world = advanceDay(world);
    recent = [world];
    if (developmentOf(world).windKph >= 55) add('storm', 0, 4.3, world);
    for (let tick = 0; tick < 360 && (hasUnfinishedRoutine(world.population.su) ||
        (world.population.mina && hasUnfinishedRoutine(world.population.mina))); tick++) {
      const previous = world;
      world = movePopulation(previous, 1);
      const development = developmentOf(world), before = developmentOf(previous);
      if (!previous.plots.some(plot => plot.crop) && world.plots.some(plot => plot.crop)) add('farming', 15, 2.1, world);
      if (previous.population.su.farmCargo && !world.population.su.farmCargo) add('harvest', 25, 2, world);
      if (previous.population.mina?.status === 'arriving' && world.population.mina?.status === 'visiting') add('arrival', 45, 2.1, world);
      if (!before.shop.requested && development.shop.requested) add('exploration', 21, 2, world);
      if (before.shop.work < 2 && development.shop.work === 2) add('construction', 26, 2.4, world);
      if (!before.shop.lastDelivery && development.shop.lastDelivery) add('delivery', 29, 2.4, world);
      if (seen.has('storm') && !bridgeOpen(previous) && bridgeOpen(world)) {
        const approach = recent.filter(frame => frame.population.su.currentGoal === 'Repair the bridge');
        add('repair', 0, 2.5, world);
        const shot = shots[shots.length - 1];
        if (shot.phase === 'repair' && shot.frames.length === 1) shot.frames = [...approach, world];
      }
      if (seen.has('repair') && development.bridgeIntegrity === 1 && shopOpen(world) &&
          world.population.mina?.currentGoal === 'Open the community shop' &&
          world.population.mina.destinationTarget === 'shop' && !world.population.mina.route.length) {
        add('resumed', 24, 4.2, world);
      }
      recent.push(world);
      if (recent.length > 45) recent.shift();
    }
    if (world.population.mina?.status === 'visiting') {
      world = settleMina(inviteMina(world), { x: -4, z: 4 });
    }
  }

  const first = shots[0] ?? { phase: 'farming' as const, frames: [world], hold: 2 };
  if (!shots.length) shots.push(first);
  return { world: first.frames[0], phase: first.phase, shots, shotIndex: 0, elapsed: 0, done: false };
}

export function seekDemo(demo: DemoState, shotIndex: number): DemoState {
  const shot = demo.shots[shotIndex];
  return { ...demo, shotIndex, phase: shot.phase, world: shot.frames[0], elapsed: 0, done: false };
}

export function stepDemo(demo: DemoState, seconds: number): DemoState {
  if (demo.done) return demo;
  const shot = demo.shots[demo.shotIndex];
  const elapsed = demo.elapsed + seconds;
  if (elapsed >= (shot.frames.length - 1) * secondsPerFrame + shot.hold) {
    const next = demo.shots[demo.shotIndex + 1];
    if (!next) return { ...demo, world: shot.frames[shot.frames.length - 1], done: true };
    return seekDemo(demo, demo.shotIndex + 1);
  }
  return { ...demo, world: shot.frames[Math.min(shot.frames.length - 1, Math.floor(elapsed / secondsPerFrame))], elapsed };
}
