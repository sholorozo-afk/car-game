const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const overlay    = document.getElementById('overlay');
const startBtn   = document.getElementById('startBtn');
const scoreFinal = document.getElementById('score-final');
const scoreDisplay = document.getElementById('scoreDisplay');
const levelDisplay = document.getElementById('levelDisplay');
const livesDisplay = document.getElementById('livesDisplay');

// ── Road layout ──────────────────────────────────────────────────────────────
const ROAD_LEFT  = 60;
const ROAD_RIGHT = W - 60;
const ROAD_W     = ROAD_RIGHT - ROAD_LEFT;
const LANES      = 3;
const LANE_W     = ROAD_W / LANES;

function laneCenterX(lane) { return ROAD_LEFT + LANE_W * lane + LANE_W / 2; }

// ── Player car ───────────────────────────────────────────────────────────────
const PLAYER_W = 36;
const PLAYER_H = 60;

const player = {
  x: laneCenterX(1),
  y: H - 100,
  lane: 1,
  targetX: laneCenterX(1),
  speed: 0,       // road scroll speed (px/frame)
  baseSpeed: 3,
  lives: 3,
  invincible: 0,  // invincibility frames after hit
  reset() {
    this.lane    = 1;
    this.x       = laneCenterX(1);
    this.targetX = laneCenterX(1);
    this.y       = H - 100;
    this.speed   = this.baseSpeed;
    this.invincible = 0;
  }
};

// ── Game state ────────────────────────────────────────────────────────────────
let score      = 0;
let level      = 1;
let running    = false;
let frameCount = 0;
let rafId      = null;

// ── Road stripes ─────────────────────────────────────────────────────────────
const stripes = [];
const STRIPE_H = 40;
const STRIPE_GAP = 60;

function initStripes() {
  stripes.length = 0;
  let y = 0;
  while (y < H) {
    stripes.push({ y });
    y += STRIPE_H + STRIPE_GAP;
  }
}

// ── Traffic cars ─────────────────────────────────────────────────────────────
const traffic = [];

const CAR_COLORS = ['#e74c3c','#3498db','#2ecc71','#e67e22','#9b59b6','#1abc9c','#e91e63'];

function spawnTraffic() {
  const lane = Math.floor(Math.random() * LANES);
  // don't stack cars too close
  const close = traffic.some(c => c.lane === lane && c.y < 0 && c.y > -150);
  if (close) return;
  traffic.push({
    x: laneCenterX(lane),
    y: -PLAYER_H,
    lane,
    color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
    // traffic moves slower than player's road speed → appears to come toward player
    speed: player.speed * 0.3 + Math.random() * 1.5,
  });
}

// ── Roadside scenery (trees) ──────────────────────────────────────────────────
const trees = [];
function initTrees() {
  trees.length = 0;
  for (let i = 0; i < 10; i++) {
    trees.push({ y: Math.random() * H, side: i % 2 });
  }
}

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
window.addEventListener('keydown', e => { keys[e.key] = true; });
window.addEventListener('keyup',   e => { keys[e.key] = false; });

// Touch controls
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  const rect = canvas.getBoundingClientRect();
  const tx = t.clientX - rect.left;
  if (tx < W / 2) keys['ArrowLeft']  = true;
  else             keys['ArrowRight'] = true;
});
canvas.addEventListener('touchend', e => {
  e.preventDefault();
  keys['ArrowLeft']  = false;
  keys['ArrowRight'] = false;
});

// ── Drawing helpers ───────────────────────────────────────────────────────────
function drawRoad() {
  // Grass
  ctx.fillStyle = '#2d5a1b';
  ctx.fillRect(0, 0, W, H);

  // Road surface
  ctx.fillStyle = '#555';
  ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);

  // Road edges
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ROAD_LEFT, 0); ctx.lineTo(ROAD_LEFT, H);
  ctx.moveTo(ROAD_RIGHT, 0); ctx.lineTo(ROAD_RIGHT, H);
  ctx.stroke();

  // Lane dashes
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([STRIPE_H, STRIPE_GAP]);
  for (let l = 1; l < LANES; l++) {
    const x = ROAD_LEFT + LANE_W * l;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x, H);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawTree(x, y) {
  // Trunk
  ctx.fillStyle = '#6b3e26';
  ctx.fillRect(x - 4, y, 8, 18);
  // Canopy
  ctx.fillStyle = '#27ae60';
  ctx.beginPath();
  ctx.arc(x, y - 4, 16, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrees() {
  for (const t of trees) {
    const x = t.side === 0 ? 28 : W - 28;
    drawTree(x, t.y);
  }
}

function drawCar(x, y, w, h, color, isPlayer) {
  const hw = w / 2, hh = h / 2;
  // Body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - hw, y - hh, w, h, 6);
  ctx.fill();

  // Windshield
  ctx.fillStyle = isPlayer ? 'rgba(100,200,255,0.7)' : 'rgba(100,200,255,0.5)';
  const wTop = isPlayer ? y - hh + 8  : y - hh + 12;
  const wH   = isPlayer ? 16 : 14;
  ctx.fillRect(x - hw + 5, wTop, w - 10, wH);

  // Rear window
  if (isPlayer) {
    ctx.fillRect(x - hw + 5, y + hh - 22, w - 10, 12);
  }

  // Wheels
  ctx.fillStyle = '#111';
  const wy = [y - hh + 8, y + hh - 14];
  const wx = [x - hw - 3, x + hw - 5];
  for (const wy_ of wy) for (const wx_ of wx) {
    ctx.fillRect(wx_, wy_, 8, 10);
  }

  // Headlights / taillights
  if (isPlayer) {
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(x - hw + 4, y + hh - 7, 8, 5);
    ctx.fillRect(x + hw - 12, y + hh - 7, 8, 5);
  } else {
    ctx.fillStyle = '#ffff88';
    ctx.fillRect(x - hw + 4, y - hh + 4, 8, 5);
    ctx.fillRect(x + hw - 12, y - hh + 4, 8, 5);
  }
}

function drawPlayer() {
  if (player.invincible > 0 && Math.floor(player.invincible / 5) % 2 === 0) return; // blink
  drawCar(player.x, player.y, PLAYER_W, PLAYER_H, '#f1c40f', true);
}

function drawTraffic() {
  for (const c of traffic) {
    drawCar(c.x, c.y, PLAYER_W, PLAYER_H, c.color, false);
  }
}

function drawHUD() {
  scoreDisplay.textContent = score;
  levelDisplay.textContent = level;
  livesDisplay.textContent = '❤️'.repeat(player.lives);
}

// ── Collision ─────────────────────────────────────────────────────────────────
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) < (aw + bw) / 2 - 4 &&
         Math.abs(ay - by) < (ah + bh) / 2 - 4;
}

