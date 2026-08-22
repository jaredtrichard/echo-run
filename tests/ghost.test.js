"use strict";

const assert = require("assert");
const {
  createGame,
  LEVELS,
  TILE,
  COLS,
  ROWS,
  aabb,
  ghostBody,
  isSolidTile,
  parseLevel,
  TIMED_PAD_FRAMES,
} = require("../js/core.js");

let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log("ok  " + name);
}

function hold(game, input, n) {
  for (let i = 0; i < n; i++) {
    game.setInput(input);
    game.step();
  }
}

function dieLeft(game, limit) {
  const startDeaths = game.deaths;
  for (let i = 0; i < (limit || 240); i++) {
    game.setInput({ left: true, right: false, jump: false });
    game.step();
    if (game.justDied || game.deaths > startDeaths) return;
  }
  assert.ok(game.deaths > startDeaths, "expected a death while walking left");
}

test("levels parse as one-screen rooms", () => {
  assert.strictEqual(LEVELS.length, 3);
  LEVELS.forEach((level) => {
    const parsed = parseLevel(level);
    assert.ok(parsed.spawn);
    assert.ok(parsed.exit);
    assert.ok(parsed.door);
  });
  assert.strictEqual(parseLevel(LEVELS[0]).holdPads.length > 0, true);
  assert.strictEqual(parseLevel(LEVELS[1]).crateSpawns.length > 0, true);
  assert.ok(parseLevel(LEVELS[2]).keys.length > 0);
  assert.ok(parseLevel(LEVELS[2]).timedPads.length > 0);
});

test("ghost recording stores the walked path", () => {
  const game = createGame();
  const startX = game.player.x;
  hold(game, { left: false, right: true, jump: false }, 20);
  assert.ok(game.recording.length >= 20);
  assert.ok(game.player.x > startX);
  const last = game.recording[game.recording.length - 1];
  assert.ok(Math.abs(last.x - game.player.x) < 0.001);
});

test("death stamps a ghost and overwrites instead of stacking", () => {
  const game = createGame();
  dieLeft(game, 240);
  assert.ok(game.ghost, "first death should stamp a ghost");
  assert.strictEqual(Array.isArray(game.ghost.frames), true);
  assert.ok(game.ghost.frames.length > 10);
  const firstLen = game.ghost.frames.length;
  const firstLastX = game.ghost.frames[firstLen - 1].x;

  hold(game, { left: false, right: true, jump: false }, 35);
  const midX = game.player.x;
  dieLeft(game, 300);
  assert.ok(game.ghost, "second death should still leave exactly one ghost");
  assert.ok(game.ghost.frames.length > 10);
  const secondLastX = game.ghost.frames[game.ghost.frames.length - 1].x;
  assert.ok(
    game.ghost.frames.length !== firstLen ||
      Math.abs(secondLastX - firstLastX) > 0.5 ||
      Math.abs(midX - game.world.parsed.spawn.tx * TILE) > 4,
    "overwrite path should differ from the first stamp"
  );
  assert.ok(!game.ghosts, "ghosts must not stack on a list");
});

test("world resets on death and the new ghost is the only stamp", () => {
  const game = createGame();
  dieLeft(game, 240);
  assert.strictEqual(game.world.holdPressed, false);
  hold(game, { left: false, right: false, jump: false }, game.ghost.frames.length + 4);
  assert.strictEqual(game.world.holdPressed, true, "stamped ghost should re-hold the pad");
  const firstFrames = game.ghost.frames;
  dieLeft(game, 240);
  assert.ok(game.ghost);
  assert.ok(game.ghost.frames !== firstFrames);
  hold(game, { left: false, right: false, jump: false }, 5);
  assert.ok(game.ghost.frames);
});

test("ghost is pass-through and is not a solid platform", () => {
  const game = createGame();
  dieLeft(game, 240);
  hold(game, { left: true, right: false, jump: false }, 80);
  const g = ghostBody(game);
  assert.ok(g);
  assert.ok(aabb(game.player, g), "player should be able to overlap the ghost");
  assert.strictEqual(game.ghostBlocksPlayer(), false);

  const blockedByGhost = isSolidTile(
    game.world,
    Math.floor((g.x + g.w / 2) / TILE),
    Math.floor((g.y + g.h / 2) / TILE)
  );
  assert.strictEqual(
    blockedByGhost,
    false,
    "ghost occupancy must not be written into the solid tile grid"
  );

  const x0 = game.player.x;
  hold(game, { left: false, right: true, jump: false }, 12);
  assert.ok(game.player.x > x0, "walking through a ghost must not stop the player");
});

test("room 1 is unwinnable without a ghost", () => {
  const game = createGame();
  hold(game, { left: false, right: true, jump: false }, 400);
  hold(game, { left: false, right: true, jump: true }, 40);
  hold(game, { left: false, right: true, jump: false }, 200);
  assert.strictEqual(game.roomComplete, false);
  assert.strictEqual(game.ghost, null);
  assert.ok(game.player.x < game.world.parsed.exit.x - 8);
});

