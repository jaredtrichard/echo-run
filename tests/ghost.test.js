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
  mergePadRects,
  VIEW_W,
  CAMERA_FOCUS_X,
  playerScreenX,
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
    assert.strictEqual(parsed.doors.length, 1, level.id + " has one door");
    assert.strictEqual(parsed.doors[0].tw, 1, level.id + " door is one column");
    assert.ok(parsed.doors[0].th >= 3, level.id + " door is tall");
    level.rows.forEach((row, y) => {
      const doors = (row.match(/D/g) || []).length;
      assert.ok(doors <= 1, level.id + " row " + y + " stacks door tiles");
    });
  });
  const room1 = parseLevel(LEVELS[0]);
  assert.ok(room1.holdPads.length > 0);
  assert.ok(room1.holdPads.length <= 2, "room 1 pad is small");
  assert.strictEqual(mergePadRects(room1.holdPads).length, 1);
  const room2 = parseLevel(LEVELS[1]);
  assert.ok(room2.crateSpawns.length > 0);
  assert.ok(room2.switches.length <= 2, "room 2 switch is small");
  assert.strictEqual(mergePadRects(room2.switches).length, 1);
  const room3 = parseLevel(LEVELS[2]);
  assert.ok(room3.keys.length > 0);
  assert.ok(room3.timedPads.length > 0);
  assert.ok(room3.timedPads.length <= 2, "room 3 pad is small");
  assert.notDeepStrictEqual(LEVELS[1].rows, LEVELS[2].rows);
  assert.strictEqual(LEVELS[1].rows[4][5], ".", "room 2 drops through an interior hole");
  assert.strictEqual(LEVELS[1].rows[4][9], "#");
  assert.strictEqual(LEVELS[2].rows[4][1], ".", "room 3 is a left-hand cliff, not a hole");
  assert.strictEqual(LEVELS[2].rows[4][8], ".");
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

