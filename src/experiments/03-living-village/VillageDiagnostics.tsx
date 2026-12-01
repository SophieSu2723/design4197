import { bridgeOpen, developmentOf } from './development';
import type { VillagerState } from './population';
import type { WorldState } from './simulation';

export function movementState(person: VillagerState) {
  if (person.routeIssue) return 'Blocked';
  if (person.route.length) return 'Walking';
  if ((person.dwellSeconds ?? 0) > 0) return 'At destination';
  if (person.itinerary.length) return 'Planning next action';
  return 'Waiting';
}

export function VillageConditions({ world }: { world: WorldState }) {
  const development = developmentOf(world);
  const open = bridgeOpen(world);
  const removed = Object.values(development.plantDamage).filter(site => site.fallen).length;
  return <dl className="village-conditions" aria-label="Live conditions">
    <div><dt>Rain</dt><dd>{(world.weather?.rainfallMm ?? 0).toFixed(0)} mm</dd></div>
    <div><dt>Wind</dt><dd>{development.windKph.toFixed(0)} km/h</dd></div>
    <div><dt>River</dt><dd>{world.ecology.riverLevel.toFixed(2)} m</dd></div>
    <div data-closed={!open}><dt>Bridge {open ? 'open' : 'closed'}</dt><dd>{Math.round(development.bridgeIntegrity * 100)}%</dd></div>
    {removed > 0 && <div><dt>Fallen trees</dt><dd>{removed}</dd></div>}
  </dl>;
}

export function VillageAgentStates({ world, onSelect }: { world: WorldState; onSelect: (id: VillagerState['id']) => void }) {
  const people = world.population.mina ? [world.population.su, world.population.mina] : [world.population.su];
  return <div className="village-agent-states" role="group" aria-label="Live resident states">
    {people.map(person => <button key={person.id} onClick={() => onSelect(person.id)}>
      <span>{person.name} <small>{movementState(person)}</small></span>
      <strong>{person.currentGoal}</strong>
    </button>)}
  </div>;
}
