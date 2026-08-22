# Woods Escape — Plan

Rebrand of Echo Run. A lost kid. Spooky woods. The only way out is to die, stamp a ghost of the last walk, and use that copy to open a door you cannot open alone.

## Conceptual map

West to east, a single trail out. Each clearing is one screen. Completing a room walks you to the next node. The level selector draws this trail; play follows it.

```
 THE FALLEN PATH          THE THICKET           THE HOLLOW            THE EDGE
 ┌──────────────┐        ┌──────────┐        ┌─────────────┐       ┌───────────┐
 │ 1 First Fall │───────▶│ 3 Weight │───────▶│ 4 Lantern   │──┐    │ 7 Way Out │
 │ 2 Two Stamps │        └──────────┘        │ 5 Two Hands │  │    └─────▲─────┘
 └──────┬───────┘                             └──────┬──────┘  │          │
        │  drop into twin roots                      │         │    ROOT MAZE
        ▼                                            ▼         │    ┌──────────┐
   (ghost holds what you cannot)              (key + clock)    └───▶│ 6 Parked │
                                                                    └──────────┘
```

**How rooms connect**

- **Fallen Path** (rooms 1–2): the ditch where he first dies. Same-floor pad, then a drop to a second pad. Teaches stamping, then that two bodies can stand two places.
- **The Thicket** (room 3): a hole in the floor. Weight belongs below. High path is the way out.
- **The Hollow** (rooms 4–5): a left-hand cliff, not another hole. Timed light, then a key that only exists on the death path.
- **Root Maze** (room 6): hole again, crate and key on the same fall. Both must stay true at once.
- **The Edge** (room 7): hole, a clock on the high doorstep, a hold pad below. Ghost holds the pit; you start the clock; you leave.

There is no overworld walking. The map is the menu. In play, finishing a clearing loads the next one on the trail. The last clearing is the tree line.

## Opening story screens

Not video. Six cartoon stills, canvas-drawn, bigger and more rendered than the in-game sprite. Keyboard only: Right / Space / Enter advances, Left goes back, Esc skips.

Each still is a locked frame: painted woods, one kid pose, a caption under the art. No typewriter, no sliding titles.

### Still 1 — The wrong fork

Night pines packed to the edges. A dirt path. Moon clipped by a trunk. The kid stands mid-path, small, lantern in his right hand throwing a warm cone on the needles. He is looking deeper in, not back. Caption: **He took the wrong fork after dark.**

### Still 2 — The ground lets go

Closer. A black pit opens under a snag of roots. The kid is already in the air, limbs out, lantern leaving his hand. Pale thorns wait at the bottom, many and sharp. Caption: **The ground let go.**

### Still 3 — The woods take him

He is crumpled on the spikes, lantern on its side, glow dead. Head down. No motion in the frame. Caption: **The woods took him.**

### Still 4 — They will not keep him

Split beat. The body is still on the thorns, going pale. At the rim of the pit the same kid sits up in living color, gasping, lantern back in his fist. Caption: **They would not keep him.**

### Still 5 — The last walk plays again

The living kid stands at the rim, watching. A pale copy of him walks the same dirt, steps off the same root, and falls onto the same spikes. Caption: **A pale copy walked the same last steps.**

### Still 6 — The rule

Two figures on the path: one warm, one cold. No pit. Caption: **The woods keep only the last walk. Die to stamp a ghost. There is no retry.**

This sequence is the tutorial. In-room text does not animate and does not change beats. Rooms are readable from fixed geometry and a fixed hint.

## Title menu

Full-canvas woods, same night palette as play. No pulsing text.

```
           WOODS ESCAPE
     a lost kid · one ghost · get out

        > Walk into the trees
          The fall
          Choose a clearing
```

- **Walk into the trees** — plays the six stills, then room 1, then the trail in order.
- **The fall** — stills only, then back to this menu.
- **Choose a clearing** — the map.

Up / Down / W / S to move the marker. Enter / Space to confirm. Click a line. How-to is three static lines under the menu (move, die to stamp, ghost is not a platform). Esc is idle here.

Win screen: open sky through the last trunks. **The tree line.** Enter returns to this menu, not a retry of the room.

## Level selector

The conceptual map, drawn. A dirt trail west to east through tree silhouettes. Seven lantern nodes on the path. The selected node is a ring, not a bounce. Room name and region sit in a fixed caption bar at the bottom.

| Node | Region         | Room            |
|------|----------------|-----------------|
| 1    | The Fallen Path | First Fall     |
| 2    | The Fallen Path | Two Stamps     |
| 3    | The Thicket     | Borrowed Weight|
| 4    | The Hollow      | Lantern Gate   |
| 5    | The Hollow      | A Door For Two |
| 6    | Root Maze       | Parked Light   |
| 7    | The Edge        | The Way Out    |

