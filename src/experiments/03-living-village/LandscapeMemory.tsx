import { useMemo } from 'react';
import { riverX } from './landscape';
import { developmentOf, shopDoor } from './development';
import { bridgeZ, farmGate } from './population';
import type { WorldState } from './simulation';
import { traceColors, traceOwner, wornTrailThreshold } from './trails';

const river = Array.from({ length: 41 }, (_, i) => `${riverX(i - 20)},${i - 20}`).join(' ');

export default function LandscapeMemory({ world, close }: { world: WorldState; close: () => void }) {
  const { trails } = world.population;
  const { plantDamage, shop } = developmentOf(world);
  const fallen = useMemo(() => Object.entries(plantDamage).filter(([, d]) => d.fallen)
    .map(([key]) => key.split(',').map(Number)), [plantDamage]);
  const segments = Object.values(trails ?? {});
  const totals = { su: 0, mina: 0, shared: 0 };
  const paths = segments.map(({ a, b, su, mina, wear, passes }, i) => {
    const owner = traceOwner(su, mina);
    totals[owner] += Math.hypot(b.x - a.x, b.z - a.z);
    return <line key={i} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke={traceColors[owner]}
      strokeWidth={0.42 + wear * 0.56} opacity={0.45 + wear * 0.55}>
      <title>{passes} passes · Su {su} · Mina {mina} · {Math.round(wear * 100)}% wear</title>
    </line>;
  });
  const fading = segments.filter(s => s.lastDay < world.day - 1).length;
  const expanded = world.landscape.expanded;
  return <aside className="land-memory" aria-label="Memory of the landscape">
    <button onClick={close} aria-label="Close landscape memory">×</button>
    <h2>Memory of the landscape</h2>
    <small>Day {world.day} · Recorded ground tracks</small>
    <svg viewBox={expanded ? '-21 -21 62 42' : '-31 -21 62 42'} role="img" aria-label="Overhead map of retained footsteps and fallen trees">
      <rect x="-20" y="-20" width={expanded ? 60 : 40} height="40" rx="2" fill="#e4e8ce"/>
      <polyline points={river} stroke="#8ac6c2" strokeWidth="3" fill="none"/>
      <path d={`M0 ${bridgeZ}h10`} stroke="#fff9e8" strokeWidth="2"/>
      {fallen.map(([x,z],i) => <path key={i} d={`M${x-.5} ${z-.5}l1 1m-1 0l1 -1`} stroke="#795337" strokeWidth=".3"/>)}
      <g strokeLinecap="round">{paths}</g>
      <g fill="#46392e" fontSize="2.5" textAnchor="middle">
        <text x={farmGate.x} y={farmGate.z-1}>Farm</text>
        {shop.requested && <text x={shopDoor.x} y={shopDoor.z-1}>Shop</text>}
      </g>
    </svg>
    <div className="trace-key">{(['su','mina','shared'] as const).map((key,i) =>
      <span key={key} style={{borderColor:traceColors[key]}}>{['Su only','Mina only','Shared'][i]}<b>{totals[key].toFixed(1)} m</b></span>)}</div>
    <p>{paths.length ? `Thicker tracks show repeated use. ${fading} segments fading · × ${fallen.length} fallen trees.` :
      'Watch the first walk. Tracks appear as residents move.'}</p>
    <small>At {wornTrailThreshold * 100}% wear, eligible steps cost less in route planning. Fading tracks give grass room to return.</small>
  </aside>;
}
