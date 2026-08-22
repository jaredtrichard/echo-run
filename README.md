# Woods Escape

A two-pass ghost puzzle-platformer. You are a lost kid in the woods. When you die, a pale ghost of your last path is stamped into the trees. There is no retry button. The only way to leave a new ghost is to die. Get out.

This is the Echo Run rebrand: the same stamp-and-walk loop, stretched into a trail of seven clearings.

## Play

Open `index.html` in a browser. No build step, no backend.

Title menu: story stills, then the woods, or jump to a clearing on the map.

## Controls

- Move: Arrow keys or A/D
- Jump: Space, W, or Up
- Menus: Up / Down, Left / Right, Enter, Esc

## The trail

Each clearing is one screen and unwinnable alone. See `docs/ESCAPE-PLAN.md` for the map.

1. **First Fall** — die on the pad, then walk the open way.
2. **Two Stamps** — two pads, two bodies.
3. **Borrowed Weight** — park the box, take the high path.
4. **Lantern Gate** — the copy only brushes the light.
5. **A Door For Two** — a key on a path you cannot win from, and a clock.
6. **Parked Light** — crate and key on the same fall.
7. **The Way Out** — the copy holds the pit; you strike the clock.

The ghost is pass-through: you cannot stand or jump on it. It has no inventory. It still presses switches, pushes crates, and touches keys the same way you did.

A sloppy death is the helper you get until you die again.

## Tests

```bash
npm test
```