Left / Right to move along the trail. Enter loads that room. Esc returns to the title. Completing a selected room still walks the trail forward so the map stays true.

## Full room list

Every room is one screen, 30×15 tiles. One tall door, one column, collision as tall as the art, jump height unchanged. Unwinnable without a ghost. First life does the work on a path you cannot climb back from (or on a pad you must leave). Death overwrites the ghost. Second life takes the high path while the copy repeats.

No moving or animating text in any room. Hint and name are fixed. Keys do not bob. Pads may light because that is the puzzle state, not a banner.

### 1. First Fall — The Fallen Path

**Door:** hold (any body on the floor pad).
**Layout:** same floor as the exit. Pad and thorns on the left. Tall gate in the middle. Exit on the right.
**First pass:** walk left onto the pad, into the thorns. You cannot hold the pad and also be through the gate.
**Second pass:** the ghost stands on the pad. Walk the open way.
**Teaches:** die to stamp; the ghost holds a pad; there is no retry button.

### 2. Two Stamps — The Fallen Path

**Door:** dual-hold (every hold pad occupied at once).
**Layout:** high path with a hole on the left of spawn and a hold *strip* in the floor through the doorway, so you stay on it while you pass. Below: a second hold pad and thorns, too far to jump back.
**First pass:** drop, die on the lower pad. Standing on the upper strip alone does nothing.
**Second pass:** stay high. Ghost holds the pit. You walk the doorstep strip. The gate wants both.
**Teaches:** two bodies, two places. You cannot be your own ghost.

### 3. Borrowed Weight — The Thicket

**Door:** crate switch.
**Layout:** hole left of spawn. Crate on a lower ledge. Gap dumps the crate onto a small switch. Spikes after. High path cannot reach the box.
**First pass:** drop, shove the crate onto the switch, die in the thorns. You cannot climb back to the exit.
**Second pass:** ghost repeats the shove. The box stays. Take the high path.
**Teaches:** the ghost pushes crates; a parked weight is a held switch.

### 4. Lantern Gate — The Hollow

**Door:** timed (clock starts when a body touches the strip, then counts down).
**Layout:** left-hand cliff, not a hole. Timed tiles in the lower floor, thorns further left so the last death is off the strip. Ghost must not freeze on the pad or the clock never matters.
**First pass:** drop the cliff, cross the strip, die. Stuck below.
**Second pass:** wait for the copy to brush the strip, then run the high path before the light dies.
**Teaches:** timed holds; a stamp is a schedule, not a forever button.

### 5. A Door For Two — The Hollow

**Door:** key and timed strip together.
**Layout:** same cliff. Key sits on the death path. Timed tiles underfoot. Last frames can stay on the strip; the key is the extra cost.
**First pass:** drop, touch the key, stand on the strip, die. No climb back.
**Second pass:** ghost takes the key and wakes the clock. Race home.
**Teaches:** keys are world objects; the ghost has no inventory; it can still touch a key by walking through it.

### 6. Parked Light — Root Maze

**Door:** key and crate switch together.
**Layout:** hole, crate ledge, gap, switch below. Key sits on the switch platform in the fall. High path has neither.
**First pass:** drop, park the crate, fall onto the key, die. Reset throws crate and key back; only the stamp keeps the work.
**Second pass:** ghost parks the weight and takes the key. Walk the high path.
**Teaches:** one ghost path can do two jobs; overwrite if the path was sloppy.

### 7. The Way Out — The Edge

**Door:** hold and timer together.
**Layout:** hole left of spawn. Timed tile in the high floor against the door. Below: a hold pad and thorns (ghost dies on the pad and stays).
**First pass:** the doorstep clock is not enough. Drop, die on the lower pad.
**Second pass:** ghost holds the pit. You strike the timed tile; the gate wants both. Walk through while the light lasts.
**Teaches:** the last room is both people at once: a copy on a pad, a kid on a clock, then the tree line.

## Rules this build keeps

- Last death overwrites the ghost. Die to stamp. No retry button.
- Ghost is pass-through (cannot jump on it). It still works pads, crates, keys, and timed holds. No ghost inventory.
- Closed doors cannot be vaulted: one tall door visual, tall collision. Jump height is not cut.
- Camera frames the kid in the left third. Idle until the first move key, and idle again on each new room until a key.
- Physics locked at 60Hz. Blur and hiding the tab clear stuck keys. Death particles spawn at the kill position.
- Tests cover overwrite-on-second-death, no first-pass skip, no vault, camera idle, and that every leftover room is still two-pass.
