# Echo Run

A two-pass ghost puzzle-platformer. You are a lost kid in the woods. When you die, a pale ghost of your last path is stamped into the trees. There is no retry button. The only way to leave a new ghost is to die.

## Play

Open `index.html` in a browser. No build step, no backend.

## Controls

- Move: Arrow keys or A/D
- Jump: Space, W, or Up

## The loop

Each of the three rooms is unwinnable alone.

1. **The First Echo** — a short on-screen tutorial. The HOLD pad opens the gate only while someone is on it. Walk into the thorns while standing on the pad. Your ghost stays. Use the open path.
2. **Borrowed Weight** — drop through the hole onto a crate ledge. Push the box so it falls onto the CRATE switch, then die. The ghost repeats the shove. Take the high path through the gate.
3. **A Door For Two** — a cliff, not another pit. The key is just an object on a path you cannot take while winning. The TIME pad only keeps the gate for a few seconds. Stamp a ghost that touches both, then race the ticking readout.

The ghost is pass-through: you cannot stand or jump on it. It has no inventory. It still presses switches, pushes crates, and touches keys the same way you did.

A sloppy death is the helper you get until you die again.

## Tests

```bash
npm test
```
