import { createLivingWorld, advanceDay } from './simulation';
import { hasUnfinishedRoutine, movePopulation, inviteMina, settleMina } from './population';

test('Su sows and harvests at the farm, stores food at home and enables a real visit', () => {
  let world = createLivingWorld();
  expect(world.plots.every(plot => !plot.crop)).toBe(true);
  let sowed = false;
  let carried = false;
  let stored = false;

  for (let day = 0; day < 30 && world.population.mina?.status !== 'visiting'; day++) {
    world = advanceDay(world);
    for (let tick = 0; tick < 300 && (hasUnfinishedRoutine(world.population.su) ||
        (world.population.mina && hasUnfinishedRoutine(world.population.mina))); tick++) {
      const reserve = world.population.foodReserve;
      const next = movePopulation(world, 0.8);
      if (!sowed && next.plots.some(plot => plot.crop)) {
        expect(next.population.su.route).toHaveLength(0);
        expect(next.population.su.destinationTarget).toBe('farm');
        sowed = true;
      }
      if (!carried && next.population.su.farmCargo) {
        expect(next.population.foodReserve).toBe(reserve);
        expect(next.population.harvests).toHaveLength(0);
        expect(next.population.mina).toBeNull();
        carried = true;
      }
      if (world.population.su.farmCargo && !next.population.su.farmCargo) {
        expect(next.population.foodReserve).toBe(reserve + world.population.su.farmCargo);
        expect(next.population.su.destinationTarget).toBe('home');
        stored = true;
      }
      world = next;
    }
  }
  expect([sowed, carried, stored]).toEqual([true, true, true]);
  expect(world.population.mina?.status).toBe('visiting');
});

test('only Mina’s completed eastern exploration unlocks her shop construction', () => {
  let world = createLivingWorld();
  let claimed = false;
  let firstWork = false;
  for (let day = 0; day < 35 && world.development!.shop.work < 2; day++) {
    world = advanceDay(world);
    for (let tick = 0; tick < 300 && (hasUnfinishedRoutine(world.population.su) ||
        (world.population.mina && hasUnfinishedRoutine(world.population.mina))); tick++) {
      const next = movePopulation(world, 0.8);
      if (!world.development!.shop.requested && next.development!.shop.requested) {
        expect(next.population.mina?.lastArrival?.place).toMatch(/clearing|ruins/);
        expect(next.development!.shop.work).toBe(0);
        expect(next.landscape.expanded).toBe(true);
        claimed = true;
      }
      if (next.development!.shop.work > world.development!.shop.work) {
        expect(next.today.at(-1)?.actorId).toBe('mina');
        expect(next.population.mina?.destinationTarget).toBe('shop');
        expect(next.population.mina?.route).toHaveLength(0);
        firstWork = true;
      }
      world = next;
    }
    if (world.population.mina?.status === 'visiting') world = settleMina(inviteMina(world), { x: -4, z: 4 });
  }
  expect(claimed).toBe(true);
  expect(firstWork).toBe(true);
  expect(world.development!.shop.work).toBe(2);
});
