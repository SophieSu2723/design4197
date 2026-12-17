# Living Village
**Feier Su · Procedural World Building · Final project**

[Open the live village](https://feier-su-design-project.web.app/) · [GitHub repository](https://github.com/SophieSu2723/design4197) · [Watch the recorded walkthrough](https://drive.google.com/file/d/1r2uJJXRkcl_D0h2p_PhJw-T-ReORgFRX/view?usp=sharing)

> How can a village remember the people who walk through it?

Su lives beside a field. Mina works across the river. A bridge connects their routines. I wanted to find out how much of their relationship to this place I could show through the ground itself. Each crossing can wear a path into the grass. Enough wear makes that route cheaper the next time someone plans a trip. When a storm takes the bridge out, even the most familiar path can lead nowhere.

![Day 28. The farmhouse and community shop share a crossing again. Fallen trees remain on both banks.](docs/images/final-return.jpg)

*Day 28, after repairs. Follow the path from the farm on the left to the striped awning on the right. The bridge is back at 100%. The counter still records 43 fallen trees. These two parts of the landscape keep time differently.*

## Where to start

Choose **Play demo** for a guided run. **Debug view** starts on. Watch Su's destination change when the bridge closes. For the clearest comparison, use **Scene** to move between *The bridge goes out*, *Su heads to the bridge* and *Life resumes*.

Choose **Back to village → Start Simulation** to run the world yourself. Drag to pan, scroll to zoom and click a resident to inspect a task. Under **Show controls → Climate**, queue a storm or adjust the rain. Changes take effect on the next simulated day and keep the village's history. Refreshing the page starts over.

## Memory of the landscape

![Day 28. Recorded paths around the community shop, with the valley map on the right.](docs/images/valley-memory.jpg)

Open **Memory** in either mode. Orange marks Su’s tracks, purple marks Mina’s and gold marks stretches both have walked. In *Life resumes*, 67.9 m of the surviving tracks are shared. [Read the map and compare two days](docs/OBSERVATION.md#memory-of-the-landscape). The recorded walkthrough predates this view.

## Reading guide

| Page | What to look for |
|---|---|
| [01 · Learning journey](docs/JOURNEY.md) | How a terrain study became a question about home, what failed and how critique changed the final interaction. |
| [02 · Rules of the valley](docs/SYSTEMS.md) | Terrain, water, growth, arrival, route costs and the boundary between generated events and staged inputs. |
| [03 · Reading the simulation](docs/OBSERVATION.md) | The landscape memory map, six debug layers, a reproducible storm intervention and three recorded states of the crossing. |
| [04 · Credits and disclosure](docs/CREDITS.md) | My design decisions, AI assistance, borrowed code, visual references and image provenance. |
| [Earlier studio notebook](docs/STUDIO_NOTEBOOK.md) | Original noise and voxel studies, early interface captures and the historical placement experiment. |
| [Voxel notes](docs/VOXEL_NOTES.md) · [Phase briefs](docs/planning/) | Meshing measurements and the working specifications behind individual experiments. |

## How a village forms

```mermaid
flowchart LR
  A[Rain and soil] --> B[Crop growth]
  B --> C[Su brings food home]
  C --> D[Visitor check]
  D --> E[Mina explores after settling]
  E --> F[Shop work and deliveries]
  G[River and bridge condition] --> H[Reachable routes]
  H --> E
  H --> F
  F --> I[Completed walks]
  I --> J[Trail wear]
  J --> H
  K[Su reaches repair site] --> G
```

**What I set up.** I placed the river, bridge and farm to make access easy to read. In the guided run I also automate Mina's invitation and home placement, then queue a storm after the first delivery. [The demo](src/experiments/03-living-village/demo.ts) selects moments from the resulting simulation. It compresses time and skips uneventful days.

**What the rules decide.** A harvest makes a visit possible. A route must exist for Mina to arrive. Work advances when someone gets to the site, and food enters the shop when Su unloads it. The same distinction between choosing and arriving runs through the whole project.

## Run locally

With Node.js and npm installed, run the following from the repository root.

```sh
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000) in a WebGL-capable browser. **03 / Living Village** opens first. The other tabs retain the two earlier studies. Switching tabs preserves the village in memory. Use `npm run build` to produce the static site.
