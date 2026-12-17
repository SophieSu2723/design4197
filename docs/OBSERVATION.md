[Living Village](../README.md) / 03

# Reading the simulation

## Memory of the landscape

Choose **Play demo → Scene → Su heads to the bridge** and turn on **Memory**. Then select **Life resumes**. These captures come from the updated site.

![Day 25. Su heads for the closed bridge. A gold line crosses the gap.](images/valley-repair.jpg)

The gold line over the broken bridge is the most useful clue here. It records trips that succeeded earlier. Su's card shows where she is going now. The bridge status tells me whether she can cross.

![Day 28. Mina at the shop after repairs.](images/valley-memory.jpg)

| Retained tracks | Day 25 | Day 28 |
|---|---:|---:|
| Su only · orange | 72.0 m | 62.0 m |
| Mina only · purple | 52.8 m | 82.3 m |
| Both · gold | 67.9 m | 67.9 m |
| Fallen trees · × | 43 | 43 |

Did the shared network expand when access returned? Its measured length stayed the same at these two checkpoints. Reusing a stretch can deepen its wear without extending it. The totals alone cannot tell me which individual stretches changed.

The [trail model](../src/experiments/03-living-village/trails.ts) counts each retained pair of endpoints once in either direction. Shared use can happen on different days. A track can change category or fade away, so these numbers measure retained length rather than lifetime walking distance. Thickness shows wear. Each pass adds 0.18 up to 1. After a full unused day, daily recovery multiplies wear by 0.92. Eligible grid steps cost less from 0.30 wear. The [map](../src/experiments/03-living-village/LandscapeMemory.tsx) shows the river schematically.

## Why did the crossing close?

The [recorded walkthrough](https://drive.google.com/file/d/1r2uJJXRkcl_D0h2p_PhJw-T-ReORgFRX/view?usp=sharing) revisits scenes. I have arranged the frames below by village day. The numbers are observations from this run.

| Village day | Rain | Wind | River | Bridge | Resident |
|---|---:|---:|---:|---|---|
| 24 · 01:40 | 45 mm | 90 km/h | 1.14 m | 36% · closed | Su heads home to shelter |
| 25 · 03:00 | 0 mm | 2 km/h | 1.08 m | 71% · open | Su reaches the repair site |
| 28 · 02:20 | 0 mm | 1 km/h | 0.84 m | 100% · open | Mina works at the shop again |

![A gap in the bridge and Su's shelter decision, day 24](images/final-closed.jpg)

**Day 24.** Looking at the river, I could easily blame high water. The overlay rules it out. The crossing permits water up to 1.20 m, but requires at least 55% integrity. At 90 km/h, wind severity is `clamp((90 − 40) / 55, 0, 1)`. Subtracting 0.7 times that severity from an intact bridge leaves about 36%. The same wind exceeds Su's 55 km/h shelter threshold.

![Su at the bridge with the repair task selected and integrity at 71 percent](images/final-repair.jpg)

**Day 25.** Repairs require wind below 40 km/h, rain below 5 mm and a river no higher than 1.20 m. Su has to reach the repair site. One visit adds 35 percentage points. That is enough to cross again, even with work left to do.

![Restored connection between farm and shop, with fallen trees on the ground](images/final-return.jpg)

**Day 28.** The bridge is fully repaired. The shop has eight units in stock. Su's panel shows a delivery in progress, so this frame alone cannot establish that the current shipment arrived. The 43 fallen trees are still present.

[Inspect the damage and repair rules](../src/experiments/03-living-village/development.ts) · [Inspect how the demo selects these moments](../src/experiments/03-living-village/demo.ts)

## How I use the layers

In **Play demo**, toggle **Debug view** for the guided readout. For individual layers, use **Back to village → Overlays**. Click Su or Mina in Resident mode and open **Decision details** to connect a task to its cause.

| Layer | Question | How to read it |
|---|---|---|
| Walked paths | Where has someone actually been? | Look for accumulated wear. A trace can remain after a destination becomes unreachable. |
| Routes & sensing | Where is this resident going? | Gold marks ordinary segments, mint marks worn ones. Su's circle shows a 3 m sensing radius. A route can disappear on arrival. |
| Soil moisture | Has the ground retained the rain? | Ochre is dry, blue is wet. Compare the same bank on successive days. |
| Live conditions | Is the bridge blocked by water or damage? | Read river level and integrity together, then check wind and rainfall. |
| Agent states | What changed in the plan? | Compare both residents' tasks during the same event. Distinguish walking from being at a destination. |
| Wireframe | Is a visible boundary in the mesh? | Compare terrain triangles with the moisture colours before interpreting a colour edge as a change in elevation. |

![The live workspace with the soil moisture overlay enabled and Climate controls visible](images/final-soil.jpg)

*00:40 in the recording. This is the paused day-zero setup. The colour key explains the layer. A single frame cannot demonstrate change over time.*

## Try a smaller storm

Start a fresh live village. In **Show controls → Climate**, set **Peak storm wind** to 55 km/h and select **Queue one storm**. Start the simulation and pause after the day changes. Repeat from a fresh village with 90 km/h, keeping the same seed and timing.

**Prediction from the rules.** Starting at 100%, the lower wind should leave about 81% integrity. Su can shelter while the bridge remains structurally usable. At 90 km/h the bridge should close from damage. Check the river in both runs. If it exceeds 1.20 m, even the stronger bridge closes. This comparison separates a resident's safety decision from the crossing's structural threshold.

[Overlay controls](../src/experiments/03-living-village/VillageWorkspace.tsx) · [Route drawing](../src/experiments/03-living-village/rendering/FarmView.tsx) · [Resident inspector](../src/experiments/03-living-village/ResidentInspector.tsx) · [Credits →](CREDITS.md)
