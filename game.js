const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const overlayTitle = overlay.querySelector('h1');
const overlayDesc = overlay.querySelectorAll('p');

const W = canvas.width;
const H = canvas.height;

// Road layout
const ROAD_LEFT = 60;
const ROAD_RIGHT = W - 60;
const ROAD_W = ROAD_RIGHT - ROAD_LEFT;
const LANE_COUNT = 3;
const LANE_W = ROAD_W / LANE_COUNT;

function laneX(lane) {
  return ROAD_LEFT + lane * LANE_W + LANE_W / 2;
}

// Car dimensions
const CAR_W = 38;
const CAR_H = 70;

// Player car colors
const PLAYER_COLORS = {
  body: '#3af',
  roof: '#1af',
  window: '#8df',
  wheel: '#222',
  detail: '#09c',
};

// Enemy car color palettes
const ENEMY_PALETTES = [
  { body: '#e44', roof: '#c22', window: '#faa', wheel: '#222', detail: '#a00' },
  { body: '#4c4', roof: '#282', window: '#afa', wheel: '#222', detail: '#060' },
  { body: '#fa0', roof: '#c80', window: '#fd8', wheel: '#222', detail: '#960' },
  { body: '#c4f', roof: '#a2d', window: '#eaf', wheel: '#222', detail: '#80c' },
  { body: '#f84', roof: '#c52', window: '#fca', wheel: '#222', detail: '#a40' },
];

function drawCar(x, y, colors, flip = false) {
  const hy = flip ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(1, -1);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, CAR_H / 2 - 4, CAR_W / 2, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = colors.body;
  roundRect(-CAR_W / 2, -CAR_H / 2, CAR_W, CAR_H, 8);
  ctx.fill();

  // Roof / cabin
  ctx.fillStyle = colors.roof;
  roundRect(-CAR_W / 2 + 5, -CAR_H / 2 + 14, CAR_W - 10, CAR_H / 2 - 4, 6);
  ctx.fill();

  // Windshield
  ctx.fillStyle = colors.window;
  ctx.globalAlpha = 0.85;
  roundRect(-CAR_W / 2 + 7, -CAR_H / 2 + 17, CAR_W - 14, 18, 4);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Rear window
  ctx.fillStyle = colors.window;
  ctx.globalAlpha = 0.7;
  roundRect(-CAR_W / 2 + 8, -2, CAR_W - 16, 12, 3);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Headlights
  ctx.fillStyle = '#ffe';
  ctx.shadowColor = '#ff8';
  ctx.shadowBlur = 10;
  ctx.fillRect(-CAR_W / 2 + 4, -CAR_H / 2 + 4, 10, 6);
  ctx.fillRect(CAR_W / 2 - 14, -CAR_H / 2 + 4, 10, 6);
  ctx.shadowBlur = 0;

  // Tail lights
  ctx.fillStyle = '#f22';
  ctx.shadowColor = '#f00';
  ctx.shadowBlur = 8;
  ctx.fillRect(-CAR_W / 2 + 4, CAR_H / 2 - 10, 10, 6);
  ctx.fillRect(CAR_W / 2 - 14, CAR_H / 2 - 10, 10, 6);
  ctx.shadowBlur = 0;

  // Wheels
  const wx = CAR_W / 2 + 2;
  const wheelPositions = [
    [-wx, -CAR_H / 2 + 12],
    [wx - 10, -CAR_H / 2 + 12],
    [-wx, CAR_H / 2 - 20],
    [wx - 10, CAR_H / 2 - 20],
  ];
  ctx.fillStyle = colors.wheel;
  for (const [wxx, wyy] of wheelPositions) {
    roundRect(wxx, wyy, 10, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#555';
    ctx.fillRect(wxx + 2, wyy + 4, 6, 10);
    ctx.fillStyle = colors.wheel;
  }

  // Center stripe
  ctx.fillStyle = colors.detail;
  ctx.fillRect(-2, -CAR_H / 2 + 2, 4, CAR_H - 4);

  // Chabad driver in windshield
  drawChabadDriver(0, -CAR_H / 2 + 26);

  ctx.restore();
}

function drawChabadDriver(x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Black coat / shoulders
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.ellipse(0, 10, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // White shirt / collar
  ctx.fillStyle = '#eee';
  ctx.fillRect(-3, 4, 6, 6);

  // Neck
  ctx.fillStyle = '#d9a97c';
  ctx.fillRect(-2, 1, 4, 5);

  // Face (skin tone)
  ctx.fillStyle = '#f5c28a';
  ctx.beginPath();
  ctx.ellipse(0, -1, 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beard (dark/black)
  ctx.fillStyle = '#2a1a0a';
  ctx.beginPath();
  ctx.ellipse(0, 3, 4.5, 4, 0, 0, Math.PI);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#222';
  ctx.fillRect(-3, -2, 2, 2);
  ctx.fillRect(1, -2, 2, 2);

  // Black fedora brim
  ctx.fillStyle = '#111';
  ctx.fillRect(-8, -8, 16, 2.5);

  // Hat crown
  ctx.beginPath();
  ctx.rect(-5, -15, 10, 8);
  ctx.fill();

  // Hat band (white stripe)
  ctx.fillStyle = '#ddd';
  ctx.fillRect(-5, -8, 10, 1.5);

  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Road markings
let roadOffset = 0;
const DASH_H = 40;
const DASH_GAP = 30;

function drawRoad(speed) {
  // Asphalt
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(ROAD_LEFT, 0, ROAD_W, H);

  // Shoulders
  ctx.fillStyle = '#555';
  ctx.fillRect(ROAD_LEFT - 30, 0, 30, H);
  ctx.fillRect(ROAD_RIGHT, 0, 30, H);

  // Grass/verge
  ctx.fillStyle = '#1a3a1a';
  ctx.fillRect(0, 0, ROAD_LEFT - 30, H);
  ctx.fillRect(ROAD_RIGHT + 30, 0, W - ROAD_RIGHT - 30, H);

  // Edge lines
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ROAD_LEFT, 0); ctx.lineTo(ROAD_LEFT, H);
  ctx.moveTo(ROAD_RIGHT, 0); ctx.lineTo(ROAD_RIGHT, H);
  ctx.stroke();

  // Lane dashes
  roadOffset = (roadOffset + speed) % (DASH_H + DASH_GAP);
  ctx.strokeStyle = '#ff0';
  ctx.lineWidth = 2;
  ctx.setLineDash([DASH_H, DASH_GAP]);
  ctx.lineDashOffset = -roadOffset;
  for (let i = 1; i < LANE_COUNT; i++) {
    const lx = ROAD_LEFT + i * LANE_W;
    ctx.beginPath();
    ctx.moveTo(lx, 0); ctx.lineTo(lx, H);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

// Particles
let particles = [];

function spawnExplosion(x, y) {
  for (let i = 0; i < 30; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.02 + Math.random() * 0.03,
      size: 3 + Math.random() * 8,
      color: ['#f44', '#fa0', '#ff0', '#fff'][Math.floor(Math.random() * 4)],
    });
  }
}

function updateParticles() {
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.1; // gravity
    p.life -= p.decay;
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Game state
let player, enemies, score, highScore, speed, spawnTimer, running, animId;
let keys = {};
let gameOver = false;

function initGame() {
  player = {
    x: laneX(1),
    y: H - 100,
    lane: 1,
    targetX: laneX(1),
    moving: false,
  };
  enemies = [];
  score = 0;
  speed = 3;
  spawnTimer = 0;
  running = true;
  gameOver = false;
  particles = [];
  roadOffset = 0;
}

function spawnEnemy() {
  const lane = Math.floor(Math.random() * LANE_COUNT);
  // Avoid spawning directly on the player's lane when close
  const palette = ENEMY_PALETTES[Math.floor(Math.random() * ENEMY_PALETTES.length)];
  enemies.push({
    x: laneX(lane),
    y: -CAR_H / 2 - 10,
    lane,
    palette,
    speed: speed * (0.6 + Math.random() * 0.6),
  });
}

function checkCollision(a, b) {
  return Math.abs(a.x - b.x) < CAR_W - 4 && Math.abs(a.y - b.y) < CAR_H - 8;
}

document.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (!running) return;
  if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && player.lane > 0) {
    player.lane--;
    player.targetX = laneX(player.lane);
  }
  if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && player.lane < LANE_COUNT - 1) {
    player.lane++;
    player.targetX = laneX(player.lane);
  }
});

