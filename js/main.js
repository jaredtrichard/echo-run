(function () {
  "use strict";

  var ER = window.EchoRun;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  canvas.width = ER.WIDTH;
  canvas.height = ER.HEIGHT;

  var game = ER.createGame();
  var keys = Object.create(null);
  var screen = "title";
  var fade = 1;
  var shake = 0;
  var particles = [];
  var mist = [];
  var fireflies = [];
  var time = 0;
  var roomIntro = 0;
  var completeTimer = 0;

  for (var i = 0; i < 18; i++) {
    mist.push({
      x: Math.random() * ER.WIDTH,
      y: 80 + Math.random() * 280,
      w: 90 + Math.random() * 160,
      h: 18 + Math.random() * 28,
      s: 0.15 + Math.random() * 0.25,
      a: 0.03 + Math.random() * 0.05,
    });
  }
  for (var f = 0; f < 14; f++) {
    fireflies.push({
      x: 40 + Math.random() * (ER.WIDTH - 80),
      y: 40 + Math.random() * 220,
      p: Math.random() * Math.PI * 2,
      r: 0.6 + Math.random() * 0.8,
    });
  }

  function keyActive(code) {
    return !!keys[code];
  }

  function readInput() {
    return {
      left: keyActive("ArrowLeft") || keyActive("KeyA"),
      right: keyActive("ArrowRight") || keyActive("KeyD"),
      jump:
        keyActive("Space") ||
        keyActive("ArrowUp") ||
        keyActive("KeyW") ||
        keyActive("KeyZ"),
    };
  }

  window.addEventListener("keydown", function (e) {
    keys[e.code] = true;
    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(
        e.code
      ) >= 0
    ) {
      e.preventDefault();
    }
    if (screen === "title") {
      screen = "play";
      fade = 1;
      roomIntro = 140;
      return;
    }
    if (screen === "win" && (e.code === "Enter" || e.code === "Space")) {
      game.loadRoom(0);
      screen = "play";
      fade = 1;
      roomIntro = 140;
      completeTimer = 0;
    }
  });
  window.addEventListener("keyup", function (e) {
    keys[e.code] = false;
  });
  function clearKeys() {
    keys = Object.create(null);
  }
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearKeys();
  });
  canvas.addEventListener("click", function () {
    canvas.focus();
    if (screen === "title") {
      screen = "play";
      fade = 1;
      roomIntro = 140;
    }
  });
  canvas.focus();

  function spawnBurst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 0.6 + Math.random() * 2.2;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 20 + Math.random() * 18,
        color: color,
        s: 1 + Math.random() * 2,
      });
    }
  }

  function drawSky() {
    var g = ctx.createLinearGradient(0, 0, 0, ER.HEIGHT);
    g.addColorStop(0, "#0b1020");
    g.addColorStop(0.45, "#121a2b");
    g.addColorStop(1, "#0a140f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);

    ctx.fillStyle = "rgba(180, 196, 170, 0.08)";
    ctx.beginPath();
    ctx.arc(760, 56, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(10, 16, 24, 0.45)";
    ctx.beginPath();
    ctx.arc(772, 52, 22, 0, Math.PI * 2);
    ctx.fill();

    drawTrees();
    for (var i = 0; i < mist.length; i++) {
      var m = mist[i];
      m.x += m.s;
      if (m.x > ER.WIDTH + m.w) m.x = -m.w;
      ctx.fillStyle = "rgba(170, 190, 180," + m.a + ")";
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + Math.sin(time / 70 + i) * 6, m.w, m.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (var j = 0; j < fireflies.length; j++) {
      var fl = fireflies[j];
      fl.p += 0.02;
      var x = fl.x + Math.sin(fl.p) * 10;
      var y = fl.y + Math.cos(fl.p * 0.8) * 6;
      var a = 0.25 + Math.sin(time / 12 + j) * 0.25;
      ctx.fillStyle = "rgba(210, 255, 170," + Math.max(0.05, a) + ")";
      ctx.beginPath();
      ctx.arc(x, y, fl.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTrees() {
    ctx.fillStyle = "#070b10";
    var trunks = [40, 110, 190, 300, 430, 540, 680, 800, 900];
    for (var i = 0; i < trunks.length; i++) {
      var x = trunks[i];
      ctx.fillRect(x, 40, 16, 280);
      ctx.beginPath();
      ctx.moveTo(x - 50, 30);
      ctx.lineTo(x + 8, 140);
      ctx.lineTo(x + 70, 20);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 40, 90);
      ctx.lineTo(x + 8, 200);
      ctx.lineTo(x + 60, 80);
      ctx.fill();
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTiles() {
    var world = game.world;
    var parsed = world.parsed;
    for (var y = 0; y < ER.ROWS; y++) {
      for (var x = 0; x < ER.COLS; x++) {
        var px = x * ER.TILE;
        var py = y * ER.TILE;
        if (parsed.solid[y][x]) {
          ctx.fillStyle = y > 10 ? "#1a241c" : "#243028";
          ctx.fillRect(px, py, ER.TILE, ER.TILE);
          ctx.fillStyle = "rgba(70, 110, 80, 0.18)";
          ctx.fillRect(px, py, ER.TILE, 4);
          ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
          ctx.fillRect(px, py + ER.TILE - 5, ER.TILE, 5);
          if ((x + y) % 3 === 0) {
            ctx.fillStyle = "rgba(90, 140, 90, 0.12)";
            ctx.fillRect(px + 6, py + 8, 8, 5);
          }
        }
      }
    }

    drawDoors();
    drawPads(
      parsed.holdPads,
      game.world.holdPressed,
      "#7dffb0",
      "rgba(70, 160, 110, 0.95)",
      "120, 255, 180",
      false
    );
    drawPads(
      parsed.switches,
      game.world.switchPressed,
      "#ffd56a",
      "rgba(140, 110, 50, 0.95)",
      "255, 210, 90",
      false
    );
    drawPads(
      parsed.timedPads,
      game.world.timedTimer > 0,
      "#ff9a4a",
      "rgba(160, 80, 40, 0.95)",
      "255, 150, 70",
      true
    );

    for (var s = 0; s < parsed.spikes.length; s++) {
      var sp = parsed.spikes[s];
      ctx.fillStyle = "#cdd6c4";
      for (var k = 0; k < 4; k++) {
        var sx = sp.x + 4 + k * 8;
        ctx.beginPath();
        ctx.moveTo(sx, sp.y + sp.h - 2);
        ctx.lineTo(sx + 4, sp.y + 4);
        ctx.lineTo(sx + 8, sp.y + sp.h - 2);
        ctx.fill();
      }
    }

    for (var c = 0; c < world.crates.length; c++) {
      var crate = world.crates[c];
      ctx.fillStyle = "#6b4426";
      roundRect(crate.x, crate.y, crate.w, crate.h, 3);
      ctx.fill();
      ctx.strokeStyle = "#3a2414";
      ctx.strokeRect(crate.x + 0.5, crate.y + 0.5, crate.w - 1, crate.h - 1);
      ctx.beginPath();
      ctx.moveTo(crate.x + 4, crate.y + 4);
      ctx.lineTo(crate.x + crate.w - 4, crate.y + crate.h - 4);
      ctx.moveTo(crate.x + crate.w - 4, crate.y + 4);
      ctx.lineTo(crate.x + 4, crate.y + crate.h - 4);
      ctx.stroke();
    }

    for (var n = 0; n < world.keys.length; n++) {
      var key = world.keys[n];
      if (key.taken) continue;
      var bob = Math.sin(time / 10) * 3;
      ctx.fillStyle = "#e8c35a";
      ctx.beginPath();
      ctx.arc(key.x + 8, key.y + 6 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(key.x + 7, key.y + 10 + bob, 3, 8);
      ctx.fillRect(key.x + 7, key.y + 16 + bob, 6, 2);
    }

    var ex = parsed.exit;
    var eg = ctx.createRadialGradient(
      ex.x + ex.w / 2,
      ex.y + ex.h / 2,
      4,
      ex.x + ex.w / 2,
      ex.y + ex.h / 2,
      38
    );
    eg.addColorStop(0, "rgba(255, 220, 140, 0.35)");
    eg.addColorStop(1, "rgba(255, 220, 140, 0)");
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex.x + ex.w / 2, ex.y + ex.h / 2, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 236, 180, 0.8)";
    ctx.fillRect(ex.x + 12, ex.y + 6, 8, 20);
  }

  function doorBounds() {
    var doors = game.world.parsed.doors;
    if (doors && doors.length) return doors[0];
    return null;
  }

  function drawDoors() {
    var doors = game.world.parsed.doors || [];
    var open = game.world.doorOpen;
    for (var i = 0; i < doors.length; i++) {
      var d = doors[i];
      var w = 22;
      var x = d.x + (d.w - w) / 2;
      var y = d.y;
      var h = d.h;
      if (open) {
        var glow = 0.1 + Math.sin(time / 10) * 0.04;
        ctx.fillStyle = "rgba(180, 255, 170," + glow + ")";
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = "rgba(230, 255, 200, 0.22)";
        ctx.fillRect(x + w / 2 - 3, y, 6, h);
        ctx.fillStyle = "rgba(42, 28, 22, 0.7)";
        ctx.fillRect(x, y, 3, h);
        ctx.fillRect(x + w - 3, y, 3, h);
        continue;
      }
      ctx.fillStyle = "#24140f";
      ctx.fillRect(x - 2, y, w + 4, h);
      ctx.fillStyle = "#4a2c22";
      ctx.fillRect(x, y + 2, w, h - 4);
      ctx.fillStyle = "#3a221c";
      var split = y + Math.floor(h * 0.46);
      ctx.fillRect(x + 3, y + 8, w - 6, split - y - 12);
      ctx.fillRect(x + 3, split + 4, w - 6, y + h - 10 - (split + 4));
      ctx.fillStyle = "#c9a05a";
      ctx.beginPath();
      ctx.arc(x + w - 6, split + 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPads(list, active, lit, plate, glowRgb, timed) {
    var groups = ER.mergePadRects(list);
    for (var i = 0; i < groups.length; i++) {
      var r = groups[i];
      var pw = Math.max(16, r.w - 12);
      var ph = 7;
      var px = r.x + (r.w - pw) / 2;
      var py = r.y + 5;
      if (active) {
        var bloom = ctx.createRadialGradient(
          px + pw / 2,
          py + 3,
          2,
          px + pw / 2,
          py + 3,
          16
        );
        bloom.addColorStop(0, "rgba(" + glowRgb + ",0.45)");
        bloom.addColorStop(1, "rgba(" + glowRgb + ",0)");
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(px + pw / 2, py + 3, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = plate;
      roundRect(px, py, pw, ph + 3, 3);
      ctx.fill();
      ctx.fillStyle = active ? lit : "rgba(255,255,255,0.16)";
      roundRect(px + 3, py + 2, pw - 6, 5, 2);
      ctx.fill();
      if (timed && game.world.timedTimer > 0) {
        var t = game.world.timedTimer / ER.TIMED_PAD_FRAMES;
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(px, py - 6, pw, 3);
        ctx.fillStyle = lit;
        ctx.fillRect(px, py - 6, pw * t, 3);
      }
    }
  }

  function drawKid(body, ghost) {
    var x = body.x;
    var y = body.y;
    var facing = body.facing || 1;
    ctx.save();
    ctx.translate(x + body.w / 2, y);
    ctx.scale(facing, 1);
    if (ghost) {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = "#d7e7ff";
    } else {
      ctx.fillStyle = "#1d140e";
    }
    ctx.fillRect(-7, 10, 14, 12);
    ctx.fillRect(-5, 21, 4, 6);
    ctx.fillRect(1, 21, 4, 6);
    if (ghost) ctx.fillStyle = "#eef4ff";
    else ctx.fillStyle = "#e2c7a6";
    ctx.beginPath();
    ctx.arc(0, 7, 6, 0, Math.PI * 2);
    ctx.fill();
    if (!ghost) {
      ctx.fillStyle = "#2a1c12";
      ctx.fillRect(-6, 2, 12, 3);
      ctx.fillStyle = "#ffd37a";
      ctx.beginPath();
      ctx.arc(10, 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
      var lg = ctx.createRadialGradient(10, 16, 2, 10, 16, 28);
      lg.addColorStop(0, "rgba(255, 200, 90, 0.18)");
      lg.addColorStop(1, "rgba(255, 200, 90, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(10, 16, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(200, 230, 255, 0.5)";
      ctx.fillRect(-8, 12, 16, 2);
    }
    ctx.restore();
  }

  function drawTrail() {
    var rec = game.recording;
    ctx.fillStyle = "rgba(180, 220, 200, 0.12)";
    for (var i = 0; i < rec.length; i += 4) {
      ctx.fillRect(rec[i].x + 6, rec[i].y + 10, 3, 3);
    }
    if (!game.ghost) return;
    ctx.fillStyle = "rgba(160, 190, 255, 0.14)";
    for (var j = 0; j < game.ghost.frames.length; j += 5) {
      var f = game.ghost.frames[j];
      ctx.fillRect(f.x + 6, f.y + 8, 4, 4);
    }
  }

  function drawHud() {
    var parsed = game.world.parsed;
    ctx.fillStyle = "rgba(8, 10, 16, 0.4)";
    ctx.fillRect(0, 0, ER.WIDTH, 36);
    ctx.fillStyle = "#d5decc";
    ctx.font = "15px Georgia, serif";
    ctx.fillText("ECHO RUN", 16, 23);
    ctx.fillStyle = "#9aab9a";
    ctx.font = "13px Georgia, serif";
    ctx.fillText(
      parsed.name + "  ·  " + (game.roomIndex + 1) + " / 3",
      108,
      23
    );
    var status = game.ghost ? "Last death walks." : "No echo yet.";
    ctx.fillStyle = "rgba(8, 10, 16, 0.45)";
    ctx.fillRect(0, ER.HEIGHT - 28, ER.WIDTH, 28);
    ctx.fillStyle = "#c5d0b8";
    ctx.fillText(parsed.hint, 16, ER.HEIGHT - 10);
    ctx.fillStyle = game.ghost
      ? "rgba(170, 200, 230, 0.95)"
      : "rgba(200, 170, 140, 0.9)";
    var sw = ctx.measureText(status).width;
    ctx.fillText(status, ER.WIDTH - sw - 16, ER.HEIGHT - 10);
  }

  function drawTutorial() {
    var beat = game.tutorialBeat();
    if (!beat) return;
    var text = ER.TUTORIAL_BEATS[beat];
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "15px Georgia, serif";
    var w = Math.min(ER.WIDTH - 40, ctx.measureText(text).width + 28);
    var y = roomIntro > 0 ? 132 : 52;
    ctx.fillStyle =
      beat === "go" ? "rgba(20, 40, 24, 0.72)" : "rgba(10, 14, 18, 0.7)";
    roundRect(ER.WIDTH / 2 - w / 2, y, w, 28, 6);
    ctx.fill();
    ctx.fillStyle = beat === "go" ? "#d8ffd0" : "#e6eedf";
    ctx.fillText(text, ER.WIDTH / 2, y + 19);
    ctx.restore();
  }

  function drawParticles() {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life--;
      ctx.globalAlpha = Math.max(0, p.life / 30);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.s, p.s);
      ctx.globalAlpha = 1;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawTitle() {
    drawSky();
    ctx.fillStyle = "rgba(6, 8, 12, 0.45)";
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    ctx.fillStyle = "#e8efe2";
    ctx.font = "48px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("ECHO RUN", ER.WIDTH / 2, 190);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "#b7c4b0";
    ctx.fillText("A lost kid. Spooky woods. One ghost at a time.", ER.WIDTH / 2, 226);
    ctx.fillText("1.  Move  ·  arrows or WASD, jump with space / W / up", ER.WIDTH / 2, 262);
    ctx.fillText("2.  Die to stamp a pale ghost of your last path. There is no retry.", ER.WIDTH / 2, 286);
    ctx.fillText("3.  The ghost is not a platform. It still holds pads, crates, and keys.", ER.WIDTH / 2, 310);
    ctx.fillStyle = "#dce6d4";
    ctx.fillText("Press any key to step into the trees", ER.WIDTH / 2, 360);
    ctx.textAlign = "left";
  }

  function drawWin() {
    drawSky();
    ctx.fillStyle = "rgba(6, 8, 12, 0.5)";
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    ctx.fillStyle = "#e8efe2";
    ctx.font = "40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("The edge of the woods", ER.WIDTH / 2, 210);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "#b7c4b0";
    ctx.fillText("You did not walk it alone. You walked it twice.", ER.WIDTH / 2, 250);
    ctx.fillText("Press Enter to wander again", ER.WIDTH / 2, 320);
    ctx.textAlign = "left";
  }

  var lastComplete = false;
  var lastDoorOpen = false;
  var STEP_MS = 1000 / 60;
  var MAX_STEPS = 5;
  var accumulator = 0;
  var lastStamp = 0;

  function simulate() {
    time += 1;
    if (fade > 0) fade = Math.max(0, fade - 0.03);
    if (shake > 0) shake *= 0.85;
    game.setInput(readInput());
    game.step();

    if (game.world.doorOpen && !lastDoorOpen) {
      var door = doorBounds();
      if (door) {
        spawnBurst(door.x + door.w / 2, door.y + door.h / 2, "#b6ffc0", 14);
      }
    }
    lastDoorOpen = game.world.doorOpen;

    if (game.justDied) {
      shake = 7;
      var death =
        game.ghost && game.ghost.frames.length
          ? game.ghost.frames[game.ghost.frames.length - 1]
          : game.player;
      spawnBurst(death.x + 9, death.y + 13, "#cfe4ff", 16);
    }
    if (game.roomComplete && !lastComplete) {
      spawnBurst(game.player.x + 9, game.player.y + 10, "#ffe08a", 20);
      completeTimer = 70;
    }
    lastComplete = game.roomComplete;
    if (game.roomComplete) {
      completeTimer--;
      if (completeTimer <= 0) {
        if (game.won) {
          screen = "win";
        } else {
          game.loadRoom(game.roomIndex + 1);
          fade = 1;
          roomIntro = 140;
          lastDoorOpen = false;
          lastComplete = false;
        }
      }
    }
    if (roomIntro > 0) roomIntro--;
  }

  function renderPlay() {
    var sx = (Math.random() - 0.5) * shake;
    var sy = (Math.random() - 0.5) * shake;
    ctx.save();
    ctx.translate(sx, sy);
    drawSky();
    drawTiles();
    drawTrail();
    if (game.ghost) drawKid(game.ghost, true);
    drawKid(game.player, false);
    drawParticles();
    drawHud();
    drawTutorial();
    if (roomIntro > 0) {
      ctx.fillStyle = "rgba(8,10,14," + Math.min(0.45, roomIntro / 180) + ")";
      ctx.fillRect(0, 70, ER.WIDTH, 54);
      ctx.fillStyle = "#e6eedf";
      ctx.font = "22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(game.world.parsed.name, ER.WIDTH / 2, 104);
      ctx.textAlign = "left";
    }
    if (fade > 0) {
      ctx.fillStyle = "rgba(6,8,12," + fade + ")";
      ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    }
    ctx.restore();
  }

  function tick(now) {
    if (!lastStamp) lastStamp = now;
    var elapsed = now - lastStamp;
    lastStamp = now;
    if (elapsed > STEP_MS * MAX_STEPS) elapsed = STEP_MS * MAX_STEPS;
    accumulator += elapsed;

    if (screen === "title" || screen === "win") {
      accumulator = 0;
      time += 1;
      if (screen === "title") drawTitle();
      else drawWin();
      requestAnimationFrame(tick);
      return;
    }

    while (accumulator >= STEP_MS && screen === "play") {
      simulate();
      accumulator -= STEP_MS;
    }
    renderPlay();
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
