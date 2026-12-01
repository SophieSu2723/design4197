import { createDemo, seekDemo, stepDemo } from './demo';
import { bridgeOpen, developmentOf, shopOpen } from './development';

test('the short demo shows the whole settlement arc and stops after one cycle', () => {
  let demo = createDemo();
  expect(demo.world.population.mina).toBeNull();
  expect(demo.world.plots.every(plot => !plot.crop)).toBe(true);
  expect(demo.shots.map(shot => shot.phase)).toEqual([
    'farming', 'harvest', 'arrival', 'exploration', 'construction', 'delivery', 'storm', 'repair', 'resumed',
  ]);
  const last = (phase: typeof demo.phase) => {
    const frames = demo.shots.find(shot => shot.phase === phase)!.frames;
    return frames[frames.length - 1];
  };
  expect(last('arrival').population.mina?.status).toBe('visiting');
  expect(developmentOf(last('exploration')).shop.work).toBe(0);
  expect(developmentOf(last('construction')).shop.work).toBe(2);
  expect(developmentOf(last('delivery')).shop.stock).toBeGreaterThan(0);
  expect(last('storm').weather?.rainfallMm).toBeGreaterThanOrEqual(45);
  expect(bridgeOpen(last('storm'))).toBe(false);
  expect(demo.shots.find(shot => shot.phase === 'repair')?.frames.some(
    world => world.population.su.destinationTarget === 'bridge' && world.population.su.route.length
  )).toBe(true);
  expect(bridgeOpen(last('repair'))).toBe(true);
  expect(developmentOf(last('resumed')).bridgeIntegrity).toBe(1);
  expect(shopOpen(last('resumed'))).toBe(true);
  expect(seekDemo(demo, 4).phase).toBe('construction');
  for (let tick = 0; tick < 500 && !demo.done; tick++) demo = stepDemo(demo, .1);
  expect(demo.done).toBe(true);
  expect(stepDemo(demo, .1)).toBe(demo);
});
