(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.EchoRun = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var TILE = 32;
  var COLS = 30;
  var ROWS = 15;
  var WIDTH = COLS * TILE;
  var HEIGHT = ROWS * TILE;

  var PLAYER_W = 18;
  var PLAYER_H = 26;
  var CRATE_SIZE = 30;
  var MOVE_SPEED = 3.35;
  var AIR_SPEED = 3.35;
  var GRAVITY = 0.42;
  var JUMP_VEL = -10.05;
  var MAX_FALL = 11.5;
  var COYOTE_FRAMES = 6;
  var JUMP_BUFFER = 8;
  var TIMED_PAD_FRAMES = 300;
  var VIEW_W = 20 * TILE;
  var VIEW_H = 10 * TILE;
  var CAMERA_FOCUS_X = VIEW_W / 3;
  var CAMERA_FOOT_Y = VIEW_H * 0.78;

  var LEVELS = [
    {
      id: "first-fall",
      name: "First Fall",
      region: "The Fallen Path",
      hint: "Die on the pad. The woods keep that path. You walk the open way.",
      door: "hold",
      path: "floor",
      map: { x: 78, y: 300 },
      rows: [
        "##############################",
        "######.........D........######",
        "#..............D.............#",
        "#..............D.............#",
        "#..............D.............#",
        "#..............D.............#",
        "#..............D.............#",
        "#^.....P.......D...........E.#",
        "##H###########################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "two-stamps",
      name: "Two Stamps",
      region: "The Fallen Path",
      hint: "One body cannot stand in two pits. Stamp the lower pad.",
      door: "dual-hold",
      path: "hole",
      map: { x: 196, y: 248 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#####..########HHHHHH#########",
        "#............................#",
        "#............................#",
        "#^...........................#",
        "##H###########################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "borrowed-weight",
      name: "Borrowed Weight",
      region: "The Thicket",
      hint: "Leave the weight. Take the high path.",
      door: "switch",
      path: "hole",
      map: { x: 318, y: 292 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#####..#######################",
        "#............................#",
        "#............................#",
        "#............................#",
        "#....C.......................#",
        "#########...##...............#",
        "#............................#",
        "#^.......^^^................^#",
        "#........SS###################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "lantern-gate",
      name: "Lantern Gate",
      region: "The Hollow",
      hint: "The copy only brushes the light. Hurry while it lasts.",
      door: "timed",
      path: "cliff",
      map: { x: 438, y: 210 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#........#####################",
        "#............................#",
        "#............................#",
        "#^...........................#",
        "#####TT#######################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "door-for-two",
      name: "A Door For Two",
      region: "The Hollow",
      hint: "Borrow a hand, then hurry.",
      door: "key-timed",
      path: "cliff",
      map: { x: 552, y: 262 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#........#####################",
        "#............................#",
        "#............................#",
        "#^K..........................#",
        "#TT###########################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "parked-light",
      name: "Parked Light",
      region: "Root Maze",
      hint: "Park the box. Take the key on the same fall.",
      door: "key-switch",
      path: "hole",
      map: { x: 672, y: 188 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#####..#######################",
        "#............................#",
        "#............................#",
        "#............................#",
        "#....CK......................#",
        "#########...##...............#",
        "#............................#",
        "#^.......^K^................^#",
        "#........SS###################",
        "##############################",
        "##############################",
      ],
    },
    {
      id: "way-out",
      name: "The Way Out",
      region: "The Edge",
      hint: "The copy holds the pit. You strike the clock.",
      door: "hold-timed",
      path: "hole",
      map: { x: 812, y: 236 },
      rows: [
        "##############################",
        "#...............D............#",
        "#...............D............#",
        "#........P......D..........E.#",
        "#####..########TT#############",
        "#............................#",
        "#............................#",
        "#^...........................#",
        "##H###########################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
        "##############################",
      ],
    },
  ];

  function aabb(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function overlapX(a, b) {
    return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  }

  function overlapY(a, b) {
    return Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  }

  function tileRect(tx, ty) {
    return { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE };
  }

  function mergePadRects(rects) {
    if (!rects.length) return [];
    var sorted = rects.slice().sort(function (a, b) {
      return a.y - b.y || a.x - b.x;
    });
    var out = [];
    var cur = {
      x: sorted[0].x,
      y: sorted[0].y,
      w: sorted[0].w,
      h: sorted[0].h,
    };
    for (var i = 1; i < sorted.length; i++) {
      var r = sorted[i];
      if (r.y === cur.y && r.h === cur.h && r.x === cur.x + cur.w) {
        cur.w += r.w;
      } else {
        out.push(cur);
        cur = { x: r.x, y: r.y, w: r.w, h: r.h };
      }
    }
    out.push(cur);
    return out;
  }

  function doorClusters(door) {
    var seen = [];
    var clusters = [];
    var y, x;
    for (y = 0; y < ROWS; y++) {
      seen[y] = [];
      for (x = 0; x < COLS; x++) seen[y][x] = false;
    }
    function flood(sx, sy) {
      var stack = [[sx, sy]];
      var minX = sx;
      var minY = sy;
      var maxX = sx;
      var maxY = sy;
      seen[sy][sx] = true;
      while (stack.length) {
        var p = stack.pop();
        var cx = p[0];
        var cy = p[1];
        if (cx < minX) minX = cx;
        if (cy < minY) minY = cy;
        if (cx > maxX) maxX = cx;
        if (cy > maxY) maxY = cy;
        var n = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (var i = 0; i < n.length; i++) {
          var nx = n[i][0];
          var ny = n[i][1];
          if (ny < 0 || ny >= ROWS || nx < 0 || nx >= COLS) continue;
          if (!door[ny][nx] || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          stack.push([nx, ny]);
        }
      }
      return {
        x: minX * TILE,
        y: minY * TILE,
        w: (maxX - minX + 1) * TILE,
        h: (maxY - minY + 1) * TILE,
        tx: minX,
        ty: minY,
        tw: maxX - minX + 1,
        th: maxY - minY + 1,
      };
    }
    for (y = 0; y < ROWS; y++) {
      for (x = 0; x < COLS; x++) {
        if (!door[y][x] || seen[y][x]) continue;
        clusters.push(flood(x, y));
      }
    }
    return clusters;
  }

  function cloneFrames(frames) {
    var out = [];
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      out.push({ x: f.x, y: f.y, vx: f.vx, facing: f.facing });
    }
    return out;
  }

  function parseLevel(level) {
    if (level.rows.length !== ROWS) {
      throw new Error("Level " + level.id + " must have " + ROWS + " rows");
    }
    var solid = [];
    var door = [];
    var holdPads = [];
    var switches = [];
    var timedPads = [];
    var spikes = [];
    var crateSpawns = [];
    var keys = [];
    var spawn = null;
    var exit = null;

    for (var y = 0; y < ROWS; y++) {
      var row = level.rows[y];
      if (row.length !== COLS) {
        throw new Error(
          "Level " + level.id + " row " + y + " length " + row.length
        );
      }
      solid[y] = [];
      door[y] = [];
      for (var x = 0; x < COLS; x++) {
        var ch = row[x];
        solid[y][x] = ch === "#" || ch === "H" || ch === "S" || ch === "T";
        door[y][x] = ch === "D";
        if (ch === "H") holdPads.push(tileRect(x, y));
        if (ch === "S") switches.push(tileRect(x, y));
        if (ch === "T") timedPads.push(tileRect(x, y));
        if (ch === "^") spikes.push(tileRect(x, y));
        if (ch === "C") {
          crateSpawns.push({
            x: x * TILE + (TILE - CRATE_SIZE) / 2,
            y: y * TILE + TILE - CRATE_SIZE,
          });
        }
        if (ch === "K") {
          keys.push({
            x: x * TILE + 8,
            y: y * TILE + 8,
            w: 16,
            h: 16,
            taken: false,
          });
        }
        if (ch === "P") spawn = { tx: x, ty: y };
        if (ch === "E") exit = tileRect(x, y);
      }
    }
    if (!spawn || !exit) {
      throw new Error("Level " + level.id + " needs spawn and exit");
    }
    return {
      id: level.id,
      name: level.name,
      region: level.region,
      hint: level.hint,
      doorMode: level.door,
      path: level.path,
      map: level.map,
      solid: solid,
      door: door,
      doors: doorClusters(door),
      holdPads: holdPads,
      switches: switches,
      timedPads: timedPads,
      spikes: spikes,
      crateSpawns: crateSpawns,
      keys: keys,
      spawn: spawn,
      exit: exit,
    };
  }

  function spawnPlayer(spawn) {
    return {
      x: spawn.tx * TILE + (TILE - PLAYER_W) / 2,
      y: spawn.ty * TILE + TILE - PLAYER_H,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyote: 0,
      jumpBuf: 0,
      alive: true,
    };
  }

  function cloneKeys(keys) {
    return keys.map(function (k) {
      return { x: k.x, y: k.y, w: k.w, h: k.h, taken: false };
    });
  }

  function spawnCrates(spawns) {
    return spawns.map(function (s) {
      return { x: s.x, y: s.y, w: CRATE_SIZE, h: CRATE_SIZE, vx: 0, vy: 0 };
    });
  }

  function createWorld(level) {
    var parsed = parseLevel(level);
    return {
      parsed: parsed,
      crates: spawnCrates(parsed.crateSpawns),
      keys: cloneKeys(parsed.keys),
      keyCollected: false,
      timedTimer: 0,
      holdPressed: false,
      switchPressed: false,
      timedPressed: false,
      doorOpen: false,
    };
  }

  function resetWorld(world) {
    world.crates = spawnCrates(world.parsed.crateSpawns);
    world.keys = cloneKeys(world.parsed.keys);
    world.keyCollected = false;
    world.timedTimer = 0;
    world.holdPressed = false;
    world.switchPressed = false;
    world.timedPressed = false;
    world.doorOpen = false;
  }

  function isSolidTile(world, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    if (world.parsed.solid[ty][tx]) return true;
    if (!world.doorOpen && world.parsed.door[ty][tx]) return true;
    return false;
  }

  function actorHitsSolid(world, x, y, w, h) {
    var left = Math.floor(x / TILE);
    var right = Math.floor((x + w - 0.001) / TILE);
    var top = Math.floor(y / TILE);
    var bot = Math.floor((y + h - 0.001) / TILE);
    for (var ty = top; ty <= bot; ty++) {
      for (var tx = left; tx <= right; tx++) {
        if (isSolidTile(world, tx, ty)) return true;
      }
    }
    return false;
  }

  function resolveAxis(world, actor, axis, cratesAsSolid) {
    var left = Math.floor(actor.x / TILE);
    var right = Math.floor((actor.x + actor.w - 0.001) / TILE);
    var top = Math.floor(actor.y / TILE);
    var bot = Math.floor((actor.y + actor.h - 0.001) / TILE);
    var hit = false;
    var ty, tx, tile, ox, oy;
    for (ty = top; ty <= bot; ty++) {
      for (tx = left; tx <= right; tx++) {
        if (!isSolidTile(world, tx, ty)) continue;
        tile = tileRect(tx, ty);
        if (!aabb(actor, tile)) continue;
        ox = overlapX(actor, tile);
        oy = overlapY(actor, tile);
        if (axis === "x") {
          if (oy < 4 && oy <= ox) continue;
          hit = true;
          if (actor.vx > 0) actor.x -= ox;
          else actor.x += ox;
          actor.vx = 0;
        } else {
          if (ox < 4 && ox <= oy) continue;
          hit = true;
          if (actor.vy > 0) {
            actor.y -= oy;
            actor.grounded = true;
          } else {
            actor.y += oy;
          }
          actor.vy = 0;
        }
      }
    }
    if (cratesAsSolid && world.crates) {
      for (var i = 0; i < world.crates.length; i++) {
        var crate = world.crates[i];
        if (crate === actor) continue;
        if (!aabb(actor, crate)) continue;
        ox = overlapX(actor, crate);
        oy = overlapY(actor, crate);
        if (axis === "x") {
          if (oy < 4 && oy <= ox) continue;
          if (ox <= 0) continue;
          hit = true;
          if (actor.vx > 0 || actor.x + actor.w / 2 < crate.x + crate.w / 2) {
            actor.x -= ox;
          } else {
            actor.x += ox;
          }
          actor.vx = 0;
        } else {
          if (ox < 4 && ox <= oy) continue;
          if (oy <= 0) continue;
          hit = true;
          if (actor.vy >= 0) {
            actor.y -= oy;
            actor.grounded = true;
          } else {
            actor.y += oy;
          }
          actor.vy = 0;
        }
      }
    }
    return hit;
  }

  function tryPushCrates(world, mover) {
    if (!mover) return;
    for (var i = 0; i < world.crates.length; i++) {
      var crate = world.crates[i];
      if (!aabb(mover, crate)) continue;
      var ox = overlapX(mover, crate);
      var oy = overlapY(mover, crate);
      if (oy + 0.5 < ox) continue;
      if (Math.abs(mover.vx) < 0.35) continue;
      var push = mover.vx;
      crate.x += push;
      crate.vx = push;
      resolveAxis(world, crate, "x", true);
      if (aabb(mover, crate) && mover.pushBack) {
        var extra = overlapX(mover, crate);
        if (mover.vx > 0) mover.x -= extra;
        else mover.x += extra;
        mover.vx = 0;
      }
    }
  }

  function moveDynamic(world, actor, collideCrates, pushCrates) {
    actor.grounded = false;
    actor.x += actor.vx;
    resolveAxis(world, actor, "x", false);
    if (pushCrates) tryPushCrates(world, actor);
    if (collideCrates) resolveAxis(world, actor, "x", true);
    actor.y += actor.vy;
    resolveAxis(world, actor, "y", collideCrates);
  }

  function triggerRect(rect) {
    return { x: rect.x, y: rect.y - 8, w: rect.w, h: rect.h + 8 };
  }

  function someoneOn(rects, bodies) {
    for (var i = 0; i < rects.length; i++) {
      var pad = triggerRect(rects[i]);
      for (var j = 0; j < bodies.length; j++) {
        var b = bodies[j];
        if (!b) continue;
        if (aabb(b, pad)) return true;
      }
    }
    return false;
  }

  function allPadGroupsPressed(rects, bodies) {
    var groups = mergePadRects(rects);
    if (groups.length < 2) return false;
    for (var i = 0; i < groups.length; i++) {
      if (!someoneOn([groups[i]], bodies)) return false;
    }
    return true;
  }

  function ghostBody(game) {
    if (!game.ghost) return null;
    return {
      x: game.ghost.x,
      y: game.ghost.y,
      w: game.ghost.w,
      h: game.ghost.h,
      vx: game.ghost.vx,
    };
  }

  function updateTriggers(game) {
    var world = game.world;
    var bodies = [game.player, ghostBody(game)].concat(world.crates);
    world.holdPressed = someoneOn(world.parsed.holdPads, bodies);
    world.switchPressed = someoneOn(world.parsed.switches, world.crates);
    world.timedPressed = someoneOn(world.parsed.timedPads, [
      game.player,
      ghostBody(game),
    ]);
    if (world.timedPressed) world.timedTimer = TIMED_PAD_FRAMES;
    else if (world.timedTimer > 0) world.timedTimer--;

    for (var i = 0; i < world.keys.length; i++) {
      var key = world.keys[i];
      if (key.taken) continue;
      if (aabb(game.player, key) || (game.ghost && aabb(ghostBody(game), key))) {
        key.taken = true;
        world.keyCollected = true;
      }
    }

    var mode = world.parsed.doorMode;
    if (mode === "hold") world.doorOpen = world.holdPressed;
    else if (mode === "switch") world.doorOpen = world.switchPressed;
    else if (mode === "key-timed") {
      world.doorOpen = world.keyCollected && world.timedTimer > 0;
    } else if (mode === "dual-hold") {
      world.doorOpen = allPadGroupsPressed(world.parsed.holdPads, bodies);
    } else if (mode === "timed") {
      world.doorOpen = world.timedTimer > 0;
    } else if (mode === "key-switch") {
      world.doorOpen = world.keyCollected && world.switchPressed;
    } else if (mode === "hold-timed") {
      world.doorOpen = world.holdPressed && world.timedTimer > 0;
    }
  }

  function hitsSpikes(world, actor) {
    for (var i = 0; i < world.parsed.spikes.length; i++) {
      if (aabb(actor, world.parsed.spikes[i])) return true;
    }
    if (actor.y > HEIGHT + 8) return true;
    return false;
  }

  function stampGhost(game) {
    var frames = cloneFrames(game.recording);
    game.recording = [];
    game.ghost = {
      frames: frames,
      i: 0,
      x: game.player.x,
      y: game.player.y,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      facing: game.player.facing,
    };
    if (frames.length) {
      var last = frames[frames.length - 1];
      game.ghost.x = last.x;
      game.ghost.y = last.y;
      game.ghost.facing = last.facing;
    }
  }

  function playbackGhost(game) {
    var g = game.ghost;
    if (!g || !g.frames.length) return;
    if (g.i < g.frames.length) {
      var f = g.frames[g.i++];
      g.x = f.x;
      g.y = f.y;
      g.vx = f.vx;
      g.facing = f.facing;
    } else {
      var last = g.frames[g.frames.length - 1];
      g.x = last.x;
      g.y = last.y;
      g.vx = 0;
      g.facing = last.facing;
    }
  }

  function updatePlayer(game) {
    var p = game.player;
    var input = game.input;
    var speed = p.grounded ? MOVE_SPEED : AIR_SPEED;
    p.vx = 0;
    if (input.left) {
      p.vx -= speed;
      p.facing = -1;
    }
    if (input.right) {
      p.vx += speed;
      p.facing = 1;
    }
    if (input.jump) p.jumpBuf = JUMP_BUFFER;
    else if (p.jumpBuf > 0) p.jumpBuf--;
    if (p.grounded) p.coyote = COYOTE_FRAMES;
    else if (p.coyote > 0) p.coyote--;
    if (p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = JUMP_VEL;
      p.grounded = false;
      p.coyote = 0;
      p.jumpBuf = 0;
    }
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY);
    p.pushBack = true;
    moveDynamic(game.world, p, true, true);
  }

  function updateCrates(game) {
    var crates = game.world.crates;
    for (var i = 0; i < crates.length; i++) {
      var crate = crates[i];
      crate.vy = Math.min(MAX_FALL, crate.vy + GRAVITY);
      crate.x += crate.vx;
      resolveAxis(game.world, crate, "x", true);
      crate.y += crate.vy;
      var before = crate.vy;
      resolveAxis(game.world, crate, "y", true);
      if (crate.grounded || (crate.vy === 0 && before > 0)) crate.vx *= 0.6;
      if (Math.abs(crate.vx) < 0.12) crate.vx = 0;
    }
    var ghost = ghostBody(game);
    if (ghost) {
      ghost.pushBack = false;
      tryPushCrates(game.world, ghost);
    }
  }

  function steerInput(input) {
    return !!(input && (input.left || input.right || input.jump));
  }

  function clampCamera(x, y) {
    return {
      x: Math.max(0, Math.min(WIDTH - VIEW_W, x)),
      y: Math.max(0, Math.min(HEIGHT - VIEW_H, y)),
    };
  }

  function cameraTarget(player) {
    return clampCamera(
      player.x + player.w / 2 - CAMERA_FOCUS_X,
      player.y + player.h - CAMERA_FOOT_Y
    );
  }

  function snapCameraToPlayer(game) {
    var t = cameraTarget(game.player);
    game.camera.x = t.x;
    game.camera.y = t.y;
  }

  function updateCamera(game) {
    if (!game.camera.tracking) {
      if (steerInput(game.input)) game.camera.tracking = true;
      else return;
    }
    snapCameraToPlayer(game);
  }

  function playerScreenX(game) {
    return game.player.x + game.player.w / 2 - game.camera.x;
  }

  function findLevelIndex(id) {
    for (var i = 0; i < LEVELS.length; i++) {
      if (LEVELS[i].id === id) return i;
    }
    return -1;
  }

  function createGame() {
    var game = {
      roomIndex: 0,
      world: null,
      player: null,
      ghost: null,
      recording: [],
      input: { left: false, right: false, jump: false },
      camera: { x: 0, y: 0, tracking: false },
      roomComplete: false,
      won: false,
      deaths: 0,
      tick: 0,
      justDied: false,
    };

    game.loadRoom = function (index) {
      game.roomIndex = index;
      game.world = createWorld(LEVELS[index]);
      game.player = spawnPlayer(game.world.parsed.spawn);
      game.ghost = null;
      game.recording = [];
      game.roomComplete = false;
      game.won = false;
      game.justDied = false;
      game.tick = 0;
      game.camera.tracking = false;
      snapCameraToPlayer(game);
    };

    game.setInput = function (input) {
      game.input.left = !!input.left;
      game.input.right = !!input.right;
      game.input.jump = !!input.jump;
    };

    game.kill = function () {
      stampGhost(game);
      game.recording = [];
      game.deaths += 1;
      resetWorld(game.world);
      game.player = spawnPlayer(game.world.parsed.spawn);
      game.justDied = true;
      if (game.camera.tracking) snapCameraToPlayer(game);
    };

    game.step = function () {
      game.justDied = false;
      if (game.roomComplete) {
        game.input.jump = false;
        return;
      }
      game.tick += 1;
      updatePlayer(game);
      game.recording.push({
        x: game.player.x,
        y: game.player.y,
        vx: game.player.vx,
        facing: game.player.facing,
      });
      playbackGhost(game);
      updateCrates(game);
      updateTriggers(game);
      if (hitsSpikes(game.world, game.player)) {
        game.kill();
        return;
      }
      updateCamera(game);
      if (aabb(game.player, game.world.parsed.exit)) {
        game.roomComplete = true;
        if (game.roomIndex >= LEVELS.length - 1) game.won = true;
      }
      game.input.jump = false;
    };

    game.ghostBlocksPlayer = function () {
      return false;
    };

    game.tutorialBeat = function () {
      if (game.roomIndex !== 0) return null;
      if (game.roomComplete) return "go";
      if (!game.ghost) {
        if (!game.camera.tracking) return "move";
        return "die";
      }
      if (!game.world.doorOpen) return "wait";
      return "go";
    };

    game.loadRoom(0);
    return game;
  }

  return {
    TILE: TILE,
    COLS: COLS,
    ROWS: ROWS,
    WIDTH: WIDTH,
    HEIGHT: HEIGHT,
    VIEW_W: VIEW_W,
    VIEW_H: VIEW_H,
    CAMERA_FOCUS_X: CAMERA_FOCUS_X,
    PLAYER_W: PLAYER_W,
    PLAYER_H: PLAYER_H,
    JUMP_VEL: JUMP_VEL,
    TIMED_PAD_FRAMES: TIMED_PAD_FRAMES,
    LEVELS: LEVELS,
    aabb: aabb,
    overlapX: overlapX,
    overlapY: overlapY,
    parseLevel: parseLevel,
    createGame: createGame,
    createWorld: createWorld,
    isSolidTile: isSolidTile,
    actorHitsSolid: actorHitsSolid,
    ghostBody: ghostBody,
    playerScreenX: playerScreenX,
    steerInput: steerInput,
    findLevelIndex: findLevelIndex,
    allPadGroupsPressed: allPadGroupsPressed,
    TUTORIAL_BEATS: {
      move: "Arrows / WASD move · Space / W / Up jump",
      die: "Walk onto the pad, then into the thorns. Die to stamp a ghost.",
      wait: "Your ghost is walking that path. It will hold the pad.",
      go: "The way is open. Walk through.",
    },
    mergePadRects: mergePadRects,
    doorClusters: doorClusters,
  };
});
