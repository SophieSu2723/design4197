[Living Village](../README.md) / 01

# What makes a place familiar?

I started by making a landscape. I ended up spending much of my time thinking about what should happen at the last step of a walk.

## From a surface to a place

| [Noise field](../src/experiments/01-noise-field/) | [Voxel terrain](VOXEL_NOTES.md) |
|---|---|
| ![Map and relief from the noise study](images/01-noise-field.png) | ![A cut through the voxel cave study](images/02-voxel-caves.png) |
| I could compare a sampled value on a map with the hill it produced in a mesh. | A density field let me cut into a volume and examine the surface from inside. |

The voxel study gave me more geometric freedom. For the final village, I chose the simpler height field. A crossing that I could see from both banks made a better experiment about distance than a network of caves. I kept the river in the same place so I could change a home or a weather condition and still recognize the valley.

## Two references, two decisions

In [*Stardew Valley*](https://www.stardewvalley.net/about/) I was drawn to the way a morning routine connects a field to a town. My early interface asked the visitor to manage plots. That made it difficult to tell what Su could do independently. I gave Su the work of sowing, collecting and carrying food home. Now I can watch for the moment a private harvest makes it possible for a second person to arrive.

[Do Ho Suh's *Rubbing/Loving*](https://art21.org/read/conversation-starter-what-details-make-a-home/) made me think about the surfaces we touch repeatedly. I translated that idea into two records. A resident remembers reaching a place. The ground records each stretch walked, even on a trip that stops short. Someone else can use the resulting path. This is where a personal routine begins to shape shared space.

## An experiment that changed what I counted

In the [early behavior study](planning/PHASE3_BEHAVIOR.md), I held the seed at 42 and compared 60 days of plans per home, four choices a day. The same random draws let me isolate the effect of placement in that version.

| Home | Walk to farm | Farm choices out of 240 |
|---|---:|---:|
| Beside the farm | 8 m | 38 |
| East riverbank | 32 m | 11 |
| Remote southeast | 44 m | 10 |

The first move made a large difference. Another 12 metres barely changed the count. Distance was one influence among several. My river comparison was weaker because even distant homes in this narrow valley were often close to a bank.

![Earlier behavior panel showing the factors behind a plan](images/03-behavior-panel.png)

*Earlier interface. The counts above describe plans in this version, before the shop and exploration added new destinations.*

I had a more serious measurement problem. A log entry named `VISITED_FARM` could describe an intention. If a route failed, I could still count a meeting that never happened. I now keep plans separate from arrivals. The same idea governs the shop. Assigning a delivery leaves its shelves unchanged until Su reaches them.

## What the critique changed

**“Why is Mina just walking the same route?”** From a distant camera I couldn't tell a deliberate return from a loop in the animation. I added a resident view with a reason, destination and remaining walk. I also made repetition matter. A path can become easier to choose, while new plants have less chance to establish there.

**“Let the simulation play.”** Clicking through days made me the timekeeper. I added continuous playback and a guided sequence that follows the first harvest through a disruption and recovery. I kept the day counter visible so a cut between events is legible.

**“The valley feels murky.”** I used warm roofs and pale controls to separate the buildings and interface from the meadow. During a storm the scene loses colour. In the recording, the wide views still make the residents small and some greens read quite dark. The closer resident cameras help with the first issue. I would next compare the same framing in all three weather states.

![Mina in front of the reopened shop, with fallen trees around it](images/final-shop.jpg)

*Day 28. Mina is back at work. The ground around the shop is still littered with trunks.*

## Where I ended up

I initially treated recovery as a return to the opening image. My favourite result is that the village resumes its routine with a visibly different landscape. The trees expose a limit, too. They can fall across a visible path, but navigation still lets a resident walk through. My next experiment would add those trunks to the navigation grid and compare how long a detour persists after the obstruction is cleared.

[Continue to the rules of the valley →](SYSTEMS.md)
