[Living Village](../README.md) / 02

# Rules of the valley

The model runs on two clocks. Each simulated day updates weather, water and plans. Movement advances along those plans in smaller steps. A resident can be carrying food while the shop still has empty shelves.

## What the seed changes

The [landscape](../src/experiments/03-living-village/landscape.ts) starts with a 40 × 40 m valley sampled into 32 × 32 ecological cells. The river follows `x = 2 + 3 sin(0.15z)`. Distance to that curve raises the banks. Three octaves of value noise add relief, with amplitude multiplied by 0.45 and frequency doubled at each octave. A blend toward 1.45 m flattens the farm terrace.

The river, terrain function, farm, crossing and eastern landmarks are authored. Seed 42 is the default for vegetation placement and simulation choices. Changing the seed won't move the river. Opening the ridge appends 16 columns of cells to the east and preserves the original cell indices. A familiar patch keeps its history when the map grows.

## Rain has two destinations

The [daily water budget](../src/experiments/03-living-village/simulation.ts) uses four intervals. Each cell receives rain, sheds overflow above capacity, then loses water to evaporation, drainage and uptake. Overflow and drainage enter a shared river store. A millimetre over one cell contributes 1.25² / 1,000 cubic metres. After discharge, storage divided by 100 gives the modelled river level in metres.

| Input | Starting value | Consequence to look for |
|---|---:|---|
| Spring rain probability | 0.40 | A seasonal multiplier changes the chance of a wet day. |
| Maximum ordinary daily rain | 18 mm | Affects the amount on wet days. A storm separately imposes at least 45 mm. |
| Soil capacity | 40 mm | At capacity, extra water spills into runoff. |
| Base evaporation / drainage | 2 mm per day / 15% daily | Temperature modifies evaporation. Drainage continues after rain stops. |

This is a storage model. The visible current illustrates the river. It cannot tell us the velocity of water at a particular bend.

## How a walk changes a later walk

```mermaid
flowchart TD
  A[Choose a reachable destination] --> B[Plan a route]
  B --> C[Walk one segment]
  C --> D[Increase wear on that edge]
  D --> E[Lower cost for later plans]
  E --> B
  D --> F[Less growth underfoot]
  C --> G{Reached the site?}
  G -->|No| C
  G -->|Yes| H[Record arrival and apply work]
  H --> I[Place memory]
  I --> A
```

[Routing](../src/experiments/03-living-village/population.ts) uses four neighbours on a metre grid. Uniform costs give breadth-first ordering. With [worn edges](../src/experiments/03-living-village/trails.ts), A* uses 70 times Manhattan distance as a lower bound, since the cheapest possible step costs 70. A closed crossing is excluded regardless of wear.

**Worked example.** Two passes over the same eligible edge without recovery raise wear from 0 to 0.18 to 0.36. The second pass crosses the 0.30 threshold. The next plan prices that edge at `100 − round(30 × 0.36) = 89` instead of 100. A slightly longer familiar path can win. Walking speed stays the same. After a full unused day, wear decays by a factor of 0.92 per recovery step.

![Seed bank regrowth in the earlier day 30 study](images/05-seedbank-day30.png)

*Earlier growth study. Candidate sites were sampled in advance, so new growth can appear without moving established trees.*

[Plant succession](../src/experiments/03-living-village/succession.ts) multiplies moisture suitability, warmth, fertility, plant health and `1 − wear`. Occupied sites score zero. A seeded draw per day and site determines germination. [Su can sense](../src/experiments/03-living-village/foraging.ts) eligible patches within 3 m of a walked segment. A patch must reach 0.55 growth to be picked. Picking reduces growth to 0.24. This gives the landscape another way to change a future destination.

## From one resident to a community

1. **Arrival.** Su sows on reaching the fields and stores a harvest on returning home. With reserve above 20, harvest above 12 in the last seven days and space for a resident, the [arrival check](../src/experiments/03-living-village/population.ts) uses `min(0.80, 0.35 + 0.005 × (reserve − 20))`. At 30 food this is 40%. Mina still needs a route from the eastern entry.
2. **Exploration.** [Daily choices](../src/experiments/03-living-village/behavior.ts) reflect needs, time and conditions. For [eligible expeditions](../src/experiments/03-living-village/exploration.ts), a new landmark has novelty weight 2.4 versus 1 for a known one. With memory enabled, multiply by `1 + 0.35 × familiarity` and divide by `1 + walk distance / 45`. A seeded weighted draw selects among reachable options.
3. **Work.** In autonomous mode Mina's first eastern discovery unlocks the shop site. [Construction](../src/experiments/03-living-village/development.ts) takes two work visits on separate suitable days. Su's delivery transfers only what fits on the shelves at drop-off.

![Mina explores the eastern bank as the shop site becomes available](images/final-east.jpg)

*The east bank is accessible here. Discovering the site, finishing construction and stocking the shop are separate events.*

## What the demo controls

[Play demo](../src/experiments/03-living-village/demo.ts) starts a fresh simulation, automatically invites visiting Mina and places her home at (−4, 4). After the first delivery it sets ordinary rain chance to zero and queues a storm. The demo saves short sequences around state changes. This makes the repair easy to present. It also means the recording cannot establish how often a storm would occur on its own. In the live controls, daily storm probability starts at zero.

[Continue to the debug layers and storm record →](OBSERVATION.md)