test("room 1 two-pass win: die on the pad, then walk through", () => {
  const game = createGame();
  dieLeft(game, 240);
  assert.ok(game.ghost);
  hold(game, { left: false, right: false, jump: false }, game.ghost.frames.length + 4);
  assert.strictEqual(game.world.doorOpen, true, "ghost should keep the hold pad pressed");
  hold(game, { left: false, right: true, jump: false }, 400);
  assert.strictEqual(game.roomComplete, true);
  assert.strictEqual(game.won, false);
});

test("ghost has no key inventory; keys are world objects", () => {
  const game = createGame();
  game.loadRoom(2);
  assert.strictEqual(game.ghost, null);
  assert.strictEqual(game.world.keyCollected, false);
  const key = game.world.keys[0];
  game.player.x = key.x;
  game.player.y = key.y - 4;
  game.setInput({ left: false, right: false, jump: false });
  game.step();
  assert.strictEqual(game.world.keyCollected, true);
  assert.strictEqual(game.world.keys[0].taken, true);
  assert.ok(!game.player.keys);
  assert.ok(!game.player.inventory);

  game.kill();
  assert.strictEqual(game.world.keyCollected, false, "death resets world keys");
  assert.strictEqual(game.world.keys[0].taken, false);
  assert.ok(game.ghost);
  assert.ok(game.ghost.keys === undefined);
  assert.ok(game.ghost.inventory === undefined);
});

test("ghost can collect a world key by replaying the path", () => {
  const game = createGame();
  game.loadRoom(2);
  const key = game.world.keys[0];
  hold(game, { left: false, right: true, jump: false }, 40);
  game.player.x = key.x;
  game.player.y = key.y - 6;
  game.setInput({ left: false, right: false, jump: false });
  game.step();
  assert.strictEqual(game.world.keyCollected, true);
  game.player.x = 28 * TILE;
  game.player.y = 11 * TILE;
  game.setInput({ left: false, right: true, jump: false });
  game.step();
  if (!game.justDied) game.kill();
  assert.ok(game.ghost);
  assert.strictEqual(game.world.keyCollected, false);
  hold(game, { left: false, right: false, jump: false }, game.ghost.frames.length + 8);
  assert.strictEqual(game.world.keyCollected, true, "ghost replay should take the key");
  assert.ok(game.ghost.keys === undefined);
});

test("ghost pushes crates and crate-switch opens the door", () => {
  const game = createGame();
  game.loadRoom(1);
  hold(game, { left: false, right: false, jump: false }, 25);
  const crate = game.world.crates[0];
  crate.x = game.player.x + game.player.w - 1;
  crate.y = game.player.y + game.player.h - crate.h;
  const start = crate.x;
  hold(game, { left: false, right: true, jump: false }, 25);
  assert.ok(game.world.crates[0].x > start + 8, "walking into a crate should push it");

  const sw = game.world.parsed.switches[0];
  game.world.crates[0].x = sw.x + 1;
  game.world.crates[0].y = sw.y - game.world.crates[0].h;
  game.world.crates[0].vx = 0;
  game.world.crates[0].vy = 0;
  game.setInput({ left: false, right: false, jump: false });
  game.step();
  assert.strictEqual(game.world.switchPressed, true);
  assert.strictEqual(game.world.doorOpen, true);
});

test("timed hold pad stays active after leaving, then expires", () => {
  const game = createGame();
  game.loadRoom(2);
  game.world.keyCollected = true;
  const pad = game.world.parsed.timedPads[0];
  game.player.x = pad.x + 4;
  game.player.y = pad.y - game.player.h + 2;
  game.setInput({ left: false, right: false, jump: false });
  game.step();
  assert.ok(game.world.timedTimer > 0);
  assert.strictEqual(game.world.doorOpen, true);

  game.player.x = 4 * TILE;
  game.player.y = 4 * TILE;
  let stillOpen = 0;
  for (let i = 0; i < TIMED_PAD_FRAMES + 10; i++) {
    game.setInput({ left: false, right: false, jump: false });
    game.step();
    if (game.world.doorOpen) stillOpen += 1;
  }
  assert.ok(stillOpen > 10, "door should remain open for a time after leaving");
  assert.strictEqual(game.world.timedTimer, 0);
  assert.strictEqual(game.world.doorOpen, false);
});

function standingOnClosedDoor(game) {
  if (game.world.doorOpen) return false;
  const p = game.player;
  if (!p.grounded) return false;
  const door = game.world.parsed.door;
  const feet = p.y + p.h;
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      if (!door[ty][tx]) continue;
      const top = ty * TILE;
      const left = tx * TILE;
      const onTop = Math.abs(feet - top) <= 2;
      const overlapX = p.x + p.w > left && p.x < left + TILE;
      if (onTop && overlapX) return true;
    }
  }
  return false;
}