function checkCollisions() {
  if (player.invincible > 0) return;
  for (const c of traffic) {
    if (rectsOverlap(player.x, player.y, PLAYER_W, PLAYER_H,
                     c.x, c.y, PLAYER_W, PLAYER_H)) {
      player.lives--;
      player.invincible = 120;
      livesDisplay.textContent = player.lives;
      if (player.lives <= 0) { gameOver(); }
      return;
    }
  }
}

// ── Level progression ─────────────────────────────────────────────────────────
function updateLevel() {
  const newLevel = 1 + Math.floor(score / 500);
  if (newLevel !== level) {
    level = newLevel;
    player.speed = player.baseSpeed + (level - 1) * 0.8;
  }
}

// ── Game loop ─────────────────────────────────────────────────────────────────
function update() {
  frameCount++;

  // Player steering
  const laneChangeSpeed = 4;
  if ((keys['ArrowLeft'] || keys['a'] || keys['A']) && player.lane > 0) {
    player.lane--;
    player.targetX = laneCenterX(player.lane);
    keys['ArrowLeft'] = keys['a'] = keys['A'] = false; // consume once
  }
  if ((keys['ArrowRight'] || keys['d'] || keys['D']) && player.lane < LANES - 1) {
    player.lane++;
    player.targetX = laneCenterX(player.lane);
    keys['ArrowRight'] = keys['d'] = keys['D'] = false;
  }

  // Player speed control
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    player.speed = Math.min(player.speed + 0.1, player.baseSpeed + (level - 1) * 0.8 + 4);
  }
  if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    player.speed = Math.max(player.speed - 0.1, 1);
  }

  // Slide toward target lane
  player.x += (player.targetX - player.x) * 0.18;

  // Scroll road stripes
  for (const s of stripes) {
    s.y += player.speed;
    if (s.y > H) s.y -= (STRIPE_H + STRIPE_GAP) * Math.ceil(H / (STRIPE_H + STRIPE_GAP));
  }

  // Scroll trees
  for (const t of trees) {
    t.y += player.speed * 0.7;
    if (t.y > H + 20) t.y = -20;
  }

  // Move traffic
  for (const c of traffic) {
    c.y += player.speed - c.speed;
  }

  // Remove off-screen traffic
  for (let i = traffic.length - 1; i >= 0; i--) {
    if (traffic[i].y > H + PLAYER_H) traffic.splice(i, 1);
  }

  // Spawn traffic
  const spawnRate = Math.max(40, 90 - level * 8);
  if (frameCount % spawnRate === 0) spawnTraffic();

  // Invincibility cooldown
  if (player.invincible > 0) player.invincible--;

  // Score
  score += Math.round(player.speed * 0.1);
  updateLevel();

  checkCollisions();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawRoad();
  drawTrees();
  drawTraffic();
  drawPlayer();
  drawHUD();
}

function loop() {
  if (!running) return;
  update();
  draw();
  rafId = requestAnimationFrame(loop);
}

// ── Start / Game Over ─────────────────────────────────────────────────────────
function startGame() {
  score      = 0;
  level      = 1;
  frameCount = 0;
  traffic.length = 0;

  player.lives     = 3;
  player.baseSpeed = 3;
  player.speed     = 3;
  player.reset();

  initStripes();
  initTrees();

  overlay.style.display = 'none';
  running = true;

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

function gameOver() {
  running = false;
  cancelAnimationFrame(rafId);

  const h1 = overlay.querySelector('h1');
  h1.textContent = '💥 GAME OVER';
  scoreFinal.style.display = 'block';
  scoreFinal.textContent   = `Score: ${score}  •  Level: ${level}`;
  startBtn.textContent     = 'PLAY AGAIN';
  overlay.style.display    = 'flex';
}

startBtn.addEventListener('click', () => {
  const h1 = overlay.querySelector('h1');
  h1.textContent = '🏎️ ROAD RACER';
  scoreFinal.style.display = 'none';
  startBtn.textContent     = 'START GAME';
  startGame();
});

// Initial road render behind overlay
initStripes();
initTrees();
drawRoad();
drawTrees();
drawPlayer();