// Touch / swipe support
let touchStartX = 0;
canvas.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; });
canvas.addEventListener('touchend', e => {
  if (!running) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 30) {
    if (dx < 0 && player.lane > 0) { player.lane--; player.targetX = laneX(player.lane); }
    if (dx > 0 && player.lane < LANE_COUNT - 1) { player.lane++; player.targetX = laneX(player.lane); }
  }
});

function update() {
  if (!running) return;

  // Smooth player movement
  player.x += (player.targetX - player.x) * 0.18;

  // Increase speed over time
  speed += 0.0008;
  score += Math.floor(speed);

  // Spawn enemies
  spawnTimer++;
  const spawnInterval = Math.max(40, 90 - score / 300);
  if (spawnTimer >= spawnInterval) {
    spawnEnemy();
    spawnTimer = 0;
  }

  // Move enemies
  for (const e of enemies) {
    e.y += e.speed;
  }

  // Remove off-screen enemies
  enemies = enemies.filter(e => e.y < H + CAR_H);

  // Collision detection
  for (const e of enemies) {
    if (checkCollision(player, e)) {
      running = false;
      gameOver = true;
      spawnExplosion(player.x, player.y);
      if (score > highScore) highScore = score;
      setTimeout(showGameOver, 900);
      return;
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawRoad(speed);

  // Draw enemies (flipped — facing down)
  for (const e of enemies) {
    drawCar(e.x, e.y, e.palette, true);
  }

  // Draw player
  if (running || particles.length > 0) {
    if (running) drawCar(player.x, player.y, PLAYER_COLORS, false);
  }

  updateParticles();

  // HUD
  scoreEl.textContent = Math.floor(score / 10);
  highScoreEl.textContent = Math.floor(highScore / 10);
}

function loop() {
  update();
  draw();
  animId = requestAnimationFrame(loop);
}

function showGameOver() {
  overlayTitle.textContent = 'GAME OVER';
  overlayDesc[0].textContent = `Score: ${Math.floor(score / 10)}`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.classList.add('visible');
}

startBtn.addEventListener('click', () => {
  overlay.classList.remove('visible');
  overlayTitle.textContent = 'CAR GAME';
  overlayDesc[0].textContent = 'Dodge traffic and survive as long as possible!';
  startBtn.textContent = 'START';
  if (animId) cancelAnimationFrame(animId);
  initGame();
  loop();
});