test("death stamps a ghost and a later death overwrites it with the second path only", () => {
  const game = createGame();
  hold(game, { left: false, right: true, jump: false }, 48);
  const pathA = game.recording.map((f) => ({
    x: f.x,
    y: f.y,
    vx: f.vx,
    facing: f.facing,
  }));
  assert.ok(pathA.length >= 48);
  const pathAMaxX = Math.max.apply(
    null,
    pathA.map((f) => f.x)
  );
  assert.ok(pathAMaxX > game.world.parsed.spawn.tx * TILE + 40);
  game.kill();
  assert.ok(game.ghost, "first death should stamp a ghost");
  assert.strictEqual(game.ghost.frames.length, pathA.length);
  assert.deepStrictEqual(
    game.ghost.frames.map((f) => ({ x: f.x, y: f.y, vx: f.vx, facing: f.facing })),
    pathA
  );
  const firstGhost = game.ghost;

  let pathB = null;
  const deathsBefore = game.deaths;
  for (let i = 0; i < 300; i++) {
    const secondLife = game.recording.map((f) => ({
      x: f.x,
      y: f.y,
      vx: f.vx,
      facing: f.facing,
    }));
    game.setInput({ left: true, right: false, jump: false });
    game.step();
    if (game.justDied || game.deaths > deathsBefore) {
      pathB = game.ghost.frames.map((f) => ({
        x: f.x,
        y: f.y,
        vx: f.vx,
        facing: f.facing,
      }));
      assert.strictEqual(
        pathB.length,
        secondLife.length + 1,
        "second stamp is the second life plus the death frame"
      );
      for (let n = 0; n < secondLife.length; n++) {
        assert.strictEqual(pathB[n].x, secondLife[n].x);
        assert.strictEqual(pathB[n].y, secondLife[n].y);
      }
      break;
    }
  }
  assert.ok(pathB, "second death should stamp a ghost");
  assert.notStrictEqual(game.ghost, firstGhost);
  assert.deepStrictEqual(
    game.ghost.frames.map((f) => ({ x: f.x, y: f.y, vx: f.vx, facing: f.facing })),
    pathB,
    "ghost frames must be exactly the second recording"
  );
  assert.notDeepStrictEqual(pathB, pathA);
  const pathBMaxX = Math.max.apply(
    null,
    pathB.map((f) => f.x)
  );
  const pathBMinX = Math.min.apply(
    null,
    pathB.map((f) => f.x)
  );
  assert.ok(
    pathBMaxX < pathAMaxX - 16,
    "second path must not keep the first path's rightmost reach"
  );
  assert.ok(pathBMinX < 4 * TILE, "second path should die toward the left thorns");

  for (let i = 0; i < pathA.length; i++) {
    if (pathA[i].x > pathA[0].x + 24) {
      const kept = game.ghost.frames.some(
        (g) => Math.abs(g.x - pathA[i].x) < 0.01 && Math.abs(g.y - pathA[i].y) < 0.01
      );
      assert.strictEqual(
        kept,
        false,
        "first-path sample must not remain after the second death"
      );
    }
  }

  let ghostMaxX = -Infinity;
  for (let i = 0; i < game.ghost.frames.length + 6; i++) {
    ghostMaxX = Math.max(ghostMaxX, game.ghost.x);
    game.setInput({ left: false, right: false, jump: false });
    game.step();
  }
  assert.ok(
    ghostMaxX < pathAMaxX - 16,
    "replay after overwrite must follow the second path only"
  );
  assert.ok(!game.ghosts, "ghosts must not stack on a list");
  assert.strictEqual(game.deaths, 2);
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
  const pads = game.world.parsed.timedPads;
  const pad = pads[pads.length - 1];
  game.player.x = pad.x + 4;
  game.player.y = pad.y - game.player.h + 2;
  game.setInput({ left: false, right: false, jump: false });
  game.step();
  assert.ok(game.world.timedTimer > 0);
  assert.strictEqual(game.world.doorOpen, true);

  game.player.x = 12 * TILE;
  game.player.y = 3 * TILE + 6;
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

test("first room teaches move, die, wait, go", () => {
  const game = createGame();
  assert.strictEqual(game.tutorialBeat(), "move");
  hold(game, { left: false, right: true, jump: false }, 20);
  assert.strictEqual(game.tutorialBeat(), "die");
  dieLeft(game, 240);
  assert.ok(game.ghost);
  assert.strictEqual(game.tutorialBeat(), "wait");
  hold(
    game,
    { left: false, right: false, jump: false },
    game.ghost.frames.length + 4
  );
  assert.strictEqual(game.world.doorOpen, true);
  assert.strictEqual(game.tutorialBeat(), "go");
  game.loadRoom(1);
  assert.strictEqual(game.tutorialBeat(), null);
});

test("rooms 2 and 3 cannot reach the exit on a first pass along the top", () => {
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

function dropLeft(game) {
  for (let i = 0; i < 180; i++) {
    game.setInput({ left: true, right: false, jump: false });
    game.step();
    if (game.player.y > 6 * TILE && game.player.grounded) return;
  }
}

function onUpperFloor(game) {
  return game.player.grounded && game.player.y < 5 * TILE;
}

test("room 2 two-pass win: ghost parks the crate on the switch", () => {
  const game = createGame();
  game.loadRoom(1);
  dropLeft(game);
  assert.ok(game.player.y > 6 * TILE, "should drop onto the crate ledge");
  for (let i = 0; i < 500; i++) {
    game.setInput({ left: false, right: true, jump: false });
    game.step();
    if (game.justDied) break;
  }
  assert.ok(game.ghost, "crate path should end in a death");
  for (let i = 0; i < game.ghost.frames.length + 16; i++) {
    game.setInput({ left: false, right: false, jump: false });
    game.step();
    if (game.world.doorOpen && i > 40) break;
  }
  assert.strictEqual(game.world.doorOpen, true);
  hold(game, { left: false, right: true, jump: false }, 400);
  assert.strictEqual(game.roomComplete, true);
  assert.strictEqual(game.won, false);
});

test("room 3 two-pass win: ghost touches key and timed pad", () => {
  const game = createGame();
  game.loadRoom(2);
  for (let i = 0; i < 400; i++) {
    game.setInput({ left: true, right: false, jump: false });
    game.step();
    if (game.justDied) break;
  }
  assert.ok(game.ghost);
  hold(
    game,
    { left: false, right: false, jump: false },
    game.ghost.frames.length + 8
  );
  assert.strictEqual(game.world.keyCollected, true);
  assert.ok(game.world.timedTimer > 0);
  assert.strictEqual(game.world.doorOpen, true);
  hold(game, { left: false, right: true, jump: false }, 400);
  assert.strictEqual(game.roomComplete, true);
  assert.strictEqual(game.won, true);
});

test("rooms 2 and 3 cannot be first-pass skipped without a ghost", () => {
  const plans = [
    function right(game, i) {
      return { left: false, right: true, jump: i % 40 < 8 };
    },
    function left(game, i) {
      return { left: true, right: false, jump: false };
    },
    function leftThenRight(game, i) {
      return { left: i < 80, right: i >= 80, jump: false };
    },
    function zigzag(game, i) {
      const phase = Math.floor(i / 70) % 2;
      return { left: phase === 0, right: phase === 1, jump: i % 25 < 5 };
    },
  ];
  for (const room of [1, 2]) {
    for (let p = 0; p < plans.length; p++) {
      const game = createGame();
      game.loadRoom(room);
      for (let i = 0; i < 700; i++) {
        game.setInput(plans[p](game, i));
        game.step();
        if (game.roomComplete) break;
      }
      assert.ok(
        !game.roomComplete || game.deaths > 0,
        "room " + room + " plan " + p + " first-pass skip"
      );
      if (game.deaths === 0) {
        assert.strictEqual(
          game.roomComplete,
          false,
          "room " + room + " plan " + p + " won with zero deaths"
        );
        assert.strictEqual(game.ghost, null);
      }
    }
  }
});

test("lower routes cannot jump back to the exit after opening the gate", () => {
  for (const room of [1, 2]) {
    const game = createGame();
    game.loadRoom(room);
    dropLeft(game);
    const goRight = room === 1;
    for (let i = 0; i < 400; i++) {
      game.setInput({ left: !goRight, right: goRight, jump: false });
      game.step();
      if (game.world.doorOpen) break;
    }
    assert.strictEqual(
      game.world.doorOpen,
      true,
      "room " + room + " puzzle should open the gate from below"
    );
    const startDeaths = game.deaths;
    for (let i = 0; i < 220; i++) {
      game.setInput({
        left: false,
        right: true,
        jump: game.player.grounded && i % 18 === 0,
      });
      game.step();
      if (game.roomComplete && game.deaths === startDeaths) {
        assert.fail("room " + room + " jumped back to the exit on the same life");
      }
      if (game.justDied) break;
    }
    if (game.deaths === startDeaths) {
      assert.strictEqual(game.roomComplete, false);
      assert.ok(game.player.y > 5 * TILE, "still on the lower route");
    } else {
      assert.strictEqual(game.roomComplete, false);
    }
  }
});

test("rooms 2 and 3 return jumps cannot climb to the exit on the first life", () => {
  const upperStand = 4 * TILE - 26;
  for (const room of [1, 2]) {
    const game = createGame();
    game.loadRoom(room);
    dropLeft(game);
    assert.ok(game.player.y > 6 * TILE, "room " + room + " should be on the lower route");
    const lowerY = game.player.y;
    assert.ok(
      lowerY - 120 > upperStand + 2,
      "room " +
        room +
        " lower stand " +
        lowerY.toFixed(1) +
        " is close enough for a 120px jump to reach upper stand " +
        upperStand
    );
    if (room === 1) {
      for (let i = 0; i < 30 && game.player.x < 5.6 * TILE; i++) {
        game.setInput({ left: false, right: true, jump: false });
        game.step();
      }
    }
    game.setInput({ left: false, right: false, jump: true });
    game.step();
    let peakY = game.player.y;
    for (let i = 0; i < 40; i++) {
      game.setInput({ left: false, right: false, jump: false });
      game.step();
      peakY = Math.min(peakY, game.player.y);
      if (game.player.grounded) break;
    }
    assert.ok(
      peakY > upperStand + 2,
      "room " +
        room +
        " jump peak " +
        peakY.toFixed(1) +
        " must stay below upper stand " +
        upperStand
    );
  }

  // Room 2: park the crate, stay alive on the ledge, jump toward the drop hole.
  {
    const game = createGame();
    game.loadRoom(1);
    dropLeft(game);
    for (let i = 0; i < 52; i++) {
      game.setInput({ left: false, right: true, jump: false });
      game.step();
    }
    for (let i = 0; i < 50; i++) {
      game.setInput({ left: false, right: false, jump: false });
      game.step();
      if (game.world.doorOpen) break;
    }
    assert.strictEqual(game.world.doorOpen, true, "crate should hold the door");
    assert.strictEqual(game.deaths, 0);
    const startDeaths = game.deaths;
    let climbed = false;
    for (let i = 0; i < 200; i++) {
      const onUpper = onUpperFloor(game);
      if (onUpper) climbed = true;
      game.setInput({
        left: !onUpper,
        right: onUpper,
        jump: !onUpper && game.player.grounded,
      });
      game.step();
      if (onUpperFloor(game)) climbed = true;
      if (game.roomComplete && game.deaths === startDeaths) {
        assert.fail("room 2 first-life climb reached the exit");
      }
      if (game.justDied) break;
    }
    assert.strictEqual(climbed, false, "room 2 jump must not land on the upper floor");
    assert.strictEqual(game.roomComplete, false);
    assert.ok(game.deaths === startDeaths || !game.roomComplete);
  }

  // Room 3: touch key and timed pad, then jump-right at the cliff overhang.
  {
    const game = createGame();
    game.loadRoom(2);
    dropLeft(game);
    for (let i = 0; i < 200; i++) {
      game.setInput({ left: true, right: false, jump: false });
      game.step();
      if (game.world.doorOpen) break;
      if (game.justDied) break;
    }
    assert.strictEqual(game.world.doorOpen, true, "key and pad should open the door");
    assert.strictEqual(game.deaths, 0);
    const startDeaths = game.deaths;
    let climbed = false;
    for (let i = 0; i < 220; i++) {
      if (onUpperFloor(game)) climbed = true;
      game.setInput({
        left: false,
        right: true,
        jump: game.player.grounded,
      });
      game.step();
      if (onUpperFloor(game)) climbed = true;
      if (game.roomComplete && game.deaths === startDeaths) {
        assert.fail("room 3 first-life climb reached the exit");
      }
      if (game.justDied) break;
    }
    assert.strictEqual(climbed, false, "room 3 jump must not land on the cliff");
    assert.strictEqual(game.roomComplete, false);
  }
});

test("camera stays idle until the first key", () => {
  const game = createGame();
  assert.strictEqual(game.camera.tracking, false);
  const x0 = game.camera.x;
  const y0 = game.camera.y;
  hold(game, { left: false, right: false, jump: false }, 45);
  assert.strictEqual(game.camera.tracking, false);
  assert.strictEqual(game.camera.x, x0);
  assert.strictEqual(game.camera.y, y0);
  assert.strictEqual(game.tutorialBeat(), "move");
});

test("after input, player x on screen stays near the left third", () => {
  const game = createGame();
  hold(game, { left: false, right: true, jump: false }, 12);
  assert.strictEqual(game.camera.tracking, true);
  let screenX = playerScreenX(game);
  assert.ok(
    Math.abs(screenX - CAMERA_FOCUS_X) < 2,
    "expected left-third framing, got " + screenX
  );
  assert.ok(
    Math.abs(screenX - VIEW_W / 2) > VIEW_W * 0.12,
    "player must not sit in the dead center"
  );
  const xAtArm = game.camera.x;
  hold(game, { left: false, right: true, jump: false }, 40);
  assert.ok(game.camera.x > xAtArm, "camera should track after the first key");
  screenX = playerScreenX(game);
  assert.ok(
    Math.abs(screenX - CAMERA_FOCUS_X) < 2,
    "player should stay near the left third while moving"
  );
});

test("new rooms freeze the camera until the next key", () => {
  const game = createGame();
  hold(game, { left: false, right: true, jump: false }, 8);
  assert.strictEqual(game.camera.tracking, true);
  game.loadRoom(1);
  assert.strictEqual(game.camera.tracking, false);
  const x0 = game.camera.x;
  hold(game, { left: false, right: false, jump: false }, 20);
  assert.strictEqual(game.camera.tracking, false);
  assert.strictEqual(game.camera.x, x0);
  hold(game, { left: false, right: true, jump: false }, 20);
  assert.strictEqual(game.camera.tracking, true);
  assert.ok(Math.abs(playerScreenX(game) - CAMERA_FOCUS_X) < 2);
});

console.log("\n" + passed + " tests passed");
