[Living Village](../README.md) / 04

# Authorship, sources and AI disclosure

**Design and direction · Feier Su.** I chose the question about home and distance, the two references, the relationship between the farm and the east bank, and the change from manual farming to resident-led work. I reviewed the running village, identified unclear behavior and directed revisions to the character views, controls, colour and storm sequence.

## Where AI contributed

| Tool | Contribution |
|---|---|
| ChatGPT | Concept discussion, visual direction, generated village mood studies, critique and presentation wording. The generated images were visual references during development. |
| Claude Code | Earlier implementation, behavior studies, tests and drafting the initial technical notebook. |
| Codex | Assistance writing and revising simulation, interface and rendering code, preparing demo captures and diagrams, and organizing and drafting the final documentation. |

AI assistance extended to code and written explanations. The [phase briefs](planning/), [earlier notebook](STUDIO_NOTEBOOK.md) and linked implementation record the development process. Generated concept art is excluded from the evidence of the running simulation.

## Images, models and external material

- The six files named `final-*.jpg` are frames from my [screen recording](https://drive.google.com/file/d/1r2uJJXRkcl_D0h2p_PhJw-T-ReORgFRX/view?usp=sharing). The three `valley-*.jpg` images are browser captures from the updated production build, including the new Memory view. The other study images are earlier app captures. The diagrams summarize rules in the code.
- The [village rendering code](../src/experiments/03-living-village/rendering/) builds residents, buildings, vegetation and landscape from geometry and materials. I found no imported model or texture packs in this renderer. The default React icons in the public folder are scaffold assets.
- [*Stardew Valley*](https://www.stardewvalley.net/about/) informed the rhythm of work and community life. Abigail was a visual reference for Mina's purple hair. [Do Ho Suh](https://art21.org/read/conversation-starter-what-details-make-a-home/) informed the treatment of physical traces. The [learning journey](JOURNEY.md) explains how those references became rules.
- The [noise utility](../src/utils/noise.ts) builds on the [course implementation](https://github.com/jomasan/Procedural-World-Building). The voxel study uses the Three.js marching-cubes lookup table. Its MIT notice is retained in [marchingTables.ts](../src/experiments/02-voxel-terrain/marchingTables.ts).
- [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) and [Three.js](https://threejs.org/) support the browser application. See the [dependency list](../package.json) and [earlier technical bibliography](STUDIO_NOTEBOOK.md#11-credits-references-and-tools).

[Return to the reading guide](../README.md#reading-guide)