function firstPassVault(room, jumpWhen) {
  const game = createGame();
  game.loadRoom(room);
  let landed = false;
  for (let i = 0; i < 500; i++) {
    game.setInput({
      left: false,
      right: true,
      jump: jumpWhen(game),
    });
    game.step();
    if (game.world.doorOpen) {
      return { result: "door-opened", game: game };
    }
    if (game.roomComplete) {
      return { result: "exit", game: game };
    }
    if (standingOnClosedDoor(game)) {
      landed = true;
      break;
    }
    if (game.justDied || game.player.y > 8 * TILE) break;
  }
  return { result: landed ? "landed" : "blocked", game: game };
}

test("room 2 and 3 cannot reach the exit on a first pass along the top", () => {
  for (const room of [1, 2]) {
    const game = createGame();
    game.loadRoom(room);
    hold(game, { left: false, right: true, jump: true }, 8);
    hold(game, { left: false, right: true, jump: false }, 30);
    hold(game, { left: false, right: true, jump: true }, 8);
    hold(game, { left: false, right: true, jump: false }, 250);
    assert.strictEqual(game.roomComplete, false, "room " + room + " first pass");
  }
});

test("rooms 2 and 3 closed doors cannot be vaulted or landed on", () => {
  const jumpPlans = [
    function holdJump() {
      return true;
    },
    function gapJump(game) {
      return (
        game.player.grounded &&
        game.player.x > 8.4 * TILE &&
        game.player.x < 11 * TILE
      );
    },
    function gapThenVault(game) {
      if (!game.player.grounded) return false;
      const x = game.player.x;
      if (x > 8.4 * TILE && x < 10 * TILE) return true;
      if (x > 13 * TILE && x < 18 * TILE) return true;
      return false;
    },
  ];
  for (let x = 64; x <= 352; x += 8) {
    jumpPlans.push(
      (function (at) {
        return function jumpFrom(game) {
          return (
            game.player.grounded && game.player.x >= at && game.player.x < at + 12
          );
        };
      })(x)
    );
  }
  for (const room of [1, 2]) {
    for (let i = 0; i < jumpPlans.length; i++) {
      const attempt = firstPassVault(room, jumpPlans[i]);
      assert.notStrictEqual(
        attempt.result,
        "exit",
        "room " + room + " first-pass vault reached the exit"
      );
      assert.notStrictEqual(
        attempt.result,
        "landed",
        "room " + room + " first-pass vault landed on the closed door"
      );
      assert.notStrictEqual(
        attempt.result,
        "door-opened",
        "room " + room + " door opened without a ghost"
      );
    }
  }
});

function dropDown(game) {
  for (let i = 0; i < 90; i++) {
    game.setInput({ left: false, right: true, jump: false });
    game.step();
    if (game.player.y > 8 * TILE && game.player.grounded) return;
  }
}

function jumpUpperGap(game, n) {
  for (let i = 0; i < n; i++) {
    const onUpper = game.player.y < 7 * TILE;
    const nearGap =
      onUpper &&
      game.player.grounded &&
      game.player.x > 8.4 * TILE &&
      game.player.x < 10.0 * TILE;
    game.setInput({ left: false, right: true, jump: nearGap });
    game.step();
    if (game.roomComplete) return;
  }
}

test("room 2 two-pass win: ghost shoves the crate onto the switch", () => {
  const game = createGame();
  game.loadRoom(1);
  dropDown(game);
  hold(game, { left: true, right: false, jump: false }, 220);
  for (let i = 0; i < 500; i++) {
    game.setInput({ left: false, right: true, jump: false });
    game.step();
    if (game.justDied) break;
  }
  assert.ok(game.ghost, "crate path should end in a death");
  for (let i = 0; i < game.ghost.frames.length + 8; i++) {
    game.setInput({ left: false, right: false, jump: false });
    game.step();
    if (game.world.doorOpen && i > 80) break;
  }
  assert.strictEqual(game.world.doorOpen, true);
  jumpUpperGap(game, 140);
  hold(game, { left: false, right: true, jump: false }, 260);
  assert.strictEqual(game.roomComplete, true);
});

test("room 3 two-pass win: ghost touches key and timed pad", () => {
  const game = createGame();
  game.loadRoom(2);
  dropDown(game);
  hold(game, { left: true, right: false, jump: false }, 80);
  assert.strictEqual(game.world.keyCollected, true);
  for (let i = 0; i < 500; i++) {
    game.setInput({ left: false, right: true, jump: false });
    game.step();
    if (game.justDied) break;
  }
  assert.ok(game.ghost);
  jumpUpperGap(game, 140);
  for (let i = 0; i < 400; i++) {
    game.setInput({ left: false, right: game.world.doorOpen, jump: false });
    game.step();
    if (game.roomComplete) break;
  }
  assert.strictEqual(game.roomComplete, true);
  assert.strictEqual(game.won, true);
});

console.log("\n" + passed + " tests passed");
