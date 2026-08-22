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
  var menuIndex = 0;
  var selectIndex = 0;
  var storyFrom = "start";
  var storyFrame = 0;
  var fade = 1;
  var shake = 0;
  var particles = [];
  var mist = [];
  var fireflies = [];
  var time = 0;
  var completeTimer = 0;
  var lastComplete = false;
  var lastDoorOpen = false;

  var MENU = ["Walk into the trees", "The fall", "Choose a clearing"];
  var STORY = [
    {
      caption: "He took the wrong fork after dark.",
    },
    {
      caption: "The ground let go.",
    },
    {
      caption: "The woods took him.",
    },
    {
      caption: "They would not keep him.",
    },
    {
      caption: "A pale copy walked the same last steps.",
    },
    {
      caption: "The woods keep only the last walk. Die to stamp a ghost. There is no retry.",
    },
  ];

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

  function clearKeys() {
    keys = Object.create(null);
  }

  function goScreen(name) {
    screen = name;
    clearKeys();
    fade = 1;
  }

  function startPlay(index) {
    game.loadRoom(index);
    lastComplete = false;
    lastDoorOpen = false;
    completeTimer = 0;
    particles = [];
    shake = 0;
    goScreen("play");
  }

  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function confirmMenu() {
    if (menuIndex === 0) {
      storyFrom = "start";
      storyFrame = 0;
      goScreen("story");
    } else if (menuIndex === 1) {
      storyFrom = "menu";
      storyFrame = 0;
      goScreen("story");
    } else {
      selectIndex = 0;
      goScreen("select");
    }
  }

  function advanceStory(dir) {
    storyFrame += dir;
    if (storyFrame < 0) storyFrame = 0;
    clearKeys();
    fade = 0.4;
    if (storyFrame >= STORY.length) {
      if (storyFrom === "start") startPlay(0);
      else goScreen("title");
    }
  }

  function skipStory() {
    if (storyFrom === "start") startPlay(0);
    else goScreen("title");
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
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        menuIndex = (menuIndex + 1) % MENU.length;
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        menuIndex = (menuIndex + MENU.length - 1) % MENU.length;
      } else if (e.code === "Enter" || e.code === "Space") {
        confirmMenu();
      } else if (e.code === "Digit1" || e.code === "Numpad1") {
        menuIndex = 0;
        confirmMenu();
      } else if (e.code === "Digit2" || e.code === "Numpad2") {
        menuIndex = 1;
        confirmMenu();
      } else if (e.code === "Digit3" || e.code === "Numpad3") {
        menuIndex = 2;
        confirmMenu();
      }
      return;
    }

    if (screen === "story") {
      if (e.code === "Escape") skipStory();
      else if (e.code === "ArrowLeft" || e.code === "Backspace") {
        advanceStory(-1);
      } else if (
        e.code === "Space" ||
        e.code === "Enter" ||
        e.code === "ArrowRight" ||
        e.code === "ArrowDown"
      ) {
        advanceStory(1);
      }
      return;
    }

    if (screen === "select") {
      if (e.code === "Escape") goScreen("title");
      else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        selectIndex = (selectIndex + ER.LEVELS.length - 1) % ER.LEVELS.length;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        selectIndex = (selectIndex + 1) % ER.LEVELS.length;
      } else if (e.code === "Enter" || e.code === "Space") {
        startPlay(selectIndex);
      }
      return;
    }

    if (screen === "play" && e.code === "Escape") {
      goScreen("title");
      return;
    }

    if (screen === "win" && (e.code === "Enter" || e.code === "Space")) {
      goScreen("title");
    }
  });
  window.addEventListener("keyup", function (e) {
    keys[e.code] = false;
  });
  window.addEventListener("blur", clearKeys);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) clearKeys();
  });
  canvas.addEventListener("click", function (e) {
    canvas.focus();
    var p = canvasPos(e);
    if (screen === "title") {
      for (var i = 0; i < MENU.length; i++) {
        var y = 300 + i * 32;
        if (p.y > y - 18 && p.y < y + 10) {
          menuIndex = i;
          confirmMenu();
          return;
        }
      }
    } else if (screen === "story") {
      advanceStory(1);
    } else if (screen === "select") {
      for (var n = 0; n < ER.LEVELS.length; n++) {
        var node = ER.LEVELS[n].map;
        var dx = p.x - node.x;
        var dy = p.y - node.y;
        if (dx * dx + dy * dy < 22 * 22) {
          selectIndex = n;
          startPlay(n);
          return;
        }
      }
    } else if (screen === "win") {
      goScreen("title");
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

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSkyFill() {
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
  }

  function drawMist() {
    for (var i = 0; i < mist.length; i++) {
      var m = mist[i];
      m.x += m.s;
      if (m.x > ER.WIDTH + m.w) m.x = -m.w;
      ctx.fillStyle = "rgba(170, 190, 180," + m.a + ")";
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + Math.sin(time / 70 + i) * 6, m.w, m.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFireflies() {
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

  function pine(x, baseY, h, w, color) {
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(x - 4, baseY - h * 0.22, 8, h * 0.22);
    ctx.fillStyle = color || "#0c120e";
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + w, baseY - h * 0.42);
    ctx.lineTo(x - w, baseY - h * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, baseY - h * 0.72);
    ctx.lineTo(x + w * 0.82, baseY - h * 0.18);
    ctx.lineTo(x - w * 0.82, baseY - h * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, baseY - h * 0.4);
    ctx.lineTo(x + w * 0.7, baseY);
    ctx.lineTo(x - w * 0.7, baseY);
    ctx.closePath();
    ctx.fill();
  }

  function drawTrees() {
    var trunks = [40, 110, 190, 300, 430, 540, 680, 800, 900];
    for (var i = 0; i < trunks.length; i++) {
      pine(trunks[i], 300, 270 + (i % 3) * 18, 54 + (i % 4) * 6, i % 2 ? "#0b120f" : "#070b10");
    }
  }

  function drawSky() {
    drawSkyFill();
    drawTrees();
    drawMist();
    drawFireflies();
  }

  function drawGroundBand(y, color) {
    ctx.fillStyle = color || "#121a14";
    ctx.fillRect(0, y, ER.WIDTH, ER.HEIGHT - y);
    ctx.fillStyle = "rgba(70, 100, 70, 0.12)";
    ctx.fillRect(0, y, ER.WIDTH, 6);
  }

  function drawSpikesAt(x, y, w, h, n) {
    ctx.fillStyle = "#cdd6c4";
    n = n || Math.max(3, Math.floor(w / 8));
    for (var k = 0; k < n; k++) {
      var sx = x + (k + 0.5) * (w / n) - 4;
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + 4, y);
      ctx.lineTo(sx + 8, y + h);
      ctx.fill();
    }
  }

  function drawLantern(x, y, scale, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (lit) {
      var lg = ctx.createRadialGradient(0, 4, 2, 0, 4, 28);
      lg.addColorStop(0, "rgba(255, 200, 90, 0.35)");
      lg.addColorStop(1, "rgba(255, 200, 90, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 4, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#3a2414";
    ctx.fillRect(-5, -2, 10, 12);
    ctx.fillStyle = lit ? "#ffd37a" : "#6a5a40";
    ctx.fillRect(-3.5, 0, 7, 8);
    ctx.fillStyle = "#2a1c12";
    ctx.fillRect(-6, -4, 12, 3);
    ctx.fillRect(-1.5, -8, 3, 4);
    ctx.restore();
  }

  function drawCartoonKid(x, y, scale, opt) {
    opt = opt || {};
    var pose = opt.pose || "stand";
    var ghost = !!opt.ghost;
    var facing = opt.facing == null ? 1 : opt.facing;
    var lantern = opt.lantern !== false && !ghost;
    ctx.save();
    ctx.translate(x, y);
    if (pose === "fall") ctx.rotate(opt.tilt || 0.45);
    if (pose === "dead") ctx.rotate(opt.tilt || 1.2);
    ctx.scale(facing * scale, scale);
    if (ghost) ctx.globalAlpha = 0.48;

    if (pose !== "dead") {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    var legL = pose === "run" ? 8 : pose === "sit" ? 4 : 2;
    var legR = pose === "run" ? -4 : pose === "sit" ? 10 : 2;
    var armL = pose === "fall" ? -70 : pose === "watch" ? -8 : pose === "sit" ? 20 : 12;
    var armR = pose === "fall" ? 50 : pose === "run" ? 28 : 16;

    ctx.strokeStyle = ghost ? "#d7e7ff" : "#1d140e";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(-5, -2 + (pose === "sit" ? 4 : 0));
    ctx.lineTo(-5 + legL, pose === "dead" ? 2 : 0);
    ctx.moveTo(4, -12);
    ctx.lineTo(5, -2 + (pose === "sit" ? 4 : 0));
    ctx.lineTo(5 + legR, 0);
    ctx.stroke();

    ctx.fillStyle = ghost ? "#d7e7ff" : "#2a1c14";
    roundRect(-8, -28, 16, 16, 3);
    ctx.fill();
    if (!ghost) {
      ctx.fillStyle = "#3d2a1c";
      ctx.fillRect(-8, -18, 16, 3);
    }

    ctx.strokeStyle = ghost ? "#d7e7ff" : "#1d140e";
    ctx.beginPath();
    ctx.moveTo(-7, -26);
    ctx.lineTo(-12, -26 + armL * 0.15);
    ctx.moveTo(7, -26);
    ctx.lineTo(14, -22);
    ctx.stroke();

    ctx.fillStyle = ghost ? "#eef4ff" : "#e2c7a6";
    ctx.beginPath();
    ctx.arc(0, -34, 8, 0, Math.PI * 2);
    ctx.fill();
    if (!ghost) {
      ctx.fillStyle = "#2a1c12";
      ctx.beginPath();
      ctx.ellipse(0, -38, 8, 4, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-8, -38, 16, 3);
      ctx.fillStyle = "#1a120c";
      ctx.beginPath();
      ctx.arc(-2.5, -34, 1.1, 0, Math.PI * 2);
      ctx.arc(2.8, -34, 1.1, 0, Math.PI * 2);
      ctx.fill();
      if (pose !== "dead") {
        ctx.strokeStyle = "#c9a090";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -31.5, 2.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "rgba(200, 230, 255, 0.7)";
      ctx.fillRect(-7, -27, 14, 2);
    }

    if (lantern) drawLantern(16, -20, 1, pose !== "dead");
    ctx.restore();
  }

  function drawCaption(text, page) {
    ctx.fillStyle = "rgba(8, 10, 16, 0.72)";
    ctx.fillRect(0, ER.HEIGHT - 74, ER.WIDTH, 74);
    ctx.fillStyle = "#e6eedf";
    ctx.font = "18px Georgia, serif";
    ctx.textAlign = "center";
    var words = text.split(" ");
    var lines = [];
    var line = "";
    for (var i = 0; i < words.length; i++) {
      var next = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(next).width > ER.WIDTH - 80) {
        lines.push(line);
        line = words[i];
      } else line = next;
    }
    if (line) lines.push(line);
    var y = lines.length > 1 ? ER.HEIGHT - 46 : ER.HEIGHT - 36;
    for (var j = 0; j < lines.length; j++) {
      ctx.fillText(lines[j], ER.WIDTH / 2, y + j * 20);
    }
    ctx.font = "13px Georgia, serif";
    ctx.fillStyle = "#8f9e8c";
    ctx.fillText(
      page + " / " + STORY.length + "    Right or Space to continue · Esc skips",
      ER.WIDTH / 2,
      ER.HEIGHT - 14
    );
    ctx.textAlign = "left";
  }

  function storyBackdrop(openSky) {
    var g = ctx.createLinearGradient(0, 0, 0, ER.HEIGHT);
    g.addColorStop(0, "#0a1020");
    g.addColorStop(0.55, "#121c28");
    g.addColorStop(1, "#0c1610");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    ctx.fillStyle = "rgba(210, 220, 190, 0.14)";
    ctx.beginPath();
    ctx.arc(openSky ? 820 : 700, 58, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(10, 16, 24, 0.4)";
    ctx.beginPath();
    ctx.arc(openSky ? 834 : 714, 52, 24, 0, Math.PI * 2);
    ctx.fill();
    pine(50, 360, 340, 70, "#070b10");
    pine(140, 370, 300, 62, "#0b120f");
    pine(250, 365, 320, 66, "#080d0b");
    pine(710, 350, 310, 64, "#070b10");
    pine(820, 360, 340, 72, "#0b120f");
    pine(920, 355, 300, 58, "#080d0b");
  }

  function drawPit(cx, cy, rw, rh) {
    ctx.fillStyle = "#07080a";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14120e";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, rw * 0.92, rh * 0.35, 0, Math.PI, 0);
    ctx.fill();
    drawSpikesAt(cx - rw * 0.7, cy - 4, rw * 1.4, 28, 12);
  }

  function drawStory() {
    storyBackdrop(false);
    var n = storyFrame;
    if (n === 0) {
      drawGroundBand(340, "#162016");
      ctx.fillStyle = "#1d281c";
      ctx.beginPath();
      ctx.moveTo(180, 340);
      ctx.quadraticCurveTo(480, 318, 780, 344);
      ctx.lineTo(780, 360);
      ctx.lineTo(180, 360);
      ctx.fill();
      pine(400, 340, 220, 50, "#0a100c");
      pine(560, 338, 200, 46, "#0c140f");
      drawCartoonKid(430, 338, 2.15, { pose: "stand", facing: 1 });
    } else if (n === 1) {
      drawGroundBand(300, "#12180f");
      drawPit(480, 368, 160, 70);
      ctx.fillStyle = "#2a2218";
      ctx.beginPath();
      ctx.moveTo(300, 300);
      ctx.quadraticCurveTo(360, 292, 430, 308);
      ctx.lineTo(410, 318);
      ctx.lineTo(280, 312);
      ctx.fill();
      drawCartoonKid(470, 210, 2.3, { pose: "fall", facing: 1, lantern: false, tilt: 0.7 });
      drawLantern(540, 180, 1.6, true);
    } else if (n === 2) {
      drawGroundBand(300, "#10160e");
      drawPit(480, 360, 170, 74);
      drawCartoonKid(500, 352, 2.2, { pose: "dead", facing: 1, lantern: false, tilt: 1.35 });
      drawLantern(430, 348, 1.4, false);
    } else if (n === 3) {
      drawGroundBand(292, "#141c14");
      drawPit(300, 372, 130, 58);
      drawCartoonKid(318, 362, 1.7, { pose: "dead", ghost: true, facing: 1, tilt: 1.3, lantern: false });
      drawCartoonKid(620, 290, 2.2, { pose: "sit", facing: -1 });
    } else if (n === 4) {
      drawGroundBand(300, "#141c14");
      drawPit(700, 368, 140, 62);
      drawCartoonKid(250, 298, 2.15, { pose: "watch", facing: 1 });
      drawCartoonKid(560, 300, 2.05, { pose: "run", ghost: true, facing: 1, lantern: false });
    } else {
      drawGroundBand(336, "#162016");
      ctx.fillStyle = "#1d281c";
      ctx.fillRect(200, 328, 560, 16);
      drawCartoonKid(400, 336, 2.2, { pose: "stand", facing: 1 });
      drawCartoonKid(520, 336, 2.2, { pose: "stand", ghost: true, facing: 1, lantern: false });
    }
    pine(30, 400, 260, 58, "#050807");
    pine(930, 400, 280, 64, "#050807");
    drawCaption(STORY[n].caption, n + 1);
    if (fade > 0) {
      ctx.fillStyle = "rgba(6,8,12," + fade + ")";
      ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    }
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
      drawSpikesAt(sp.x, sp.y + 4, sp.w, sp.h - 6, 4);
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
      ctx.fillStyle = "#e8c35a";
      ctx.beginPath();
      ctx.arc(key.x + 8, key.y + 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(key.x + 7, key.y + 10, 3, 8);
      ctx.fillRect(key.x + 7, key.y + 16, 6, 2);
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
        ctx.fillStyle = "rgba(180, 255, 170, 0.1)";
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
      var fr = game.ghost.frames[j];
      ctx.fillRect(fr.x + 6, fr.y + 8, 4, 4);
    }
  }

  function drawHud() {
    var parsed = game.world.parsed;
    ctx.fillStyle = "rgba(8, 10, 16, 0.4)";
    ctx.fillRect(0, 0, ER.WIDTH, 36);
    ctx.fillStyle = "#d5decc";
    ctx.font = "15px Georgia, serif";
    ctx.fillText("WOODS ESCAPE", 16, 23);
    ctx.fillStyle = "#9aab9a";
    ctx.font = "13px Georgia, serif";
    ctx.fillText(
      parsed.region +
        "  ·  " +
        parsed.name +
        "  ·  " +
        (game.roomIndex + 1) +
        " / " +
        ER.LEVELS.length,
      148,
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
    ctx.fillText("WOODS ESCAPE", ER.WIDTH / 2, 148);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "#b7c4b0";
    ctx.fillText("A lost kid. Spooky woods. One ghost at a time.", ER.WIDTH / 2, 186);
    ctx.font = "14px Georgia, serif";
    ctx.fillText("Move with arrows or WASD. Jump with space / W / up.", ER.WIDTH / 2, 214);
    ctx.fillText("Die to stamp a pale ghost of your last path. There is no retry.", ER.WIDTH / 2, 234);
    ctx.fillText("The ghost is not a platform. It still holds pads, crates, and keys.", ER.WIDTH / 2, 254);

    ctx.font = "18px Georgia, serif";
    for (var i = 0; i < MENU.length; i++) {
      var y = 300 + i * 32;
      ctx.fillStyle = i === menuIndex ? "#e8efe2" : "#8f9e8c";
      ctx.fillText((i === menuIndex ? ">  " : "    ") + MENU[i], ER.WIDTH / 2, y);
    }
    ctx.font = "13px Georgia, serif";
    ctx.fillStyle = "#7d8c7a";
    ctx.fillText("Up / Down to choose · Enter to confirm", ER.WIDTH / 2, 430);
    ctx.textAlign = "left";
    if (fade > 0) {
      ctx.fillStyle = "rgba(6,8,12," + fade + ")";
      ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    }
  }

  function drawSelect() {
    drawSkyFill();
    pine(40, 420, 360, 70, "#070b10");
    pine(120, 430, 300, 58, "#0b120f");
    pine(880, 430, 340, 66, "#070b10");
    pine(960, 410, 300, 54, "#0b120f");
    ctx.fillStyle = "rgba(6, 8, 12, 0.35)";
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);

    ctx.strokeStyle = "rgba(90, 70, 40, 0.85)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    var first = ER.LEVELS[0].map;
    ctx.moveTo(first.x, first.y);
    for (var i = 1; i < ER.LEVELS.length; i++) {
      var a = ER.LEVELS[i - 1].map;
      var b = ER.LEVELS[i].map;
      ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 28, b.x, b.y);
    }
    ctx.stroke();

    for (var n = 0; n < ER.LEVELS.length; n++) {
      var node = ER.LEVELS[n].map;
      var on = n === selectIndex;
      ctx.fillStyle = on ? "#ffe08a" : "#c9a05a";
      ctx.beginPath();
      ctx.arc(node.x, node.y, on ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = on ? "#f4f0d8" : "#3a2414";
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = "#0b1020";
      ctx.font = "12px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(String(n + 1), node.x, node.y + 4);
    }

    var level = ER.LEVELS[selectIndex];
    ctx.fillStyle = "rgba(8, 10, 16, 0.72)";
    ctx.fillRect(0, ER.HEIGHT - 74, ER.WIDTH, 74);
    ctx.fillStyle = "#e8efe2";
    ctx.font = "20px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(level.region + "  ·  " + level.name, ER.WIDTH / 2, ER.HEIGHT - 40);
    ctx.font = "13px Georgia, serif";
    ctx.fillStyle = "#8f9e8c";
    ctx.fillText("Left / Right to walk the trail · Enter to play · Esc returns", ER.WIDTH / 2, ER.HEIGHT - 16);
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8efe2";
    ctx.font = "16px Georgia, serif";
    ctx.fillText("Choose a clearing", 24, 32);
    if (fade > 0) {
      ctx.fillStyle = "rgba(6,8,12," + fade + ")";
      ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    }
  }

  function drawWin() {
    var g = ctx.createLinearGradient(0, 0, 0, ER.HEIGHT);
    g.addColorStop(0, "#1c2a3a");
    g.addColorStop(0.45, "#243428");
    g.addColorStop(1, "#3a4a2c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    ctx.fillStyle = "rgba(255, 220, 140, 0.2)";
    ctx.beginPath();
    ctx.arc(480, 90, 50, 0, Math.PI * 2);
    ctx.fill();
    pine(80, 430, 300, 70, "#0b120f");
    pine(180, 440, 260, 54, "#10180f");
    pine(780, 440, 280, 60, "#0b120f");
    pine(900, 430, 320, 72, "#10180f");
    drawGroundBand(360, "#2a3820");
    drawCartoonKid(480, 358, 2.3, { pose: "stand", facing: 1 });
    ctx.fillStyle = "rgba(6, 8, 12, 0.28)";
    ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    ctx.fillStyle = "#e8efe2";
    ctx.font = "40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("The tree line", ER.WIDTH / 2, 160);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "#d5decc";
    ctx.fillText("You did not walk it alone. You walked it twice.", ER.WIDTH / 2, 200);
    ctx.fillText("Press Enter to return", ER.WIDTH / 2, 250);
    ctx.textAlign = "left";
  }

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
          goScreen("win");
        } else {
          game.loadRoom(game.roomIndex + 1);
          fade = 1;
          lastDoorOpen = false;
          lastComplete = false;
        }
      }
    }
  }

  function applyWorldCamera() {
    var z = ER.WIDTH / ER.VIEW_W;
    ctx.scale(z, z);
    ctx.translate(-game.camera.x, -game.camera.y);
  }

  function renderPlay() {
    var sx = (Math.random() - 0.5) * shake;
    var sy = (Math.random() - 0.5) * shake;
    ctx.save();
    ctx.translate(sx, sy);
    drawSkyFill();
    ctx.save();
    applyWorldCamera();
    drawTrees();
    drawFireflies();
    drawTiles();
    drawTrail();
    if (game.ghost) drawKid(game.ghost, true);
    drawKid(game.player, false);
    drawParticles();
    ctx.restore();
    drawMist();
    if (fade > 0) {
      ctx.fillStyle = "rgba(6,8,12," + fade + ")";
      ctx.fillRect(0, 0, ER.WIDTH, ER.HEIGHT);
    }
    ctx.restore();
    drawHud();
  }

  function tick(now) {
    if (!lastStamp) lastStamp = now;
    var elapsed = now - lastStamp;
    lastStamp = now;
    if (elapsed > STEP_MS * MAX_STEPS) elapsed = STEP_MS * MAX_STEPS;
    accumulator += elapsed;

    if (screen !== "play") {
      accumulator = 0;
      time += 1;
      if (fade > 0) fade = Math.max(0, fade - 0.03);
      if (screen === "title") drawTitle();
      else if (screen === "story") drawStory();
      else if (screen === "select") drawSelect();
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
