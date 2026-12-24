/* ============================================================================
 *  PERSONALIZATION CONFIG — Edit these values to customize your proposal!
 * ============================================================================ */
const CONFIG = {
  // Her name (displayed warmly on the proposal card and celebration message)
  girlfriendName: 'My Love',

  // Optional prefix before her name on the card eyebrow (e.g. "For " -> "For Sarah")
  greetingPrefix: 'For ',

  // Title screen text
  gameTitle: 'Operation HarryPandu',
  gameSubtitle: '',
  startButtonText: 'Start Journey',

  // Number of enchanted flowers to collect (10 recommended for ~30–45 seconds)
  flowerCount: 10,

  // Romantic proposal card messages (revealed letter by letter)
  leadInMessage: 'Every blossom I gathered carried a quiet wish for us...',
  proposalQuestion: 'Will you hold my hand forever and be mine?',

  // Interactive button labels
  yesButtonText: 'Yes, Forever!',
  noButtonText: 'No',

  // Sweet pleading prompts shown in order when she presses the visible "No" button
  noPrompts: [
    'Are you sure?',
    'Please, please?',
  ],
  noRedirectMessage: "No doesn't work on my heart... I'll take that as a Yes!",

  // Celebratory ending shown after she says Yes ({name} is replaced with girlfriendName)
  celebrationTitle: 'Always & Forever',
  celebrationMessage: 'Across every moonlit sky and a thousand stars, my heart always flies home to you, {name}. You are my favorite magic.',
  replayButtonText: 'Relive the Magic',

  // Subtle captions shown briefly during the ending cinematic
  captions: {
    arriving: 'Through moonlit skies and quiet stars, my heart always flies home to you...',
    swirling: 'Every blossom gathered along the way holds a promise just for you...',
    bouquet: 'All my love, woven into one eternal bouquet.',
  },
};

/* ============================================================================
 *  CORE CONSTANTS & DETERMINISTIC HELPERS
 * ============================================================================ */
const WORLD_H = 720;
const GROUND_Y = 574;
const MAX_SPEED = 225;
const FLY_SPEED_Y = 185;
const FLY_ACCEL = 980;
const FLY_DRAG = 5.4;
const FLY_MIN_Y = 155;
const FLY_MAX_Y = GROUND_Y - 12;
const TITLE_HOVER_Y = GROUND_Y - 78;

const TOTAL_FLOWERS = Math.max(1, Number(CONFIG.flowerCount) || 10);
const PATH_START_X = 180;
const FIRST_FLOWER_X = 510;
const FLOWER_SPACING = 365;
const LAST_FLOWER_X = FIRST_FLOWER_X + (TOTAL_FLOWERS - 1) * FLOWER_SPACING;
const GAZEBO_X = LAST_FLOWER_X + 610;
const WORLD_END_X = GAZEBO_X + 460;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t) => {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, 0.32);
  ctx.bezierCurveTo(-0.55, -0.05, -0.58, -0.58, 0, -0.25);
  ctx.bezierCurveTo(0.58, -0.58, 0.55, -0.05, 0, 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.24;
    const ang = (i * Math.PI) / 4;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
 *  DOM REFERENCES
 * ============================================================================ */
const gameShell = document.getElementById('game-shell');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const introCurtain = document.getElementById('intro-curtain');
const hud = document.getElementById('hud');
const bouquetPill = document.getElementById('bouquet-counter');
const flowerCountEl = document.getElementById('flower-count');
const audioToggleBtn = document.getElementById('audio-toggle');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const whisperToast = document.getElementById('whisper-toast');
const controlHint = document.getElementById('control-hint');
const touchControls = document.getElementById('touch-controls');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnDown = document.getElementById('btn-down');
const btnUp = document.getElementById('btn-up');

const startOverlay = document.getElementById('start-overlay');
const titleHeading = document.getElementById('title-heading');
const titleSubtitle = document.getElementById('title-subtitle');
const startBtn = document.getElementById('start-btn');
const startBtnLabel = document.getElementById('start-btn-label');

const endingCaption = document.getElementById('ending-caption');
const proposalOverlay = document.getElementById('proposal-overlay');
const proposalContent = document.getElementById('proposal-content');
const proposalEyebrow = document.getElementById('proposal-eyebrow');
const proposalLeadin = document.getElementById('proposal-leadin');
const proposalQuestion = document.getElementById('proposal-question');
const proposalActions = document.getElementById('proposal-actions');
const yesBtn = document.getElementById('yes-btn');
const yesBtnLabel = document.getElementById('yes-btn-label');
const noBtn = document.getElementById('no-btn');
const noBtnLabel = document.getElementById('no-btn-label');
const dodgeTooltip = document.getElementById('dodge-tooltip');

const celebrationContent = document.getElementById('celebration-content');
const celebrationTitle = document.getElementById('celebration-title');
const celebrationMessage = document.getElementById('celebration-message');
const replayBtn = document.getElementById('replay-btn');

// Populate customizable text from CONFIG
function applyConfigText() {
  document.title = CONFIG.gameTitle;
  titleHeading.textContent = CONFIG.gameTitle;
  const sub = (CONFIG.gameSubtitle || '').trim();
  titleSubtitle.textContent = sub;
  titleSubtitle.classList.toggle('hidden', !sub);
  startBtnLabel.textContent = CONFIG.startButtonText;
  flowerCountEl.textContent = `0 / ${TOTAL_FLOWERS}`;
  proposalEyebrow.textContent = `${CONFIG.greetingPrefix}${CONFIG.girlfriendName}`;
  yesBtnLabel.textContent = CONFIG.yesButtonText;
  noBtnLabel.textContent = CONFIG.noButtonText;
  celebrationTitle.textContent = CONFIG.celebrationTitle;
  celebrationMessage.textContent = CONFIG.celebrationMessage.replace(
    /\{name\}/g,
    CONFIG.girlfriendName
  );
  replayBtn.textContent = CONFIG.replayButtonText;
}

/* ============================================================================
 *  VIEWPORT & SCALING (Scoped to phone-view #game-shell)
 * ============================================================================ */
const view = {
  cssW: 430,
  cssH: 880,
  dpr: 1,
  scale: 1,
  worldW: 470,
  topOffset: 0, // Negative logical Y visible above 0 on tall portrait screens
  bottomY: WORLD_H,
};

function resizeCanvas() {
  const rect = gameShell.getBoundingClientRect();
  view.cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
  view.cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(view.cssW * view.dpr);
  canvas.height = Math.round(view.cssH * view.dpr);

  // Adaptive scale frames the entire moonlit gazebo & broomstick flight inside phone view
  const scaleH = view.cssH / WORLD_H;
  const scaleW = view.cssW / 470;
  view.scale = Math.max(0.68, Math.min(scaleH, scaleW));
  view.worldW = view.cssW / view.scale;

  const visibleWorldH = view.cssH / view.scale;
  const extraH = Math.max(0, visibleWorldH - WORLD_H);
  // Give ~78% of extra portrait height to the starry sky so the proposal card sits cleanly!
  view.topOffset = -extraH * 0.78;
  view.bottomY = WORLD_H + extraH * 0.22;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function getShellRelativeCenter(el, xFrac = 0.5, yFrac = 0.5) {
  const sr = gameShell.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: r.left - sr.left + r.width * xFrac,
    y: r.top - sr.top + r.height * yFrac,
  };
}

function worldToScreen(wx, wy) {
  return {
    x: (wx - camera.x) * view.scale,
    y: (wy - view.topOffset) * view.scale,
  };
}

function screenToWorld(sx, sy) {
  return {
    x: sx / view.scale + camera.x,
    y: sy / view.scale + view.topOffset,
  };
}

/* ============================================================================
 *  INPUT HANDLING (Keyboard + Touch Flight Buttons + Canvas Hold-to-Soar)
 * ============================================================================ */
const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  hasMoved: false,
};

function triggerJumpInput() {
  window.magicalAudio.unlock();
  if (state === 'playing') {
    player.vy = Math.min(player.vy, -140);
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) {
    e.preventDefault();
  }
  window.magicalAudio.unlock();

  const code = e.code;
  if (code === 'ArrowLeft' || code === 'KeyA') input.left = true;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = true;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
    if (!input.up && state === 'playing') window.magicalAudio.playJump();
    input.up = true;
  }
  if (code === 'ArrowDown' || code === 'KeyS') input.down = true;
  if (state === 'title' && (code === 'Enter' || code === 'Space')) {
    beginJourney();
  }
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'ArrowLeft' || code === 'KeyA') input.left = false;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = false;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') input.up = false;
  if (code === 'ArrowDown' || code === 'KeyS') input.down = false;
});

window.addEventListener('blur', () => {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
});

function bindTouchBtn(el, onDown, onUp) {
  const start = (e) => {
    e.preventDefault();
    window.magicalAudio.unlock();
    el.classList.add('active');
    onDown();
  };
  const end = (e) => {
    if (e) e.preventDefault();
    el.classList.remove('active');
    onUp();
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', end);
}

bindTouchBtn(
  btnLeft,
  () => (input.left = true),
  () => (input.left = false)
);
bindTouchBtn(
  btnRight,
  () => (input.right = true),
  () => (input.right = false)
);
bindTouchBtn(
  btnDown,
  () => (input.down = true),
  () => (input.down = false)
);
bindTouchBtn(
  btnUp,
  () => {
    if (!input.up && state === 'playing') window.magicalAudio.playJump();
    input.up = true;
  },
  () => (input.up = false)
);

// Hold upper/lower canvas softly to soar up or glide down on touch or mouse!
canvas.addEventListener('pointerdown', (e) => {
  if (state === 'playing' && e.target === canvas) {
    window.magicalAudio.unlock();
    const sr = gameShell.getBoundingClientRect();
    const wy = screenToWorld(e.clientX - sr.left, e.clientY - sr.top).y;
    if (wy < player.y - 35) input.up = true;
    else input.down = true;
  }
});
window.addEventListener('pointerup', () => {
  if (state === 'playing') {
    if (!btnUp.classList.contains('active')) input.up = false;
    if (!btnDown.classList.contains('active')) input.down = false;
  }
});

audioToggleBtn.addEventListener('click', () => {
  window.magicalAudio.unlock();
  const muted = window.magicalAudio.toggleMute();
  iconSoundOn.classList.toggle('hidden', muted);
  iconSoundOff.classList.toggle('hidden', !muted);
});

/* ============================================================================
 *  GAME STATE, WORLD DATA & ENTITIES
 * ============================================================================ */
let state = 'title'; // 'title' | 'playing' | 'ending_walk' | 'ending_swirl' | 'ending_bouquet' | 'ending_proposal' | 'ending_celebrate'
let time = 0;
let stateTimer = 0;
let collectedCount = 0;
let waitingForFinalFlight = false;
let ambientWarmth = 0; // 0 = moonlit emerald night -> 1 = golden amber climax
let celebrationGlow = 0;
let whisperTimer = 0;
let bouquetRevealProgress = 0;
let bouquetScale = 0;
let bouquetWorldPos = { x: 0, y: 0 };
let typingRunId = 0;
let tooltipTimer = null;
let noRedirectTimer = null;
let noPressCount = 0;
let kissProgress = 0;
let kissBurstDone = false;

const camera = {
  x: 0,
  targetX: 0,
};

// Player (Harry flying his enchanted broomstick!)
const player = {
  x: PATH_START_X + 60,
  y: TITLE_HOVER_Y,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: false,
  coyoteTimer: 0,
  runPhase: 0,
  blinkTimer: 2.6,
  isBlinking: false,
  ridingBroom: true,
  broomPitch: 0,
  broomParked: false,
  kneelProgress: 0,
  armPresentProgress: 0,
  smileProgress: 0,
  footstepCooldown: 0,
  broomTrail: [],
  scarf: [],
};

function initScarf() {
  player.scarf = [];
  const segCount = 10;
  for (let i = 0; i < segCount; i++) {
    player.scarf.push({
      x: player.x - i * 6.5 * player.facing,
      y: player.y - 54,
      px: player.x - i * 6.5 * player.facing,
      py: player.y - 54,
    });
  }
}

// Girlfriend waiting at the moonlit gazebo
const partner = {
  x: GAZEBO_X + 64,
  y: GROUND_Y - 12, // Standing gracefully on the raised gazebo dais
  blinkTimer: 3.1,
  isBlinking: false,
  surpriseProgress: 0,
  joyProgress: 0,
};

// Procedural world collections
let stars = [];
let clouds = [];
let cobbles = [];
let willowTrees = [];
let archways = [];
let lanterns = [];
let backgroundTrees = [];
let steppingStones = [];
let glowingVines = [];
let flowers = [];
let wildflowers = [];
let gazeboLanterns = [];

// Dynamic VFX pools
let fireflies = [];
let particles = [];
let flyingFlowers = [];
let swirlFlowers = [];
let floatingHearts = [];
let confetti = [];
let skyLanterns = [];
let fireworks = [];
let shootingStars = [];
let mistPlumes = [];
let flowerTrailRibbons = [];

function buildWorld() {
  const rng = mulberry32(20261224);

  // Stars across the sky
  stars = [];
  for (let i = 0; i < 165; i++) {
    const pick = rng();
    stars.push({
      x: rng(),
      y: -0.25 + rng() * 0.88,
      r: 0.7 + Math.pow(rng(), 2.2) * 2.2,
      phase: rng() * Math.PI * 2,
      speed: 1.0 + rng() * 2.2,
      color: pick < 0.25 ? '#ffe7a6' : pick < 0.55 ? '#cfe4ff' : '#fff8e8',
      sparkle: rng() > 0.84,
    });
  }

  // Wispy night clouds drifting across the moon
  clouds = [];
  for (let i = 0; i < 10; i++) {
    clouds.push({
      x: rng() * 1800,
      y: 65 + rng() * 200,
      w: 180 + rng() * 260,
      h: 28 + rng() * 34,
      speed: 5 + rng() * 11,
      alpha: 0.045 + rng() * 0.065,
    });
  }

  // Layered drifting mist bands
  mistPlumes = [];
  for (let i = 0; i < 18; i++) {
    mistPlumes.push({
      x: rng() * (WORLD_END_X + 1200) - 400,
      y: 420 + rng() * 168,
      w: 280 + rng() * 420,
      h: 48 + rng() * 75,
      speed: 10 + rng() * 18,
      parallax: 0.35 + rng() * 0.45,
      alpha: 0.03 + rng() * 0.048,
    });
  }

  // Distant pine & oak silhouettes for aerial depth
  backgroundTrees = [];
  for (let x = -500; x < WORLD_END_X * 0.6 + 900; x += 48 + rng() * 44) {
    backgroundTrees.push({
      x,
      h: 130 + rng() * 145,
      w: 58 + rng() * 54,
      type: rng() > 0.45 ? 'pine' : 'oak',
      shade: rng(),
    });
  }

  // Ancient weeping willows framing the path (avoid blocking center of gazebo clearing!)
  willowTrees = [];
  for (let x = -220; x < WORLD_END_X + 420; x += 390 + rng() * 220) {
    if (Math.abs(x - GAZEBO_X) < 330) continue;
    const strands = [];
    const strandCount = 18 + Math.floor(rng() * 10);
    for (let s = 0; s < strandCount; s++) {
      strands.push({
        spread: (s / (strandCount - 1) - 0.5) * 2.0,
        len: 85 + rng() * 105,
        phase: rng() * Math.PI * 2,
        w: 2.0 + rng() * 2.5,
      });
    }
    willowTrees.push({
      x,
      scale: 0.88 + rng() * 0.36,
      lean: (rng() - 0.5) * 34,
      strands,
      alpha: 0.72 + rng() * 0.22,
    });
  }
  // Frame the moonlit gazebo romantically with two grand distant willows
  willowTrees.push({
    x: GAZEBO_X - 380,
    scale: 1.22,
    lean: 26,
    strands: Array.from({ length: 24 }, (_, s) => ({
      spread: (s / 23 - 0.5) * 2.0,
      len: 105 + rng() * 90,
      phase: rng() * Math.PI * 2,
      w: 2.4 + rng() * 2.2,
    })),
    alpha: 0.86,
  });
  willowTrees.push({
    x: GAZEBO_X + 370,
    scale: 1.18,
    lean: -28,
    strands: Array.from({ length: 24 }, (_, s) => ({
      spread: (s / 23 - 0.5) * 2.0,
      len: 105 + rng() * 90,
      phase: rng() * Math.PI * 2,
      w: 2.4 + rng() * 2.2,
    })),
    alpha: 0.86,
  });

  // Grand gothic stone archways interspersed behind the path
  archways = [];
  for (let x = 250; x < GAZEBO_X - 420; x += 680) {
    archways.push({
      x,
      h: 280 + rng() * 32,
      hasBanner: rng() > 0.35,
      ivySeed: rng() * 100,
    });
  }

  // Wrought-iron glowing lanterns along the cobblestone path
  lanterns = [];
  for (let x = 130; x < GAZEBO_X - 240; x += 315) {
    lanterns.push({
      x,
      h: 158 + rng() * 18,
      phase: rng() * Math.PI * 2,
      style: rng() > 0.5 ? 'iron' : 'pillar',
    });
  }
  // Flanking pair welcoming them into the gazebo clearing
  lanterns.push({ x: GAZEBO_X - 220, h: 174, phase: 0.4, style: 'pillar' });
  lanterns.push({ x: GAZEBO_X + 220, h: 174, phase: 1.9, style: 'pillar' });

  // Cobblestone courses (organic rounded slabs for rich hand-crafted look)
  cobbles = [];
  for (let row = 0; row < 4; row++) {
    const ry = GROUND_Y + 8 + row * 19;
    let cx = -380 - (row % 2) * 28;
    while (cx < WORLD_END_X + 500) {
      const cw = 34 + rng() * 34;
      const ch = 12 + rng() * 4;
      cobbles.push({
        x: cx,
        y: ry + (rng() - 0.5) * 3,
        w: cw,
        h: ch,
        r: 4 + rng() * 3,
        tone: rng(),
        moss: rng() > 0.72,
      });
      cx += cw + 5 + rng() * 4;
    }
  }

  // Tiny wildflower tufts & grass blades along the mossy path border
  wildflowers = [];
  for (let x = -280; x < WORLD_END_X + 400; x += 18 + rng() * 26) {
    if (Math.abs(x - GAZEBO_X) < 165) continue;
    wildflowers.push({
      x,
      blades: 3 + Math.floor(rng() * 4),
      h: 10 + rng() * 18,
      phase: rng() * Math.PI * 2,
      hasBud: rng() > 0.76,
      budColor: rng() > 0.5 ? '#ffe7a3' : '#f7c1a5',
    });
  }

  // Optional floating stepping stones & glowing enchanted vines
  // Placed intentionally around selected flowers so jumping feels delightful and optional!
  steppingStones = [];
  glowingVines = [];
  flowers = [];

  const flowerTypes = ['rose', 'lily', 'blossom'];
  const aerialHeights = [98, 178, 245, 148, 215, 268, 165, 232, 138, 195];
  for (let i = 0; i < TOTAL_FLOWERS; i++) {
    const fx = FIRST_FLOWER_X + i * FLOWER_SPACING;
    const type = flowerTypes[i % flowerTypes.length];

    let fy = GROUND_Y - aerialHeights[i % aerialHeights.length];

    if (i % 3 === 1 && i < TOTAL_FLOWERS - 1) {
      // Gentle scenic floating mossy stepping stone tucked peacefully beneath the flight line
      const stoneX = fx;
      const stoneY = GROUND_Y - 82;
      steppingStones.push({
        x: stoneX,
        baseY: stoneY,
        y: stoneY,
        w: 118,
        h: 26,
        phase: rng() * Math.PI * 2,
      });

      // Companion small vine tucked harmlessly beneath for cozy visual rhythm
      glowingVines.push({
        x: stoneX - 115,
        w: 76,
        h: 30,
        sway: 0,
        rustleVel: 0,
        phase: rng() * Math.PI * 2,
      });
    } else if (i % 3 === 2 && i < TOTAL_FLOWERS - 1) {
      glowingVines.push({
        x: fx - 95,
        w: 84,
        h: 36,
        sway: 0,
        rustleVel: 0,
        phase: rng() * Math.PI * 2,
      });
    }

    flowers.push({
      id: i,
      x: fx,
      baseY: fy,
      y: fy,
      type,
      phase: rng() * Math.PI * 2,
      collected: false,
      collectGlow: 0,
    });
  }

  // Softly glowing hanging lanterns hovering around the Moonlit Gazebo
  gazeboLanterns = [];
  const lanternCoords = [
    [-195, -240],
    [-132, -295],
    [-75, -225],
    [0, -320],
    [82, -230],
    [138, -292],
    [202, -238],
    [-250, -172],
    [248, -175],
  ];
  lanternCoords.forEach(([ox, oy], idx) => {
    gazeboLanterns.push({
      x: GAZEBO_X + ox,
      baseY: GROUND_Y + oy,
      y: GROUND_Y + oy,
      scale: 0.78 + (idx % 3) * 0.14,
      phase: rng() * Math.PI * 2,
    });
  });

  // Ambient fireflies drifting through the scene
  fireflies = [];
  for (let i = 0; i < 62; i++) {
    fireflies.push({
      x: rng() * (WORLD_END_X + 600) - 250,
      y: 180 + rng() * 390,
      vx: (rng() - 0.5) * 18,
      vy: (rng() - 0.5) * 12,
      r: 1.4 + rng() * 2.4,
      phase: rng() * Math.PI * 2,
      speed: 1.2 + rng() * 2.2,
      swirlAngle: rng() * Math.PI * 2,
      swirlRadius: 55 + rng() * 145,
      swirlY: -40 - rng() * 175,
    });
  }
}

function resetRun() {
  typingRunId++;
  state = 'title';
  stateTimer = 0;
  collectedCount = 0;
  waitingForFinalFlight = false;
  ambientWarmth = 0;
  celebrationGlow = 0;
  whisperTimer = 0;
  bouquetRevealProgress = 0;
  bouquetScale = 0;
  kissProgress = 0;
  kissBurstDone = false;
  noPressCount = 0;
  if (noRedirectTimer) {
    clearTimeout(noRedirectTimer);
    noRedirectTimer = null;
  }
  yesBtn.classList.remove('redirect-glow');
  noBtn.classList.remove('nudge');

  player.x = PATH_START_X + 60;
  player.y = TITLE_HOVER_Y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.onGround = false;
  player.coyoteTimer = 0;
  player.runPhase = 0;
  player.ridingBroom = true;
  player.broomPitch = 0;
  player.broomParked = false;
  player.kneelProgress = 0;
  player.armPresentProgress = 0;
  player.smileProgress = 0;
  player.broomTrail = [];
  initScarf();

  partner.x = GAZEBO_X + 64;
  partner.y = GROUND_Y - 12;
  partner.surpriseProgress = 0;
  partner.joyProgress = 0;

  flowers.forEach((f) => {
    f.collected = false;
    f.collectGlow = 0;
    f.y = f.baseY;
  });

  particles = [];
  flyingFlowers = [];
  swirlFlowers = [];
  floatingHearts = [];
  confetti = [];
  skyLanterns = [];
  fireworks = [];
  flowerTrailRibbons = [];

  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  input.hasMoved = false;

  camera.x = player.x - view.worldW * 0.42;
  camera.targetX = camera.x;

  // Reset UI layers cleanly
  flowerCountEl.textContent = `0 / ${TOTAL_FLOWERS}`;
  bouquetPill.classList.remove('radiant', 'pulse');
  hud.classList.add('hidden');
  hud.classList.remove('dimmed');
  controlHint.classList.add('hidden');
  controlHint.classList.remove('fade-out');
  touchControls.classList.add('hidden');
  whisperToast.classList.add('hidden');
  endingCaption.classList.add('hidden');
  endingCaption.classList.remove('visible');
  proposalOverlay.classList.add('hidden');
  proposalOverlay.classList.remove('visible');
  proposalContent.classList.remove('hidden');
  celebrationContent.classList.add('hidden');
  proposalActions.classList.add('hidden');
  proposalLeadin.textContent = '';
  proposalQuestion.textContent = '';

  // Restore "No" button position & scale inside card
  noBtn.classList.remove('dodging');
  noBtn.style.left = '';
  noBtn.style.top = '';
  noBtn.style.transform = '';
  noBtn.style.opacity = '';
  dodgeTooltip.classList.add('hidden');

  startOverlay.classList.remove('hidden', 'exiting');
}

/* ============================================================================
 *  UI TRANSITIONS & PROPOSALS
 * ============================================================================ */
function beginJourney() {
  if (state !== 'title') return;
  window.magicalAudio.unlock();
  window.magicalAudio.playStartChime();

  state = 'playing';
  stateTimer = 0;
  startOverlay.classList.add('exiting');
  setTimeout(() => {
    startOverlay.classList.add('hidden');
  }, 850);

  hud.classList.remove('hidden');
  controlHint.classList.remove('hidden');
  touchControls.classList.remove('hidden');

  // Golden takeoff sparkle burst right behind the broomstick bristles!
  const tail = getBroomTailPos();
  spawnSparkleBurst(tail.x, tail.y, 22, '#ffe79e', 165, true);
}

startBtn.addEventListener('click', beginJourney);

function showWhisper(msg, duration = 3.2) {
  whisperToast.textContent = msg;
  whisperToast.classList.remove('hidden');
  whisperTimer = duration;
}

function setEndingCaption(text) {
  if (!text) {
    endingCaption.classList.remove('visible');
    return;
  }
  endingCaption.textContent = text;
  endingCaption.classList.remove('hidden');
  requestAnimationFrame(() => endingCaption.classList.add('visible'));
}

function pulseCounter(isFinal = false) {
  bouquetPill.classList.remove('pulse');
  void bouquetPill.offsetWidth;
  bouquetPill.classList.add('pulse');
  if (isFinal) bouquetPill.classList.add('radiant');
  setTimeout(() => bouquetPill.classList.remove('pulse'), 380);
}

function startEndingSequence() {
  state = 'ending_walk';
  stateTimer = 0;
  waitingForFinalFlight = false;
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  controlHint.classList.add('fade-out');
  touchControls.classList.add('hidden');
  whisperToast.classList.add('hidden');
  setEndingCaption(CONFIG.captions.arriving);
}

function launchBouquetSwirl() {
  state = 'ending_swirl';
  stateTimer = 0;
  player.ridingBroom = false;
  player.broomParked = true;
  player.broomPitch = 0;
  hud.classList.add('dimmed');
  setEndingCaption(CONFIG.captions.swirling);
  window.magicalAudio.playBouquetMagic();

  const sc = getShellRelativeCenter(bouquetPill, 0.35, 0.5);
  const originWorld = screenToWorld(sc.x, sc.y);
  const center = { x: GAZEBO_X - 8, y: GROUND_Y - 122 };
  const types = ['rose', 'lily', 'blossom'];

  swirlFlowers = [];
  flowerTrailRibbons = [];

  for (let i = 0; i < TOTAL_FLOWERS; i++) {
    const startAngle = (i / TOTAL_FLOWERS) * Math.PI * 2;
    swirlFlowers.push({
      type: types[i % types.length],
      originX: originWorld.x,
      originY: originWorld.y,
      x: originWorld.x,
      y: originWorld.y,
      centerX: center.x,
      centerY: center.y,
      angleOffset: startAngle,
      radiusStart: 120 + (i % 3) * 28,
      heightOffset: ((i % 5) - 2) * 16,
      delay: i * 0.08,
      trail: [],
    });
  }
}

function formBouquet() {
  state = 'ending_bouquet';
  stateTimer = 0;
  bouquetRevealProgress = 0;
  bouquetWorldPos = { x: GAZEBO_X - 8, y: GROUND_Y - 122 };
  setEndingCaption(CONFIG.captions.bouquet);
  window.magicalAudio.playProposalReveal();

  spawnSparkleBurst(bouquetWorldPos.x, bouquetWorldPos.y, 70, '#ffe99d', 260, true);
  spawnSparkleBurst(bouquetWorldPos.x, bouquetWorldPos.y, 35, '#ffcaa8', 180, false);
  // First gentle golden firework high over Hogwarts
  launchFirework(GAZEBO_X - 165, 165, '#ffd978');
  launchFirework(GAZEBO_X + 185, 145, '#ffcaa8');
}

function revealProposalCard() {
  state = 'ending_proposal';
  stateTimer = 0;
  player.ridingBroom = false;
  player.broomParked = true;
  player.broomPitch = 0;
  setEndingCaption('');
  hud.classList.add('dimmed');
  touchControls.classList.add('hidden');
  controlHint.classList.add('fade-out');
  whisperToast.classList.add('hidden');
  proposalOverlay.classList.remove('hidden');
  requestAnimationFrame(() => proposalOverlay.classList.add('visible'));
  window.magicalAudio.playProposalReveal();

  const runId = ++typingRunId;
  proposalLeadin.textContent = '';
  proposalQuestion.textContent = '';
  proposalActions.classList.add('hidden');
  yesBtn.classList.remove('redirect-glow');
  noBtn.classList.remove('nudge');
  noPressCount = 0;
  dodgeTooltip.classList.add('hidden');

  typeText(proposalLeadin, CONFIG.leadInMessage, 42, runId, () => {
    setTimeout(() => {
      if (runId !== typingRunId) return;
      typeText(proposalQuestion, CONFIG.proposalQuestion, 68, runId, () => {
        setTimeout(() => {
          if (runId !== typingRunId) return;
          proposalActions.classList.remove('hidden');
        }, 380);
      });
    }, 480);
  });
}

function typeText(el, fullText, msPerChar, runId, onDone) {
  let idx = 0;
  const cursor = document.createElement('span');
  cursor.className = 'typing-cursor';
  el.textContent = '';
  el.appendChild(cursor);

  const step = () => {
    if (runId !== typingRunId) return;
    if (idx < fullText.length) {
      el.textContent = fullText.slice(0, idx + 1);
      el.appendChild(cursor);
      idx++;
      const ch = fullText[idx - 1];
      const pause = ch === ',' || ch === '.' ? msPerChar * 3.1 : ch === ' ' ? msPerChar * 0.7 : msPerChar;
      setTimeout(step, pause);
    } else {
      cursor.remove();
      if (onDone) onDone();
    }
  };
  step();
}

function showNoPleaPill(text) {
  const sr = gameShell.getBoundingClientRect();
  const cardRect = document.getElementById('proposal-card').getBoundingClientRect();
  dodgeTooltip.textContent = text;
  dodgeTooltip.style.left = `${sr.width * 0.5}px`;
  dodgeTooltip.style.top = `${Math.min(sr.height - 90, cardRect.bottom - sr.top + 14)}px`;
  dodgeTooltip.classList.remove('hidden');
  dodgeTooltip.style.animation = 'none';
  void dodgeTooltip.offsetWidth;
  dodgeTooltip.style.animation = '';
}

// Visible "No" button: 1st press "Are you sure?", 2nd press "Please, please?", 3rd press routes straight to Yes!
function handleNoRedirectsToYes(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  if (state !== 'ending_proposal' || proposalActions.classList.contains('hidden')) return;
  if (noRedirectTimer) return;

  window.magicalAudio.unlock();
  window.magicalAudio.playPlayfulDodge();

  // Gentle shake on "No" while highlighting "Yes, Forever!"
  noBtn.classList.remove('nudge');
  void noBtn.offsetWidth;
  noBtn.classList.add('nudge');
  yesBtn.classList.add('redirect-glow');

  if (tooltipTimer) {
    clearTimeout(tooltipTimer);
    tooltipTimer = null;
  }

  const prompts = Array.isArray(CONFIG.noPrompts) ? CONFIG.noPrompts : ['Are you sure?', 'Please, please?'];
  if (noPressCount < prompts.length) {
    // Keep the sweet plea pill clearly visible until she presses again (or presses Yes!)
    showNoPleaPill(prompts[noPressCount]);
    noPressCount++;
    return;
  }

  // Final press: redirect smoothly straight into the "Yes" celebration & kiss!
  showNoPleaPill(CONFIG.noRedirectMessage);
  noRedirectTimer = setTimeout(() => {
    noRedirectTimer = null;
    acceptProposal();
  }, 1150);
}

noBtn.addEventListener('click', handleNoRedirectsToYes);

// Shared "Yes!" celebration & kiss sequence (triggered by Yes button OR pressing No!)
function acceptProposal() {
  if (state !== 'ending_proposal') return;
  if (noRedirectTimer) {
    clearTimeout(noRedirectTimer);
    noRedirectTimer = null;
  }
  window.magicalAudio.unlock();
  window.magicalAudio.playCelebration();

  state = 'ending_celebrate';
  stateTimer = 0;
  kissProgress = 0;
  kissBurstDone = false;
  typingRunId++;

  dodgeTooltip.classList.add('hidden');
  yesBtn.classList.remove('redirect-glow');
  noBtn.classList.remove('nudge');
  proposalContent.classList.add('hidden');
  celebrationContent.classList.remove('hidden');

  // Warm celebratory sparkles, lanterns & fireworks immediately as Harry rises and walks over to kiss her!
  const midX = GAZEBO_X;
  const midY = GROUND_Y - 125;
  spawnSparkleBurst(midX, midY, 64, '#fff0b3', 260, true);
  spawnConfettiBurst(midX - 100, midY - 40, 38);
  spawnConfettiBurst(midX + 100, midY - 40, 38);

  for (let i = 0; i < 16; i++) {
    spawnSkyLantern(midX + (Math.random() - 0.5) * 420, GROUND_Y - 10 + Math.random() * 110);
  }
  launchFirework(midX - 155, 135, '#ffd872');
  launchFirework(midX + 150, 120, '#ffc2a0');
}

yesBtn.addEventListener('click', acceptProposal);

replayBtn.addEventListener('click', () => {
  window.magicalAudio.unlock();
  window.magicalAudio.playStartChime();
  resetRun();
});

/* ============================================================================
 *  PARTICLES, FIREWORKS, HEARTS, CONFETTI & LANTERNS
 * ============================================================================ */
function spawnSparkleBurst(x, y, count, color = '#ffe596', maxSpeed = 160, includeStars = false) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 24 + Math.random() * maxSpeed;
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      size: 1.8 + Math.random() * 3.8,
      life: 0,
      maxLife: 0.65 + Math.random() * 0.95,
      color,
      star: includeStars && Math.random() > 0.45,
      gravity: 75 + Math.random() * 85,
      drag: 0.96,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function spawnHeartBurst(x, y, count) {
  const palette = ['#ffe8a1', '#f7c45e', '#f5b193', '#fff4cf', '#f29e8a'];
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
    const spd = 55 + Math.random() * 190;
    floatingHearts.push({
      x: x + (Math.random() - 0.5) * 90,
      y: y + (Math.random() - 0.5) * 35,
      vx: Math.cos(ang) * spd * 0.72,
      vy: Math.sin(ang) * spd - 45,
      size: 9 + Math.random() * 17,
      rot: (Math.random() - 0.5) * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 0,
      maxLife: 3.4 + Math.random() * 2.8,
    });
  }
}

function spawnConfettiBurst(x, y, count) {
  const palette = ['#ffd977', '#fff2c2', '#e8a87c', '#f5cad0', '#d9a441', '#c7f0dc'];
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.4;
    const spd = 90 + Math.random() * 280;
    confetti.push({
      x: x + (Math.random() - 0.5) * 140,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 65,
      w: 5 + Math.random() * 7,
      h: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 9,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 0,
      maxLife: 3.2 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function spawnSkyLantern(x, y) {
  skyLanterns.push({
    x,
    y,
    vy: -26 - Math.random() * 26,
    swayAmp: 12 + Math.random() * 20,
    swayPhase: Math.random() * Math.PI * 2,
    scale: 0.65 + Math.random() * 0.55,
    alpha: 0,
    life: 0,
    maxLife: 11 + Math.random() * 6,
  });
}

function launchFirework(x, y, color = '#ffd978') {
  const sparks = [];
  const count = 42;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
    const spd = 45 + Math.random() * 115;
    sparks.push({
      x: 0,
      y: 0,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 1.8 + Math.random() * 2.2,
      trail: [],
    });
  }
  fireworks.push({
    x,
    y,
    color,
    life: 0,
    maxLife: 1.65 + Math.random() * 0.5,
    sparks,
  });
  window.magicalAudio.playSoftFirework();
}

function getBroomTailPos() {
  const hover = player.ridingBroom ? Math.sin(time * 2.5) * 6 : 0;
  const pitch = player.broomPitch * player.facing;
  const localX = -56;
  const localY = -14;
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  return {
    x: player.x + (localX * cos - localY * sin) * player.facing,
    y: player.y + hover + localX * sin + localY * cos,
  };
}

function getBouquetHandPos() {
  const kneelOffset = player.kneelProgress * 12;
  return {
    x: player.x + 48 * player.facing,
    y: player.y - 56 + kneelOffset - player.armPresentProgress * 4,
  };
}

/* ============================================================================
 *  PHYSICS & UPDATE LOOP
 * ============================================================================ */
function updateScarf(dt) {
  let neckX;
  let neckY;
  let speedRatio;

  if (player.ridingBroom) {
    speedRatio = Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED);
    const hover = Math.sin(time * 2.5) * 6;
    neckX = player.x - player.facing * 2;
    neckY = player.y + hover - 54;
  } else {
    speedRatio = Math.min(1, Math.abs(player.vx) / MAX_SPEED);
    const bob = Math.sin(player.runPhase * 2) * (Math.abs(player.vx) > 20 ? 3.2 : 1.0);
    neckX = player.x - player.facing * 4 + clamp(player.vx / MAX_SPEED, -1, 1) * 4;
    neckY = player.y - 62 + bob + player.kneelProgress * 14;
  }

  const nodes = player.scarf;
  nodes[0].x = neckX;
  nodes[0].y = neckY;

  const baseWind = player.ridingBroom ? 42 + Math.abs(player.vx) * 0.95 : 12 + Math.abs(player.vx) * 0.92;
  const wind = -player.facing * baseWind + Math.sin(time * 2.6) * (10 + speedRatio * 20);
  const segLen = 6.2;

  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const vx = (n.x - n.px) * 0.85;
    const vy = (n.y - n.py) * 0.85;
    n.px = n.x;
    n.py = n.y;
    const gust = Math.sin(time * (player.ridingBroom ? 7.5 : 5.8) - i * 0.62) * (14 + speedRatio * 18);
    const droop = player.ridingBroom ? 190 - player.vy * 0.65 : 420 - speedRatio * 185;
    n.x += vx + wind * dt * dt * 18;
    n.y += vy + (droop + gust * 7) * dt * dt;
  }

  // Distance constraint relaxation
  for (let iter = 0; iter < 4; iter++) {
    nodes[0].x = neckX;
    nodes[0].y = neckY;
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = (dist - segLen) / dist;
      b.x -= dx * diff;
      b.y -= dy * diff;
    }
  }
}

function update(dt) {
  time += dt;
  stateTimer += dt;

  // Ambient clouds, mist, stars & shooting stars
  clouds.forEach((c) => {
    c.x -= c.speed * dt;
    if (c.x + c.w < -120) c.x = view.worldW + 220 + Math.random() * 260;
  });

  mistPlumes.forEach((m) => {
    m.x += m.speed * dt;
    if (m.x > WORLD_END_X + 700) m.x = -550;
  });

  if (Math.random() < dt * 0.14 && shootingStars.length < 2) {
    shootingStars.push({
      x: 0.15 + Math.random() * 0.72,
      y: -0.05 + Math.random() * 0.25,
      vx: -0.22 - Math.random() * 0.15,
      vy: 0.09 + Math.random() * 0.08,
      life: 0,
      maxLife: 1.0 + Math.random() * 0.55,
    });
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const s = shootingStars[i];
    s.life += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.life >= s.maxLife) shootingStars.splice(i, 1);
  }

  // Bob stepping stones & flowers & gazebo lanterns
  steppingStones.forEach((st) => {
    st.y = st.baseY + Math.sin(time * 1.9 + st.phase) * 7.5;
  });
  flowers.forEach((f) => {
    f.y = f.baseY + Math.sin(time * 2.4 + f.phase) * 8.5;
  });
  gazeboLanterns.forEach((gl) => {
    gl.y = gl.baseY + Math.sin(time * 1.55 + gl.phase) * 6.5;
  });
  glowingVines.forEach((v) => {
    const force = -v.sway * 18 - v.rustleVel * 5;
    v.rustleVel += force * dt;
    v.sway += v.rustleVel * dt;
  });

  // Character blinking
  player.blinkTimer -= dt;
  if (player.blinkTimer <= 0) {
    player.isBlinking = !player.isBlinking;
    player.blinkTimer = player.isBlinking ? 0.13 : 2.5 + Math.random() * 3.0;
  }
  partner.blinkTimer -= dt;
  if (partner.blinkTimer <= 0) {
    partner.isBlinking = !partner.isBlinking;
    partner.blinkTimer = partner.isBlinking ? 0.13 : 2.8 + Math.random() * 3.2;
  }

  // Whisper toast timeout
  if (whisperTimer > 0) {
    whisperTimer -= dt;
    if (whisperTimer <= 0) whisperToast.classList.add('hidden');
  }

  // State machine updates
  if (state === 'title') {
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.ridingBroom = true;
    player.broomPitch = lerp(player.broomPitch, Math.sin(time * 1.4) * 0.04, dt * 4);
    player.y = TITLE_HOVER_Y;
    // Frame Hogwarts, moon, ancient willow, warm lantern, and hovering Harry on his broomstick!
    camera.targetX = player.x - view.worldW * 0.34;
    camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 4));
  } else if (state === 'playing') {
    updateGameplay(dt);
  } else if (state === 'ending_walk') {
    updateEndingWalk(dt);
  } else if (state === 'ending_swirl') {
    updateEndingSwirl(dt);
  } else if (state === 'ending_bouquet') {
    updateEndingBouquet(dt);
  } else if (state === 'ending_proposal') {
    ambientWarmth = lerp(ambientWarmth, 0.78, dt * 0.9);
    player.kneelProgress = lerp(player.kneelProgress, 1, dt * 2.5);
    player.armPresentProgress = lerp(player.armPresentProgress, 1, dt * 2.5);
    player.smileProgress = lerp(player.smileProgress, 1, dt * 2.5);
    partner.surpriseProgress = lerp(partner.surpriseProgress, 1, dt * 2.5);
    bouquetWorldPos = getBouquetHandPos();
    camera.targetX = GAZEBO_X - view.worldW * 0.5;
    camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 2.5));

    // Soft gentle golden fireworks now and then
    if (Math.random() < dt * 0.32 && fireworks.length < 3) {
      launchFirework(
        GAZEBO_X + (Math.random() - 0.5) * 440,
        90 + Math.random() * 140,
        Math.random() > 0.5 ? '#ffd977' : '#ffcab0'
      );
    }
  } else if (state === 'ending_celebrate') {
    ambientWarmth = lerp(ambientWarmth, 1.0, dt * 1.1);
    celebrationGlow = lerp(celebrationGlow, 1.0, dt * 1.4);
    // 1. Harry rises smoothly from his knee, sets the glowing bouquet beside them, and walks over to her!
    player.kneelProgress = lerp(player.kneelProgress, 0, dt * 3.0);
    player.armPresentProgress = lerp(player.armPresentProgress, 0, dt * 2.8);
    player.smileProgress = lerp(player.smileProgress, 1, dt * 2.8);
    partner.joyProgress = lerp(partner.joyProgress, 1, dt * 2.4);

    const harryTargetX = GAZEBO_X - 18;
    const partnerTargetX = GAZEBO_X + 18;
    const dxH = harryTargetX - player.x;
    player.x = lerp(player.x, harryTargetX, dt * 2.1);
    partner.x = lerp(partner.x, partnerTargetX, dt * 1.8);
    player.vx = Math.abs(dxH) > 4 ? clamp(dxH * 2.1, -120, 120) : 0;
    if (Math.abs(player.vx) > 6) player.runPhase += dt * (Math.abs(player.vx) / 22);

    // Rest the radiant enchanted bouquet gently beside them glowing softly on the left side of the dais
    bouquetWorldPos.x = lerp(bouquetWorldPos.x, GAZEBO_X - 88, dt * 2.2);
    bouquetWorldPos.y = lerp(bouquetWorldPos.y, GROUND_Y - 38 + Math.sin(time * 2.4) * 2.5, dt * 2.2);

    // 2. Once close, both lean tenderly together for a sweet storybook kiss!
    const distBetween = Math.abs(partner.x - player.x);
    if (stateTimer > 1.0 && distBetween < 46) {
      kissProgress = lerp(kissProgress, 1, Math.min(1, dt * 2.5));
      if (kissProgress > 0.84 && !kissBurstDone) {
        kissBurstDone = true;
        // Radiant heart fountain & warm rose-gold sparkles blooming right from their kiss!
        const kx = (player.x + partner.x) * 0.5;
        const ky = GROUND_Y - 94;
        spawnHeartBurst(kx, ky, 32);
        spawnSparkleBurst(kx, ky, 55, '#ffe7a8', 190, true);
        spawnSparkleBurst(kx, ky, 32, '#f8b9a6', 140, false);
        launchFirework(GAZEBO_X, 95, '#fff0b8');
      }
    }

    camera.targetX = GAZEBO_X - view.worldW * 0.5;
    camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 2.4));

    if (Math.random() < dt * 0.9 && fireworks.length < 5) {
      const palette = ['#ffe391', '#ffd0a6', '#fff6cc', '#f7b2a8'];
      launchFirework(
        GAZEBO_X + (Math.random() - 0.5) * 380,
        65 + Math.random() * 145,
        palette[Math.floor(Math.random() * palette.length)]
      );
    }
    if (Math.random() < dt * 1.75 && skyLanterns.length < 34) {
      spawnSkyLantern(GAZEBO_X + (Math.random() - 0.5) * Math.max(380, view.worldW * 0.9), view.bottomY + 12);
    }
    if (Math.random() < dt * (kissProgress > 0.7 ? 5.2 : 3.0) && floatingHearts.length < 70) {
      spawnHeartBurst(GAZEBO_X + (Math.random() - 0.5) * (kissProgress > 0.7 ? 75 : 170), GROUND_Y - 92, 1);
    }
  }

  // Update Harry's flowing scarf and golden broomstick stardust trail
  updateScarf(dt);
  if (player.ridingBroom) {
    const tail = getBroomTailPos();
    player.broomTrail.push({ x: tail.x, y: tail.y, life: 0 });
    if (player.broomTrail.length > 34) player.broomTrail.shift();
    const speedMag = Math.hypot(player.vx, player.vy);
    if (Math.random() < dt * (16 + speedMag * 0.14)) {
      particles.push({
        x: tail.x + (Math.random() - 0.5) * 10,
        y: tail.y + (Math.random() - 0.5) * 12,
        vx: -player.facing * (20 + Math.random() * 28) - player.vx * 0.2,
        vy: (Math.random() - 0.5) * 26,
        size: 1.4 + Math.random() * 2.5,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.46,
        color: Math.random() > 0.35 ? '#ffe79c' : '#fff8e0',
        star: Math.random() > 0.65,
        gravity: 10,
        drag: 0.96,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  for (let i = player.broomTrail.length - 1; i >= 0; i--) {
    player.broomTrail[i].life += dt;
    if (player.broomTrail[i].life > 0.58) player.broomTrail.splice(i, 1);
  }

  // Update flying flowers racing to the HUD bouquet counter (shell-relative coords!)
  for (let i = flyingFlowers.length - 1; i >= 0; i--) {
    const ff = flyingFlowers[i];
    ff.t += dt / ff.duration;
    const sc = getShellRelativeCenter(bouquetPill, 0.35, 0.5);
    ff.endX = sc.x;
    ff.endY = sc.y;
    const p = easeInOutCubic(ff.t);
    const inv = 1 - p;
    ff.x = inv * inv * ff.startX + 2 * inv * p * ff.ctrlX + p * p * ff.endX;
    ff.y = inv * inv * ff.startY + 2 * inv * p * ff.ctrlY + p * p * ff.endY;

    if (Math.random() < 0.75) {
      const wp = screenToWorld(ff.x, ff.y);
      particles.push({
        x: wp.x,
        y: wp.y,
        vx: (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 28,
        size: 1.5 + Math.random() * 2.0,
        life: 0,
        maxLife: 0.38,
        color: '#ffe9a8',
        star: false,
        gravity: 0,
        drag: 0.95,
        phase: 0,
      });
    }

    if (ff.t >= 1) {
      flyingFlowers.splice(i, 1);
      pulseCounter(collectedCount >= TOTAL_FLOWERS);
      if (waitingForFinalFlight && flyingFlowers.length === 0) {
        startEndingSequence();
      }
    }
  }

  // Update ambient fireflies (they swirl gracefully around the couple during the ending!)
  const inEnding = state !== 'title' && state !== 'playing';
  fireflies.forEach((f, idx) => {
    f.phase += dt * f.speed;
    if (inEnding && idx < 38) {
      f.swirlAngle += dt * (0.45 + (idx % 4) * 0.14);
      const tx = GAZEBO_X + Math.cos(f.swirlAngle) * f.swirlRadius;
      const ty = GROUND_Y + f.swirlY + Math.sin(f.swirlAngle * 2.0) * 32;
      f.x = lerp(f.x, tx, Math.min(1, dt * 1.4));
      f.y = lerp(f.y, ty, Math.min(1, dt * 1.4));
    } else {
      f.x += f.vx * dt + Math.sin(f.phase * 0.7) * 9 * dt;
      f.y += f.vy * dt + Math.cos(f.phase * 0.9) * 8 * dt;
      if (f.y < 140) f.vy = Math.abs(f.vy);
      if (f.y > GROUND_Y - 14) f.vy = -Math.abs(f.vy);
      if (f.x < -250) f.x = WORLD_END_X + 250;
      if (f.x > WORLD_END_X + 350) f.x = -180;
    }
  });

  // Update sparkle particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.vx *= Math.pow(p.drag, dt * 60);
    p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  // Update floating golden hearts
  for (let i = floatingHearts.length - 1; i >= 0; i--) {
    const h = floatingHearts[i];
    h.life += dt;
    if (h.life >= h.maxLife) {
      floatingHearts.splice(i, 1);
      continue;
    }
    h.vx *= Math.pow(0.97, dt * 60);
    h.vy -= 14 * dt; // Gently rise!
    h.x += h.vx * dt + Math.sin(time * 2.5 + h.swayPhase) * 18 * dt;
    h.y += h.vy * dt;
  }

  // Update magical confetti
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.life += dt;
    if (c.life >= c.maxLife) {
      confetti.splice(i, 1);
      continue;
    }
    c.vx *= Math.pow(0.965, dt * 60);
    c.vy += 120 * dt;
    c.x += c.vx * dt + Math.sin(time * 4.5 + c.phase) * 28 * dt;
    c.y += c.vy * dt;
    c.rot += c.vRot * dt;
  }

  // Update rising sky lanterns
  for (let i = skyLanterns.length - 1; i >= 0; i--) {
    const sl = skyLanterns[i];
    sl.life += dt;
    sl.alpha = Math.min(1, sl.life / 1.4) * (1 - clamp((sl.life - (sl.maxLife - 2.5)) / 2.5, 0, 1));
    sl.y += sl.vy * dt;
    sl.x += Math.sin(time * 0.9 + sl.swayPhase) * sl.swayAmp * dt;
    if (sl.life >= sl.maxLife || sl.y < view.topOffset - 90) {
      skyLanterns.splice(i, 1);
    }
  }

  // Update fireworks
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.life += dt;
    if (fw.life >= fw.maxLife) {
      fireworks.splice(i, 1);
      continue;
    }
    fw.sparks.forEach((sp) => {
      sp.trail.push({ x: sp.x, y: sp.y });
      if (sp.trail.length > 6) sp.trail.shift();
      sp.vx *= Math.pow(0.965, dt * 60);
      sp.vy = sp.vy * Math.pow(0.965, dt * 60) + 46 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
    });
  }
}

function updateGameplay(dt) {
  player.ridingBroom = true;
  const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const moveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (moveX !== 0 || moveY !== 0) {
    if (!input.hasMoved) {
      input.hasMoved = true;
      setTimeout(() => controlHint.classList.add('fade-out'), 1200);
    }
  }

  // Smooth broomstick acceleration & airy inertial glide
  if (moveX !== 0) {
    player.facing = moveX;
    player.vx += moveX * FLY_ACCEL * dt;
    player.vx = clamp(player.vx, -MAX_SPEED, MAX_SPEED);
  } else {
    player.vx *= Math.exp(-FLY_DRAG * dt);
    if (Math.abs(player.vx) < 2) player.vx = 0;
  }

  if (moveY !== 0) {
    player.vy += moveY * FLY_ACCEL * dt;
    player.vy = clamp(player.vy, -FLY_SPEED_Y, FLY_SPEED_Y);
  } else {
    player.vy *= Math.exp(-FLY_DRAG * dt);
    if (Math.abs(player.vy) < 2) player.vy = 0;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep broomstick flight gently inside the moonlit courtyard & sky bounds
  player.x = clamp(player.x, 90, GAZEBO_X - 185);
  player.y = clamp(player.y, FLY_MIN_Y, FLY_MAX_Y);
  if (player.y === FLY_MIN_Y && player.vy < 0) player.vy = 0;
  if (player.y === FLY_MAX_Y && player.vy > 0) player.vy = 0;
  player.onGround = player.y >= FLY_MAX_Y - 1;

  // Smooth aerodynamic pitch tilt as Harry climbs, dives, and zooms!
  const targetPitch =
    clamp(player.vy / FLY_SPEED_Y, -1, 1) * 0.24 * player.facing +
    clamp(player.vx / MAX_SPEED, -1, 1) * 0.06;
  player.broomPitch = lerp(player.broomPitch, targetPitch, Math.min(1, dt * 8));

  // If Harry approaches the gazebo before collecting every flower, whisper softly!
  if (player.x >= GAZEBO_X - 205 && collectedCount < TOTAL_FLOWERS && whisperTimer <= 0) {
    const remaining = TOTAL_FLOWERS - collectedCount;
    showWhisper(
      remaining === 1
        ? 'One glowing blossom still waits behind you...'
        : `${remaining} glowing blossoms still wait along the path...`,
      3.6
    );
  }

  // Gentle glowing vine rustle if Harry swoops low through them!
  for (const v of glowingVines) {
    if (Math.abs(player.x - v.x) < v.w * 0.45 && player.y > GROUND_Y - v.h - 24) {
      if (Math.abs(player.vx) > 25 && Math.abs(v.rustleVel) < 4) {
        v.rustleVel = Math.sign(player.vx) * 9.5;
        spawnSparkleBurst(v.x, GROUND_Y - 18, 8, '#a6f0bf', 75);
        window.magicalAudio.playVineRustle();
      }
    }
  }

  // Generous joyous aerial blossom collection radius
  for (const f of flowers) {
    if (f.collected) continue;
    const dx = player.x - f.x;
    const dy = player.y - 34 - f.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 68) {
      collectFlower(f);
    }
  }

  // Smooth camera leading ahead in the movement direction
  const lead = player.facing * Math.min(115, view.worldW * 0.14);
  camera.targetX = clamp(player.x + lead - view.worldW * 0.46, -120, GAZEBO_X - view.worldW * 0.52);
  camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 4.2));
}

function collectFlower(f) {
  f.collected = true;
  window.magicalAudio.playFlowerCollect(collectedCount);
  collectedCount++;
  flowerCountEl.textContent = `${collectedCount} / ${TOTAL_FLOWERS}`;

  // Burst of golden sparkles + soft petal shimmer
  spawnSparkleBurst(f.x, f.y, 26, '#ffe79e', 175, true);
  spawnSparkleBurst(f.x, f.y, 12, '#ffcaa6', 110, false);

  // Flying flower curved Bézier flight toward the top-left HUD Bouquet Counter
  const start = worldToScreen(f.x, f.y);
  const sc = getShellRelativeCenter(bouquetPill, 0.35, 0.5);
  const endX = sc.x;
  const endY = sc.y;
  flyingFlowers.push({
    type: f.type,
    startX: start.x,
    startY: start.y,
    ctrlX: (start.x + endX) * 0.5 + (Math.random() > 0.5 ? 90 : -70),
    ctrlY: Math.min(start.y, endY) - 110 - Math.random() * 55,
    endX,
    endY,
    x: start.x,
    y: start.y,
    t: 0,
    duration: 0.78,
  });

  // Trigger the romantic ending sequence once the final flower arrives!
  if (collectedCount >= TOTAL_FLOWERS) {
    waitingForFinalFlight = true;
  }
}

function updateEndingWalk(dt) {
  ambientWarmth = lerp(ambientWarmth, 0.28, dt * 0.6);
  const stopX = GAZEBO_X - 72;
  const targetY = GROUND_Y - 12;

  player.facing = 1;
  const dx = stopX - player.x;
  const dy = targetY - player.y;

  if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
    // Gracefully swoop down from the starry sky toward the moonlit gazebo!
    const dist = Math.hypot(dx, dy);
    const spd = clamp(dist * 1.45, 72, 185);
    player.vx = (dx / dist) * spd;
    player.vy = (dy / dist) * spd;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (player.ridingBroom) {
      player.broomPitch = lerp(player.broomPitch, clamp(player.vy / 220, -0.22, 0.22), dt * 6);
    } else {
      player.runPhase += dt * (Math.abs(player.vx) / 32);
    }
    if (Math.abs(dx) < 88 && player.ridingBroom) {
      // Softly dismount and rest the Nimbus against the left gazebo pillar!
      player.ridingBroom = false;
      player.broomParked = true;
      player.broomPitch = 0;
      spawnSparkleBurst(GAZEBO_X - 142, GROUND_Y - 56, 16, '#ffe59c', 95, true);
    }
  } else {
    player.x = stopX;
    player.y = targetY;
    player.vx = 0;
    player.vy = 0;
    player.ridingBroom = false;
    player.broomParked = true;
    player.broomPitch = 0;
    if (stateTimer > 1.2) {
      launchBouquetSwirl();
    }
  }

  camera.targetX = GAZEBO_X - view.worldW * 0.5;
  camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 2.1));
}

function updateEndingSwirl(dt) {
  ambientWarmth = lerp(ambientWarmth, 0.52, dt * 0.7);
  camera.targetX = GAZEBO_X - view.worldW * 0.5;
  camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 2.5));

  const duration = 3.2;
  let allDone = true;

  for (const sf of swirlFlowers) {
    const localT = clamp((stateTimer - sf.delay) / (duration - 0.8), 0, 1);
    if (localT < 1) allDone = false;

    if (localT > 0) {
      const p = easeInOutCubic(localT);
      const angle = sf.angleOffset + localT * Math.PI * 4.5;
      const r = lerp(sf.radiusStart, 6, Math.pow(localT, 1.35));
      const helixX = sf.centerX + Math.cos(angle) * r;
      const helixY = sf.centerY + Math.sin(angle) * r * 0.45 + sf.heightOffset * (1 - localT);
      // Smooth launch from HUD counter into the swirling helix
      const launchP = easeOutCubic(clamp(localT * 3.0, 0, 1));
      sf.x = lerp(sf.originX, helixX, launchP);
      sf.y = lerp(sf.originY, helixY, launchP);
      sf.trail.push({ x: sf.x, y: sf.y });
      if (sf.trail.length > 14) sf.trail.shift();

      if (Math.random() < 0.32) {
        particles.push({
          x: sf.x,
          y: sf.y,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 26,
          size: 1.5 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.48,
          color: '#ffe89e',
          star: Math.random() > 0.65,
          gravity: 0,
          drag: 0.94,
          phase: 0,
        });
      }
      void p;
    }
  }

  // Girlfriend watches the magic unfold with growing wonder
  if (stateTimer > 1.2) {
    partner.surpriseProgress = lerp(partner.surpriseProgress, 0.55, dt * 1.8);
  }

  if (allDone && stateTimer >= duration) {
    swirlFlowers = [];
    formBouquet();
  }
}

function updateEndingBouquet(dt) {
  ambientWarmth = lerp(ambientWarmth, 0.72, dt * 0.8);
  bouquetRevealProgress = Math.min(1, stateTimer / 0.85);
  bouquetScale = easeOutBack(bouquetRevealProgress);
  camera.targetX = GAZEBO_X - view.worldW * 0.5;
  camera.x = lerp(camera.x, camera.targetX, Math.min(1, dt * 2.4));

  // Harry steps gracefully and kneels onto one knee, extending the glowing bouquet
  if (stateTimer > 0.85) {
    player.x = lerp(player.x, GAZEBO_X - 60, dt * 1.6);
    player.kneelProgress = lerp(player.kneelProgress, 1, dt * 1.9);
    player.armPresentProgress = lerp(player.armPresentProgress, 1, dt * 2.1);
    player.smileProgress = lerp(player.smileProgress, 1, dt * 1.8);
    partner.surpriseProgress = lerp(partner.surpriseProgress, 1, dt * 1.8);

    const hand = getBouquetHandPos();
    bouquetWorldPos.x = lerp(bouquetWorldPos.x, hand.x, dt * 3.8);
    bouquetWorldPos.y = lerp(bouquetWorldPos.y, hand.y, dt * 3.8);
  } else {
    bouquetWorldPos.y = GROUND_Y - 122 + Math.sin(time * 3) * 4;
  }

  if (Math.random() < dt * 0.55 && fireworks.length < 3) {
    launchFirework(
      GAZEBO_X + (Math.random() - 0.5) * 380,
      95 + Math.random() * 130,
      Math.random() > 0.5 ? '#ffd872' : '#ffc8a8'
    );
  }

  if (stateTimer > 3.15) {
    revealProposalCard();
  }
}

/* ============================================================================
 *  RENDERING — SKY, MOON, HOGWARTS, WILLOWS, GAZEBO, CHARACTERS & VFX
 * ============================================================================ */
function render() {
  ctx.save();
  ctx.scale(view.dpr * view.scale, view.dpr * view.scale);
  ctx.translate(0, -view.topOffset);

  drawSkyAndStars();
  drawMoonAndClouds();
  drawHogwartsBackdrop();
  drawBlackLakeReflection();
  drawDistantForest();
  drawDriftingMist(0.45);

  // World-space layers
  ctx.save();
  ctx.translate(-camera.x, 0);

  drawWillowLayer();
  drawArchways();
  drawDriftingMist(0.8);
  drawGazeboBackground();
  drawCobblestonePath();
  drawLanterns();
  drawSteppingStones();
  drawGlowingVines();
  drawFlowers();

  // Characters & Bouquet
  drawPartner();
  drawHarry();
  if (state === 'ending_bouquet' || state === 'ending_proposal' || state === 'ending_celebrate') {
    drawEnchantedBouquet(bouquetWorldPos.x, bouquetWorldPos.y, bouquetScale);
  }
  if (state === 'ending_swirl') {
    drawSwirlFlowers();
  }

  drawGazeboForegroundLanterns();
  drawBroomTrail();
  drawParticlesAndFX();
  drawFireflies();

  ctx.restore();

  // Screen-space flying flowers soaring toward the HUD bouquet counter
  drawFlyingFlowersScreenSpace();

  // Atmospheric vignette & subtle warm golden kiss of light
  drawCinematicLighting();

  ctx.restore();
}

function drawSkyAndStars() {
  const topY = view.topOffset - 20;
  const botY = WORLD_H + 10;
  const skyGrad = ctx.createLinearGradient(0, topY, 0, GROUND_Y);

  // Shift subtly warmer during the romantic proposal climax!
  const w = ambientWarmth;
  skyGrad.addColorStop(0, mixHex('#050914', '#0d1024', w * 0.6));
  skyGrad.addColorStop(0.42, mixHex('#0b172c', '#182138', w * 0.7));
  skyGrad.addColorStop(0.76, mixHex('#112932', '#26343e', w * 0.85));
  skyGrad.addColorStop(1, mixHex('#1a3d39', '#4f4332', w * 0.62));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-10, topY, view.worldW + 20, botY - topY);

  // Warm ambient glow behind the gazebo at climax
  if (w > 0.02) {
    const gx = GAZEBO_X - camera.x;
    const gRad = ctx.createRadialGradient(gx, GROUND_Y - 110, 20, gx, GROUND_Y - 110, 480);
    gRad.addColorStop(0, `rgba(255, 202, 108, ${0.24 * w + celebrationGlow * 0.16})`);
    gRad.addColorStop(0.55, `rgba(240, 160, 88, ${0.1 * w})`);
    gRad.addColorStop(1, 'rgba(240, 160, 88, 0)');
    ctx.fillStyle = gRad;
    ctx.fillRect(-10, topY, view.worldW + 20, botY - topY);
  }

  // Stars with delicate twinkling & 4-point glints
  for (const s of stars) {
    const sx = ((s.x * view.worldW * 1.45 - camera.x * 0.03) % (view.worldW * 1.45) + view.worldW * 1.45) % (view.worldW * 1.45) - view.worldW * 0.2;
    const sy = s.y * (GROUND_Y * 0.82);
    if (sy < view.topOffset - 10 || sy > GROUND_Y * 0.72) continue;

    const twinkle = 0.48 + 0.52 * Math.sin(time * s.speed + s.phase);
    ctx.save();
    ctx.globalAlpha = twinkle * 0.92;
    ctx.fillStyle = s.color;
    if (s.sparkle && twinkle > 0.78) {
      drawFourPointStar(ctx, sx, sy, s.r * 2.5);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Shooting stars / faint Lumos streaks across the upper sky
  for (const sh of shootingStars) {
    const sx = sh.x * view.worldW;
    const sy = sh.y * GROUND_Y;
    const p = sh.life / sh.maxLife;
    const alpha = Math.sin(p * Math.PI) * 0.85;
    const grad = ctx.createLinearGradient(sx, sy, sx - sh.vx * 260, sy - sh.vy * 260);
    grad.addColorStop(0, `rgba(255, 246, 210, ${alpha})`);
    grad.addColorStop(0.3, `rgba(255, 222, 145, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 222, 145, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - sh.vx * 260, sy - sh.vy * 260);
    ctx.stroke();
  }
}

function drawMoonAndClouds() {
  // Position moon majestically: right-of-center & clear of towers during play, framed cleanly behind finale
  const gazeboMoonRatio = 0.5;
  const playMoonX = view.worldW * 0.78 - camera.x * 0.02;
  const moonX = lerp(playMoonX, view.worldW * gazeboMoonRatio, clamp(ambientWarmth * 1.15, 0, 1));
  const moonY = Math.max(view.topOffset + 108, 124);
  const moonR = Math.min(72, Math.max(52, view.worldW * 0.056));

  // Outer celestial halo
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 4.4);
  halo.addColorStop(0, 'rgba(255, 244, 205, 0.3)');
  halo.addColorStop(0.28, 'rgba(202, 224, 238, 0.15)');
  halo.addColorStop(0.68, 'rgba(130, 175, 200, 0.045)');
  halo.addColorStop(1, 'rgba(130, 175, 200, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Moon disc with painterly gradient & subtle maria craters
  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.clip();

  const discGrad = ctx.createRadialGradient(
    moonX - moonR * 0.28,
    moonY - moonR * 0.28,
    moonR * 0.1,
    moonX,
    moonY,
    moonR * 1.05
  );
  discGrad.addColorStop(0, '#fffdf4');
  discGrad.addColorStop(0.65, '#f4ebd0');
  discGrad.addColorStop(1, '#cad4d8');
  ctx.fillStyle = discGrad;
  ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);

  // Delicate lunar maria shading
  ctx.fillStyle = 'rgba(148, 164, 178, 0.16)';
  [
    [-0.25, -0.1, 0.26, 0.2, 0.3],
    [0.24, 0.12, 0.22, 0.16, -0.4],
    [0.05, -0.32, 0.14, 0.11, 0.2],
    [-0.12, 0.32, 0.18, 0.12, -0.2],
  ].forEach(([ox, oy, rx, ry, rot]) => {
    ctx.beginPath();
    ctx.ellipse(moonX + ox * moonR, moonY + oy * moonR, rx * moonR, ry * moonR, rot, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Soft feathered wispy night clouds (zero hard oval edges!)
  for (const c of clouds) {
    const cg = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.w * 0.56);
    cg.addColorStop(0, `rgba(176, 206, 224, ${c.alpha * 1.1})`);
    cg.addColorStop(0.45, `rgba(140, 176, 198, ${c.alpha * 0.52})`);
    cg.addColorStop(1, 'rgba(120, 160, 185, 0)');
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, (c.h / c.w) * 1.55);
    ctx.translate(-c.x, -c.y);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.w * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHogwartsBackdrop() {
  // Distant mountain range silhouette
  ctx.save();
  const ridgeShift = -camera.x * 0.04;
  ctx.fillStyle = '#0e1f2c';
  ctx.beginPath();
  ctx.moveTo(-20, GROUND_Y);
  for (let x = -20; x <= view.worldW + 40; x += 40) {
    const wx = x - ridgeShift;
    const h =
      390 +
      Math.sin(wx * 0.0042) * 58 +
      Math.sin(wx * 0.0095 + 1.2) * 28 +
      Math.cos(wx * 0.0021) * 32;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(view.worldW + 40, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Hogwarts Castle positioned to sit heroically on the skyline AND directly above the gazebo in finale!
  const castlePlayX = view.worldW * 0.58 - camera.x * 0.075;
  const castleFinaleX = view.worldW * 0.5;
  const castleX = lerp(castlePlayX, castleFinaleX, clamp(ambientWarmth * 1.15, 0, 1));
  const baseY = 445;

  drawCastleSilhouette(castleX, baseY, 1.0);
  ctx.restore();
}

function drawCastleSilhouette(cx, baseY, s) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);

  const rockColor = '#0c1926';
  const castleColor = '#101f2f';
  const edgeRim = 'rgba(182, 214, 232, 0.16)';

  // Cliff foundation descending into the lake
  ctx.fillStyle = rockColor;
  ctx.beginPath();
  ctx.moveTo(-240, 28);
  ctx.bezierCurveTo(-195, -8, -155, -24, -125, -18);
  ctx.lineTo(135, -18);
  ctx.bezierCurveTo(185, -18, 225, 0, 265, 28);
  ctx.closePath();
  ctx.fill();

  // Long stone viaduct arches approaching from left
  ctx.fillStyle = '#0d1b29';
  ctx.fillRect(-355, -36, 235, 16);
  for (let i = 0; i < 6; i++) {
    const px = -345 + i * 38;
    ctx.beginPath();
    ctx.moveTo(px, -22);
    ctx.lineTo(px + 9, -22);
    ctx.lineTo(px + 11, 28);
    ctx.lineTo(px - 2, 28);
    ctx.closePath();
    ctx.fill();
  }

  // Helper to draw sleek pointed gothic turrets
  const drawTower = (x, w, h, roofH, hasLanternRing = false) => {
    ctx.fillStyle = castleColor;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, -16);
    ctx.lineTo(x - w / 2, -16 - h);
    ctx.lineTo(x + w / 2, -16 - h);
    ctx.lineTo(x + w / 2, -16);
    ctx.closePath();
    ctx.fill();

    // Subtle moonlight rim on right/top side
    ctx.strokeStyle = edgeRim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, -16);
    ctx.lineTo(x + w / 2, -16 - h);
    ctx.stroke();

    // Pointed conical slate roof with slight concave curve
    ctx.fillStyle = '#0a1420';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.62, -16 - h);
    ctx.quadraticCurveTo(x - w * 0.14, -16 - h - roofH * 0.52, x, -16 - h - roofH);
    ctx.quadraticCurveTo(x + w * 0.14, -16 - h - roofH * 0.52, x + w * 0.62, -16 - h);
    ctx.closePath();
    ctx.fill();

    // Tiny finial spire
    ctx.strokeStyle = '#182b3e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, -16 - h - roofH);
    ctx.lineTo(x, -16 - h - roofH - 12);
    ctx.stroke();

    if (hasLanternRing) {
      ctx.fillStyle = 'rgba(255, 214, 118, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x, -16 - h + 6, w * 0.42, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Great Hall base body & pitched roof
  ctx.fillStyle = castleColor;
  ctx.beginPath();
  ctx.moveTo(-132, -16);
  ctx.lineTo(-132, -78);
  ctx.lineTo(-65, -78);
  ctx.lineTo(-65, -104);
  ctx.lineTo(-20, -104);
  ctx.lineTo(-20, -82);
  ctx.lineTo(75, -82);
  ctx.lineTo(136, -68);
  ctx.lineTo(136, -16);
  ctx.closePath();
  ctx.fill();

  // Great Hall peaked roof
  ctx.fillStyle = '#0a1420';
  ctx.beginPath();
  ctx.moveTo(-136, -78);
  ctx.lineTo(-102, -102);
  ctx.lineTo(-62, -78);
  ctx.closePath();
  ctx.fill();

  // Iconic staggered gothic towers
  drawTower(-122, 20, 92, 46);
  drawTower(-86, 26, 122, 54);
  drawTower(-44, 34, 152, 68);
  drawTower(-4, 42, 186, 86, true); // Central Grand Keep
  drawTower(42, 24, 142, 60);
  drawTower(78, 30, 178, 72, true); // Tall Astronomy Tower
  drawTower(112, 22, 108, 48);
  drawTower(142, 18, 74, 38);

  // Tiny warm flickering candlelit Hogwarts windows
  const winCoords = [
    [-116, -64], [-102, -52], [-94, -52], [-86, -52], [-76, -52],
    [-86, -98], [-86, -118],
    [-52, -110], [-44, -135], [-36, -110], [-44, -84],
    [-12, -148], [-4, -172], [4, -148], [-10, -120], [4, -120], [-3, -92], [-10, -64], [5, -64],
    [42, -118], [42, -92],
    [73, -142], [83, -142], [78, -116], [78, -86], [78, -60],
    [112, -96], [112, -72], [142, -62], [28, -56], [56, -56], [96, -48],
  ];

  winCoords.forEach(([wx, wy], i) => {
    const flicker = 0.65 + 0.35 * Math.sin(time * (2.2 + (i % 5) * 0.45) + i * 1.9);
    const glow = ctx.createRadialGradient(wx, wy, 0.5, wx, wy, 9.5);
    glow.addColorStop(0, `rgba(255, 226, 138, ${0.8 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 190, 88, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(wx, wy, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 236, 165, ${0.95 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 1.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Great Hall tall arched windows glow row
  for (let i = 0; i < 4; i++) {
    const wx = -124 + i * 14;
    const wy = -48;
    const flicker = 0.72 + 0.28 * Math.sin(time * 2.5 + i);
    const halo = ctx.createRadialGradient(wx, wy, 1, wx, wy, 12);
    halo.addColorStop(0, `rgba(255, 212, 118, ${0.62 * flicker})`);
    halo.addColorStop(1, 'rgba(255, 180, 72, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(wx, wy, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 228, 148, ${0.9 * flicker})`;
    drawRoundedPath(ctx, wx - 2.3, wy - 7, 4.6, 13, 2.3);
    ctx.fill();
  }

  ctx.restore();
}

function drawBlackLakeReflection() {
  const lakeTop = 445;
  const lakeH = 58;
  const lakeGrad = ctx.createLinearGradient(0, lakeTop, 0, lakeTop + lakeH);
  lakeGrad.addColorStop(0, 'rgba(13, 30, 42, 0.85)');
  lakeGrad.addColorStop(1, 'rgba(9, 22, 29, 0.92)');
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(-10, lakeTop, view.worldW + 20, lakeH);

  // Shimmering moonlight & warm castle reflections dancing on the lake
  const moonX = lerp(
    view.worldW * 0.74 - camera.x * 0.025,
    view.worldW * 0.5,
    clamp(ambientWarmth * 1.15, 0, 1)
  );
  for (let i = 0; i < 14; i++) {
    const ry = lakeTop + 5 + i * 3.8;
    const width = 38 + Math.sin(time * 1.8 + i * 1.1) * 26 + i * 4.5;
    const alpha = (1 - i / 16) * (0.16 + 0.06 * Math.sin(time * 2.4 + i));
    ctx.fillStyle = `rgba(245, 232, 188, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(moonX + Math.sin(time * 1.2 + i) * 8, ry, width, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDistantForest() {
  const shift = -camera.x * 0.19;
  const baseY = GROUND_Y + 6;
  ctx.save();
  ctx.translate(shift, 0);

  for (const t of backgroundTrees) {
    const sx = t.x + shift;
    if (sx < -160 || sx > view.worldW + 160) continue;

    ctx.fillStyle = t.shade > 0.5 ? '#0c2123' : '#091a1d';
    if (t.type === 'pine') {
      // Soft layered pine silhouette (smooth curved tiers, never rigid triangles)
      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - t.h * (0.28 + tier * 0.24);
        const tw = t.w * (1.0 - tier * 0.24);
        const th = t.h * 0.42;
        ctx.beginPath();
        ctx.moveTo(t.x, ty - th);
        ctx.quadraticCurveTo(t.x + tw * 0.35, ty - th * 0.2, t.x + tw * 0.55, ty);
        ctx.quadraticCurveTo(t.x, ty + 8, t.x - tw * 0.55, ty);
        ctx.quadraticCurveTo(t.x - tw * 0.35, ty - th * 0.2, t.x, ty - th);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(t.x - 4, baseY - t.h * 0.3, 8, t.h * 0.32);
    } else {
      ctx.fillRect(t.x - 5, baseY - t.h * 0.55, 10, t.h * 0.56);
      ctx.beginPath();
      ctx.ellipse(t.x, baseY - t.h * 0.62, t.w * 0.56, t.h * 0.32, 0, 0, Math.PI * 2);
      ctx.ellipse(t.x - t.w * 0.26, baseY - t.h * 0.5, t.w * 0.38, t.h * 0.24, 0, 0, Math.PI * 2);
      ctx.ellipse(t.x + t.w * 0.28, baseY - t.h * 0.52, t.w * 0.38, t.h * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDriftingMist(layerMult) {
  for (const m of mistPlumes) {
    if ((m.parallax < 0.55 && layerMult < 0.6) || (m.parallax >= 0.55 && layerMult >= 0.6)) {
      const mx = m.x - camera.x * (layerMult < 0.6 ? m.parallax : 0);
      if (mx + m.w < -60 || mx - m.w > view.worldW + 60) continue;
      const g = ctx.createRadialGradient(mx, m.y, 10, mx, m.y, m.w * 0.55);
      g.addColorStop(0, `rgba(170, 210, 212, ${m.alpha})`);
      g.addColorStop(1, 'rgba(170, 210, 212, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(mx, m.y, m.w * 0.55, m.h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWillowLayer() {
  for (const wt of willowTrees) {
    if (wt.x < camera.x - 320 || wt.x > camera.x + view.worldW + 320) continue;
    drawWeepingWillow(wt);
  }
}

function drawWeepingWillow(wt) {
  ctx.save();
  ctx.translate(wt.x, GROUND_Y + 6);
  ctx.scale(wt.scale, wt.scale);
  ctx.globalAlpha = wt.alpha;

  // Exposed roots tapering smoothly into mossy ground
  ctx.strokeStyle = '#0c1a1c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.quadraticCurveTo(-24, -4, -38, 8);
  ctx.moveTo(6, -12);
  ctx.quadraticCurveTo(22, -2, 36, 8);
  ctx.stroke();

  // Gnarled curved trunk tapering toward crown
  ctx.fillStyle = '#0c1b1d';
  ctx.beginPath();
  ctx.moveTo(-16, 6);
  ctx.bezierCurveTo(-14, -75, wt.lean * 0.35 - 11, -155, wt.lean - 8, -225);
  ctx.lineTo(wt.lean + 9, -225);
  ctx.bezierCurveTo(wt.lean * 0.45 + 12, -155, 13, -72, 16, 6);
  ctx.closePath();
  ctx.fill();

  // Subtle moonlight bark rim highlight
  ctx.strokeStyle = 'rgba(175, 222, 226, 0.14)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(12, -16);
  ctx.bezierCurveTo(9, -82, wt.lean * 0.4 + 10, -155, wt.lean + 7, -218);
  ctx.stroke();

  // Branching boughs spreading outward under the willow canopy
  const crownX = wt.lean;
  const crownY = -238;
  ctx.strokeStyle = '#0f2122';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(crownX - 2, crownY + 26);
  ctx.quadraticCurveTo(crownX - 58, crownY - 6, crownX - 96, crownY + 24);
  ctx.moveTo(crownX + 2, crownY + 24);
  ctx.quadraticCurveTo(crownX + 60, crownY - 8, crownX + 98, crownY + 26);
  ctx.stroke();

  // Lush billowing multi-cluster foliage crown (zero flat hard oval!)
  const puffs = [
    [0, -14, 72, 42, '#0e2928'],
    [-58, -4, 56, 36, '#0d2525'],
    [58, -2, 58, 36, '#0d2525'],
    [-92, 18, 42, 28, '#0c2323'],
    [94, 18, 44, 28, '#0c2323'],
    [-28, -24, 48, 32, '#123331'],
    [32, -22, 46, 30, '#123331'],
    [0, 6, 86, 32, '#0b1f20'],
  ];
  for (const [px, py, rx, ry, col] of puffs) {
    const pg = ctx.createRadialGradient(crownX + px, crownY + py - ry * 0.35, 6, crownX + px, crownY + py, Math.max(rx, ry));
    pg.addColorStop(0, col === '#123331' ? '#194540' : '#143835');
    pg.addColorStop(1, '#091b1c');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(crownX + px, crownY + py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping feathered willow curtain tendrils curving softly in the breeze
  for (const st of wt.strands) {
    const startX = crownX + st.spread * 116;
    const startY = crownY + Math.abs(st.spread) * 20 - 8;
    const archOut = st.spread * 18;
    const sway = Math.sin(time * 1.1 + st.phase) * 15 + Math.sin(time * 2.0 + st.phase) * 4;
    const tipX = startX + archOut + sway;
    const tipY = startY + st.len;
    const midX = startX + archOut * 0.72 + sway * 0.42;
    const midY = startY + st.len * 0.48;

    const tg = ctx.createLinearGradient(startX, startY, tipX, tipY);
    tg.addColorStop(0, 'rgba(18, 52, 47, 0.92)');
    tg.addColorStop(0.55, 'rgba(28, 76, 66, 0.75)');
    tg.addColorStop(1, 'rgba(38, 96, 82, 0.08)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = st.w * 0.85;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.stroke();

    // Subtle tiny moonlight-dappled willow leaf flecks along each drape
    ctx.fillStyle = 'rgba(105, 168, 152, 0.2)';
    for (let k = 1; k <= 3; k++) {
      const f = k * 0.26;
      const fx = (1 - f) * (1 - f) * startX + 2 * (1 - f) * f * midX + f * f * tipX;
      const fy = (1 - f) * (1 - f) * startY + 2 * (1 - f) * f * midY + f * f * tipY;
      ctx.beginPath();
      ctx.ellipse(fx + (k % 2 ? 2.5 : -2.5), fy, 2.2, 5.2, f * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawArchways() {
  for (const a of archways) {
    if (a.x < camera.x - 240 || a.x > camera.x + view.worldW + 240) continue;
    ctx.save();
    ctx.translate(a.x, GROUND_Y);

    const w = 178;
    const h = a.h;
    const pillarW = 28;
    const archTop = -h;

    // Subtle stone shadow & gothic pillars
    const stoneGrad = ctx.createLinearGradient(-w / 2, archTop, w / 2, 0);
    stoneGrad.addColorStop(0, '#182330');
    stoneGrad.addColorStop(0.5, '#253242');
    stoneGrad.addColorStop(1, '#141e2a');

    // Left & right carved stone piers
    ctx.fillStyle = stoneGrad;
    drawRoundedPath(ctx, -w / 2, -h * 0.58, pillarW, h * 0.58 + 4, 3);
    ctx.fill();
    drawRoundedPath(ctx, w / 2 - pillarW, -h * 0.58, pillarW, h * 0.58 + 4, 3);
    ctx.fill();

    // Pointed gothic arch ring
    ctx.strokeStyle = '#243242';
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + pillarW * 0.5, -h * 0.55);
    ctx.quadraticCurveTo(-w / 2 + 12, archTop + 26, 0, archTop);
    ctx.quadraticCurveTo(w / 2 - 12, archTop + 26, w / 2 - pillarW * 0.5, -h * 0.55);
    ctx.stroke();

    // Carved inner moonlight arch bevel
    ctx.strokeStyle = 'rgba(186, 214, 228, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + pillarW * 0.9, -h * 0.55);
    ctx.quadraticCurveTo(-w / 2 + 24, archTop + 34, 0, archTop + 10);
    ctx.quadraticCurveTo(w / 2 - 24, archTop + 34, w / 2 - pillarW * 0.9, -h * 0.55);
    ctx.stroke();

    // Optional Gryffindor crimson-and-gold courtyard banner gently waving
    if (a.hasBanner) {
      const wave = Math.sin(time * 2.2 + a.ivySeed) * 6;
      ctx.fillStyle = '#5c141d';
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 4, -h * 0.55);
      ctx.lineTo(-w / 2 + 30, -h * 0.55);
      ctx.quadraticCurveTo(-w / 2 + 30 + wave * 0.5, -h * 0.34, -w / 2 + 28 + wave, -h * 0.19);
      ctx.lineTo(-w / 2 + 13 + wave * 0.85, -h * 0.26);
      ctx.lineTo(-w / 2 - 2 + wave * 0.7, -h * 0.19);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 186, 82, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Banner iron crossbar rod
      ctx.strokeStyle = '#18222f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w / 2 - 7, -h * 0.55);
      ctx.lineTo(-w / 2 + 33, -h * 0.55);
      ctx.stroke();
    }

    // Carved keystone crowning the pointed arch
    ctx.fillStyle = '#334357';
    ctx.beginPath();
    ctx.moveTo(-9, archTop - 13);
    ctx.lineTo(9, archTop - 13);
    ctx.lineTo(6, archTop + 13);
    ctx.lineTo(-6, archTop + 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(195, 222, 236, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Ivy clinging naturally along the left gothic arch curve (exact Bézier sample!)
    const p0 = { x: -w / 2 + pillarW * 0.5, y: -h * 0.55 };
    const p1 = { x: -w / 2 + 12, y: archTop + 26 };
    const p2 = { x: 0, y: archTop };
    ctx.strokeStyle = '#1c4d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * 0.92;
      const ix = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
      const iy = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
      if (i === 0) ctx.moveTo(ix, iy);
      else ctx.lineTo(ix, iy);
    }
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const t = i * 0.12;
      const ix = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
      const iy = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
      const side = i % 2 === 0 ? 7 : -7;
      ctx.fillStyle = i % 2 === 0 ? '#2b6b52' : '#438969';
      ctx.beginPath();
      ctx.ellipse(ix + side * 0.6, iy + 3, 6.2, 3.2, side > 0 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iron wall sconce bracket holding the warm courtyard torch flame
    const torchX = w / 2 - 14;
    const torchY = -h * 0.42;
    ctx.fillStyle = '#151c27';
    ctx.fillRect(torchX - 2.2, torchY + 5, 4.4, 16);
    ctx.beginPath();
    ctx.moveTo(torchX - 6.5, torchY + 4);
    ctx.lineTo(torchX + 6.5, torchY + 4);
    ctx.lineTo(torchX + 3.5, torchY + 11);
    ctx.lineTo(torchX - 3.5, torchY + 11);
    ctx.closePath();
    ctx.fill();

    const flick = 0.8 + 0.2 * Math.sin(time * 7 + a.ivySeed);
    const tg = ctx.createRadialGradient(torchX, torchY, 2, torchX, torchY, 54);
    tg.addColorStop(0, `rgba(255, 208, 108, ${0.42 * flick})`);
    tg.addColorStop(1, 'rgba(255, 165, 58, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(torchX, torchY, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffdf8c';
    ctx.beginPath();
    ctx.ellipse(torchX, torchY, 3.4, 5.8 * flick, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawCobblestonePath() {
  const startX = Math.max(-420, camera.x - 100);
  const endX = Math.min(WORLD_END_X + 520, camera.x + view.worldW + 120);

  // Soft mossy rim bank directly behind the cobblestone edge
  const rimGrad = ctx.createLinearGradient(0, GROUND_Y - 10, 0, GROUND_Y + 12);
  rimGrad.addColorStop(0, '#18382f');
  rimGrad.addColorStop(1, '#102422');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(startX, GROUND_Y - 6, endX - startX, 16);

  // Deep shaded stone earth base down past the bottom of tall portrait screens
  const earthGrad = ctx.createLinearGradient(0, GROUND_Y, 0, view.bottomY + 30);
  earthGrad.addColorStop(0, '#1e2835');
  earthGrad.addColorStop(0.22, '#131b26');
  earthGrad.addColorStop(1, '#070b13');
  ctx.fillStyle = earthGrad;
  ctx.fillRect(startX, GROUND_Y, endX - startX, view.bottomY - GROUND_Y + 30);

  // Individual sculpted cobblestones with subtle moonlight highlights
  for (const c of cobbles) {
    if (c.x + c.w < startX || c.x > endX) continue;
    const baseCol = c.tone < 0.35 ? '#263242' : c.tone < 0.72 ? '#2f3d4f' : '#212b38';
    ctx.fillStyle = baseCol;
    drawRoundedPath(ctx, c.x, c.y, c.w, c.h, c.r);
    ctx.fill();

    // Soft top highlight lip
    ctx.strokeStyle = 'rgba(182, 208, 224, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x + c.r, c.y + 1);
    ctx.lineTo(c.x + c.w - c.r, c.y + 1);
    ctx.stroke();

    if (c.moss) {
      ctx.fillStyle = 'rgba(42, 92, 68, 0.42)';
      ctx.beginPath();
      ctx.ellipse(c.x + c.w * 0.28, c.y + 1, 7, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft warm golden light pools cast onto the cobblestones under every lantern!
  for (const l of lanterns) {
    if (l.x < startX - 180 || l.x > endX + 180) continue;
    const flick = 0.88 + 0.12 * Math.sin(time * 5.2 + l.phase);
    const pool = ctx.createRadialGradient(l.x, GROUND_Y + 12, 8, l.x, GROUND_Y + 12, 130);
    pool.addColorStop(0, `rgba(255, 206, 108, ${0.24 * flick})`);
    pool.addColorStop(0.55, `rgba(242, 168, 66, ${0.09 * flick})`);
    pool.addColorStop(1, 'rgba(242, 168, 66, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(l.x, GROUND_Y + 14, 130, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swaying mossy grass tufts & tiny glowing blossoms along the path rim
  for (const wf of wildflowers) {
    if (wf.x < startX - 30 || wf.x > endX + 30) continue;
    const sway = Math.sin(time * 1.9 + wf.phase) * 3;
    ctx.strokeStyle = '#245946';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let b = 0; b < wf.blades; b++) {
      const ox = (b - (wf.blades - 1) * 0.5) * 4.2;
      const bh = wf.h * (0.75 + (b % 2) * 0.25);
      ctx.beginPath();
      ctx.moveTo(wf.x + ox, GROUND_Y + 4);
      ctx.quadraticCurveTo(wf.x + ox + sway * 0.5, GROUND_Y + 4 - bh * 0.5, wf.x + ox + sway + (b - 1) * 1.5, GROUND_Y + 4 - bh);
      ctx.stroke();
    }
    if (wf.hasBud) {
      ctx.fillStyle = wf.budColor;
      ctx.beginPath();
      ctx.arc(wf.x + sway, GROUND_Y - wf.h * 0.85, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLanterns() {
  for (const l of lanterns) {
    if (l.x < camera.x - 160 || l.x > camera.x + view.worldW + 160) continue;
    ctx.save();
    ctx.translate(l.x, GROUND_Y);

    const lampX = l.style === 'iron' ? 22 : 0;
    const lampY = -l.h;
    const flick = 0.86 + 0.14 * Math.sin(time * 6.4 + l.phase);

    if (l.style === 'iron') {
      // Ornate curved wrought-iron post
      ctx.fillStyle = '#18212d';
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(9, 6);
      ctx.quadraticCurveTo(5, -18, 3, -24);
      ctx.lineTo(-3, -24);
      ctx.quadraticCurveTo(-5, -18, -9, 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1b2432';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -l.h - 24);
      ctx.quadraticCurveTo(0, -l.h - 38, 16, -l.h - 34);
      ctx.quadraticCurveTo(24, -l.h - 32, 22, -l.h - 16);
      ctx.stroke();

      // Delicate decorative scroll curl
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(9, -l.h - 12, 7, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
    } else {
      // Mossy carved stone courtyard lantern pillar
      const pg = ctx.createLinearGradient(-13, 0, 13, 0);
      pg.addColorStop(0, '#1e2835');
      pg.addColorStop(0.5, '#313f50');
      pg.addColorStop(1, '#1a222f');
      ctx.fillStyle = pg;
      drawRoundedPath(ctx, -16, -12, 32, 18, 4);
      ctx.fill();
      drawRoundedPath(ctx, -10, -l.h + 18, 20, l.h - 28, 3);
      ctx.fill();
      drawRoundedPath(ctx, -15, -l.h + 12, 30, 8, 3);
      ctx.fill();
    }

    // Layered warm candle halo
    const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 92);
    glow.addColorStop(0, `rgba(255, 226, 136, ${0.46 * flick})`);
    glow.addColorStop(0.32, `rgba(255, 182, 76, ${0.18 * flick})`);
    glow.addColorStop(1, 'rgba(255, 150, 48, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 92, 0, Math.PI * 2);
    ctx.fill();

    // Hexagonal glass lantern cage
    ctx.fillStyle = `rgba(255, 232, 156, ${0.9 * flick})`;
    ctx.beginPath();
    ctx.moveTo(lampX - 8, lampY - 10);
    ctx.lineTo(lampX + 8, lampY - 10);
    ctx.lineTo(lampX + 6, lampY + 9);
    ctx.lineTo(lampX - 6, lampY + 9);
    ctx.closePath();
    ctx.fill();

    // Dark iron roof cap & mullions
    ctx.strokeStyle = '#141b25';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lampX, lampY - 10);
    ctx.lineTo(lampX, lampY + 9);
    ctx.stroke();
    ctx.fillStyle = '#141b25';
    ctx.beginPath();
    ctx.moveTo(lampX - 11, lampY - 10);
    ctx.lineTo(lampX, lampY - 21);
    ctx.lineTo(lampX + 11, lampY - 10);
    ctx.closePath();
    ctx.fill();

    // Candle flame core
    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.ellipse(lampX, lampY + 1, 2.4, 4.6 * flick, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawSteppingStones() {
  for (const st of steppingStones) {
    if (st.x < camera.x - 140 || st.x > camera.x + view.worldW + 140) continue;
    ctx.save();
    ctx.translate(st.x, st.y);

    // Subtle floating rune glow beneath the stone
    const runeGlow = ctx.createRadialGradient(0, st.h + 6, 4, 0, st.h + 6, st.w * 0.62);
    runeGlow.addColorStop(0, 'rgba(255, 214, 112, 0.34)');
    runeGlow.addColorStop(0.55, 'rgba(130, 215, 175, 0.12)');
    runeGlow.addColorStop(1, 'rgba(130, 215, 175, 0)');
    ctx.fillStyle = runeGlow;
    ctx.beginPath();
    ctx.ellipse(0, st.h + 4, st.w * 0.62, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapered carved stone underside
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, st.h + 10);
    bodyGrad.addColorStop(0, '#3a4a5e');
    bodyGrad.addColorStop(0.5, '#253140');
    bodyGrad.addColorStop(1, '#141c26');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-st.w * 0.5, 6);
    ctx.quadraticCurveTo(-st.w * 0.36, st.h + 12, 0, st.h + 10);
    ctx.quadraticCurveTo(st.w * 0.36, st.h + 12, st.w * 0.5, 6);
    ctx.quadraticCurveTo(st.w * 0.5, -2, st.w * 0.36, -2);
    ctx.lineTo(-st.w * 0.36, -2);
    ctx.quadraticCurveTo(-st.w * 0.5, -2, -st.w * 0.5, 6);
    ctx.closePath();
    ctx.fill();

    // Plush emerald moss cap & moonlight rim
    ctx.fillStyle = '#2e6e54';
    drawRoundedPath(ctx, -st.w * 0.46, -3, st.w * 0.92, 8, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(208, 240, 224, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-st.w * 0.4, -2);
    ctx.lineTo(st.w * 0.4, -2);
    ctx.stroke();

    // Glowing arcane gold ring floating softly under the boulder
    ctx.strokeStyle = `rgba(255, 222, 128, ${0.42 + 0.18 * Math.sin(time * 3 + st.phase)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, st.h + 12, st.w * 0.34, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

function drawGlowingVines() {
  for (const v of glowingVines) {
    if (v.x < camera.x - 100 || v.x > camera.x + view.worldW + 100) continue;
    ctx.save();
    ctx.translate(v.x, GROUND_Y + 4);
    const sway = v.sway * 10 + Math.sin(time * 2.2 + v.phase) * 3;

    // Gentle bioluminescent glow pool
    const g = ctx.createRadialGradient(0, -14, 2, 0, -14, 46);
    g.addColorStop(0, 'rgba(130, 232, 178, 0.25)');
    g.addColorStop(1, 'rgba(130, 232, 178, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -14, 46, 0, Math.PI * 2);
    ctx.fill();

    // Arching enchanted vines
    ctx.strokeStyle = '#2d7a5b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-v.w * 0.45, 0);
    ctx.bezierCurveTo(-v.w * 0.28 + sway * 0.4, -v.h, v.w * 0.18 + sway, -v.h * 1.15, v.w * 0.44, 0);
    ctx.stroke();

    ctx.strokeStyle = '#53b888';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-v.w * 0.25, 0);
    ctx.quadraticCurveTo(sway * 0.7, -v.h * 0.78, v.w * 0.25, 0);
    ctx.stroke();

    // Tiny luminous gold-mint buds on the vine
    [
      [-v.w * 0.18 + sway * 0.45, -v.h * 0.68],
      [sway * 0.7, -v.h * 0.85],
      [v.w * 0.2 + sway * 0.35, -v.h * 0.56],
    ].forEach(([bx, by], idx) => {
      const pulse = 0.7 + 0.3 * Math.sin(time * 3.5 + v.phase + idx);
      ctx.fillStyle = `rgba(255, 236, 168, ${pulse})`;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }
}

/* ============================================================================
 *  MOONLIT STONE GAZEBO (THE ENDING CENTERPIECE!)
 * ============================================================================ */
function drawGazeboBackground() {
  if (GAZEBO_X < camera.x - 420 || GAZEBO_X > camera.x + view.worldW + 420) return;
  ctx.save();
  ctx.translate(GAZEBO_X, GROUND_Y);

  const glowBoost = 0.35 + ambientWarmth * 0.48 + celebrationGlow * 0.25;

  // Warm inviting sanctuary halo radiating from the gazebo
  const sanctuary = ctx.createRadialGradient(0, -135, 18, 0, -135, 310);
  sanctuary.addColorStop(0, `rgba(255, 214, 128, ${0.28 * glowBoost})`);
  sanctuary.addColorStop(0.55, `rgba(235, 165, 86, ${0.12 * glowBoost})`);
  sanctuary.addColorStop(1, 'rgba(235, 165, 86, 0)');
  ctx.fillStyle = sanctuary;
  ctx.beginPath();
  ctx.arc(0, -135, 310, 0, Math.PI * 2);
  ctx.fill();

  // Raised circular stone dais with two gentle curved steps
  const daisGrad = ctx.createLinearGradient(0, -14, 0, 18);
  daisGrad.addColorStop(0, '#3e4d60');
  daisGrad.addColorStop(0.5, '#2a3646');
  daisGrad.addColorStop(1, '#1a2431');
  ctx.fillStyle = daisGrad;
  drawRoundedPath(ctx, -182, -2, 364, 16, 6);
  ctx.fill();
  drawRoundedPath(ctx, -158, -12, 316, 13, 5);
  ctx.fill();

  // Soft golden moonlight lip along the top dais edge
  ctx.strokeStyle = `rgba(255, 232, 178, ${0.28 + ambientWarmth * 0.22})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-152, -12);
  ctx.lineTo(152, -12);
  ctx.stroke();

  // Back fluted stone columns (lower depth behind characters)
  const backCols = [-132, 132, -62, 62];
  backCols.forEach((cx, idx) => {
    const isInner = idx >= 2;
    const cw = isInner ? 12 : 16;
    const cg = ctx.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
    cg.addColorStop(0, isInner ? '#263140' : '#303e50');
    cg.addColorStop(0.5, isInner ? '#3a495c' : '#4a5a6e');
    cg.addColorStop(1, '#1c2633');
    ctx.fillStyle = cg;
    drawRoundedPath(ctx, cx - cw / 2, -206, cw, 196, 3);
    ctx.fill();

    // Base & carved capital rings
    ctx.fillStyle = '#3f4f63';
    drawRoundedPath(ctx, cx - cw * 0.72, -20, cw * 1.44, 10, 3);
    ctx.fill();
    drawRoundedPath(ctx, cx - cw * 0.78, -210, cw * 1.56, 10, 3);
    ctx.fill();
  });

  // Low stone balustrade railing sweeping smoothly behind the couple
  ctx.fillStyle = '#253140';
  ctx.fillRect(-130, -56, 260, 7);
  for (let bx = -114; bx <= 114; bx += 22) {
    ctx.fillStyle = '#2d3b4d';
    ctx.beginPath();
    ctx.ellipse(bx, -34, 4, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate arch lintel & frieze
  ctx.fillStyle = '#2f3d4e';
  drawRoundedPath(ctx, -148, -220, 296, 16, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 210, 128, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-144, -212);
  ctx.lineTo(144, -212);
  ctx.stroke();

  // Domed wrought-iron & stone cupola pavilion roof
  const domeGrad = ctx.createLinearGradient(-150, -335, 150, -215);
  domeGrad.addColorStop(0, '#14212e');
  domeGrad.addColorStop(0.5, '#263848');
  domeGrad.addColorStop(1, '#101924');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.moveTo(-152, -218);
  ctx.bezierCurveTo(-132, -288, -62, -318, 0, -338);
  ctx.bezierCurveTo(62, -318, 132, -288, 152, -218);
  ctx.closePath();
  ctx.fill();

  // Filigree dome ribs curving gracefully to the peak
  ctx.strokeStyle = 'rgba(222, 198, 138, 0.32)';
  ctx.lineWidth = 1.5;
  [-0.75, -0.38, 0, 0.38, 0.75].forEach((k) => {
    ctx.beginPath();
    ctx.moveTo(k * 144, -218);
    ctx.quadraticCurveTo(k * 86, -295, 0, -338);
    ctx.stroke();
  });

  // Glowing star finial atop the gazebo dome
  ctx.fillStyle = '#ffe59c';
  ctx.strokeStyle = '#d4a13c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -338);
  ctx.lineTo(0, -360);
  ctx.stroke();
  drawFourPointStar(ctx, 0, -364, 9.5 + Math.sin(time * 2.5) * 1.5);

  // Draped golden fairy-light garlands curving beneath the eaves
  const spans = [
    [-132, -62],
    [-62, 62],
    [62, 132],
  ];
  spans.forEach(([sx, ex]) => {
    ctx.strokeStyle = 'rgba(225, 196, 128, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(sx, -204);
    ctx.quadraticCurveTo((sx + ex) * 0.5, -172, ex, -204);
    ctx.stroke();

    const bulbs = 7;
    for (let i = 1; i < bulbs; i++) {
      const t = i / bulbs;
      const bx = lerp(sx, ex, t);
      const by = (1 - t) * (1 - t) * -204 + 2 * (1 - t) * t * -172 + t * t * -204;
      const tw = 0.75 + 0.25 * Math.sin(time * 3.8 + bx * 0.1);
      const bg = ctx.createRadialGradient(bx, by, 1, bx, by, 16);
      bg.addColorStop(0, `rgba(255, 232, 152, ${0.72 * tw})`);
      bg.addColorStop(1, 'rgba(255, 188, 72, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8dd';
      ctx.beginPath();
      ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Lush climbing golden rose clusters flanking the outer columns
  [-136, 136].forEach((cx, sideIdx) => {
    const dir = sideIdx === 0 ? 1 : -1;
    [
      [0, -32],
      [dir * 12, -52],
      [-dir * 10, -78],
      [dir * 6, -112],
      [-dir * 6, -148],
      [dir * 14, -188],
      [dir * 32, -205],
    ].forEach(([ox, oy], ri) => {
      ctx.fillStyle = '#245e47';
      ctx.beginPath();
      ctx.ellipse(cx + ox - 5, oy + 2, 7, 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + ox + 5, oy + 2, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ri % 2 === 0 ? '#ffd87a' : '#f4b898';
      ctx.beginPath();
      ctx.arc(cx + ox, oy, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c8';
      ctx.beginPath();
      ctx.arc(cx + ox - 1, oy - 1, 2.0, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  ctx.restore();
}

function drawGazeboForegroundLanterns() {
  for (const gl of gazeboLanterns) {
    if (gl.x < camera.x - 100 || gl.x > camera.x + view.worldW + 100) continue;
    ctx.save();
    ctx.translate(gl.x, gl.y);
    ctx.scale(gl.scale, gl.scale);
    const pulse = 0.85 + 0.15 * Math.sin(time * 2.8 + gl.phase);

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    halo.addColorStop(0, `rgba(255, 224, 134, ${0.44 * pulse})`);
    halo.addColorStop(0.5, `rgba(255, 172, 72, ${0.14 * pulse})`);
    halo.addColorStop(1, 'rgba(255, 172, 72, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    // Soft glowing paper lantern body
    const lg = ctx.createRadialGradient(0, 2, 1, 0, 0, 14);
    lg.addColorStop(0, '#fffbef');
    lg.addColorStop(0.65, '#ffd980');
    lg.addColorStop(1, '#d98c2b');
    ctx.fillStyle = lg;
    drawRoundedPath(ctx, -9, -11, 18, 22, 7);
    ctx.fill();

    ctx.fillStyle = '#2d241c';
    ctx.fillRect(-5, -12, 10, 2.5);
    ctx.fillRect(-4, 10, 8, 2);

    ctx.restore();
  }
}

/* ============================================================================
 *  MAGICAL FLOWERS & ENCHANTED BOUQUET
 * ============================================================================ */
function drawFlowerArt(targetCtx, x, y, type, scale = 1, rot = 0, showStem = true, haloAlpha = 1) {
  targetCtx.save();
  targetCtx.translate(x, y);
  targetCtx.rotate(rot);
  targetCtx.scale(scale, scale);

  // Breathing radiant halo
  if (haloAlpha > 0) {
    const glowCol =
      type === 'rose'
        ? '255, 212, 108'
        : type === 'lily'
        ? '255, 240, 198'
        : '248, 194, 165';
    const g = targetCtx.createRadialGradient(0, 0, 2, 0, 0, 34);
    g.addColorStop(0, `rgba(${glowCol}, ${0.52 * haloAlpha})`);
    g.addColorStop(0.5, `rgba(${glowCol}, ${0.18 * haloAlpha})`);
    g.addColorStop(1, `rgba(${glowCol}, 0)`);
    targetCtx.fillStyle = g;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 34, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // Graceful curved emerald stem & pair of leaves
  if (showStem) {
    targetCtx.strokeStyle = '#3e8d68';
    targetCtx.lineWidth = 2.6;
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(0, 6);
    targetCtx.quadraticCurveTo(3, 18, -2, 29);
    targetCtx.stroke();

    targetCtx.fillStyle = '#4ea87c';
    targetCtx.beginPath();
    targetCtx.ellipse(-7, 17, 7, 3.2, -0.55, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.beginPath();
    targetCtx.ellipse(7, 20, 6.5, 3, 0.52, 0, Math.PI * 2);
    targetCtx.fill();
  }

  if (type === 'rose') {
    // Golden enchanted rose with layered spiraling petals
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      targetCtx.fillStyle = i % 2 === 0 ? '#e5a73b' : '#f4c55c';
      targetCtx.beginPath();
      targetCtx.ellipse(Math.cos(ang) * 7.5, Math.sin(ang) * 7.5, 7.6, 5.8, ang, 0, Math.PI * 2);
      targetCtx.fill();
    }
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      targetCtx.fillStyle = '#ffe596';
      targetCtx.beginPath();
      targetCtx.ellipse(Math.cos(ang) * 4, Math.sin(ang) * 4, 5.4, 4.2, ang, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.fillStyle = '#fff9df';
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 3.8, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.strokeStyle = '#d18e24';
    targetCtx.lineWidth = 1.2;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 3.4, 0.2, Math.PI * 1.5);
    targetCtx.stroke();
  } else if (type === 'lily') {
    // Luminous 6-petal trumpet lily
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
      targetCtx.save();
      targetCtx.rotate(ang);
      const pg = targetCtx.createLinearGradient(0, 0, 0, -16);
      pg.addColorStop(0, '#f5c762');
      pg.addColorStop(0.55, '#fff3cd');
      pg.addColorStop(1, '#fffdf2');
      targetCtx.fillStyle = pg;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 2);
      targetCtx.bezierCurveTo(-6, -4, -5.5, -13, 0, -17);
      targetCtx.bezierCurveTo(5.5, -13, 6, -4, 0, 2);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.restore();
    }
    // Delicate golden stamens
    targetCtx.strokeStyle = '#e69f2d';
    targetCtx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.3;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 0);
      targetCtx.lineTo(Math.cos(ang) * 6, Math.sin(ang) * 6);
      targetCtx.stroke();
      targetCtx.fillStyle = '#ffda78';
      targetCtx.beginPath();
      targetCtx.arc(Math.cos(ang) * 6, Math.sin(ang) * 6, 1.5, 0, Math.PI * 2);
      targetCtx.fill();
    }
  } else {
    // Floating star-shaped rose-gold blossom
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      targetCtx.save();
      targetCtx.rotate(ang);
      const bg = targetCtx.createRadialGradient(0, -7, 1, 0, -7, 10);
      bg.addColorStop(0, '#fff2df');
      bg.addColorStop(0.65, '#f6c1a2');
      bg.addColorStop(1, '#e09686');
      targetCtx.fillStyle = bg;
      targetCtx.beginPath();
      targetCtx.ellipse(0, -8.5, 5.2, 8.2, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.restore();
    }
    targetCtx.fillStyle = '#ffe58f';
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 4.4, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = '#fffdf0';
    targetCtx.beginPath();
    targetCtx.arc(-1, -1, 1.9, 0, Math.PI * 2);
    targetCtx.fill();
  }

  targetCtx.restore();
}

function drawFlowers() {
  for (const f of flowers) {
    if (f.collected) continue;
    if (f.x < camera.x - 90 || f.x > camera.x + view.worldW + 90) continue;
    const tilt = Math.sin(time * 2.0 + f.phase) * 0.12;
    const halo = 0.8 + 0.2 * Math.sin(time * 3.4 + f.phase);
    drawFlowerArt(ctx, f.x, f.y, f.type, 1.05, tilt, true, halo);

    // Floating micro-sparkle orbiting the flower
    const ox = Math.cos(time * 2.6 + f.phase) * 18;
    const oy = Math.sin(time * 3.1 + f.phase) * 14 - 4;
    ctx.fillStyle = 'rgba(255, 246, 200, 0.88)';
    drawFourPointStar(ctx, f.x + ox, f.y + oy, 3.6);
  }
}

function drawFlyingFlowersScreenSpace() {
  if (!flyingFlowers.length) return;
  ctx.save();
  // Reset back to crisp CSS pixel coords
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  for (const ff of flyingFlowers) {
    const s = lerp(1.05, 0.42, easeInOutCubic(ff.t));
    drawFlowerArt(ctx, ff.x, ff.y, ff.type, s * Math.max(0.8, view.scale), ff.t * Math.PI * 1.4, false, 1.2);
  }
  ctx.restore();
}

function drawSwirlFlowers() {
  for (const sf of swirlFlowers) {
    if (sf.trail.length > 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.55)';
      ctx.lineCap = 'round';
      for (let i = 1; i < sf.trail.length; i++) {
        const a = sf.trail[i - 1];
        const b = sf.trail[i];
        ctx.lineWidth = (i / sf.trail.length) * 5;
        ctx.globalAlpha = (i / sf.trail.length) * 0.65;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawFlowerArt(ctx, sf.x, sf.y, sf.type, 0.92, time * 2.5 + sf.angleOffset, false, 1.25);
  }
}

function drawEnchantedBouquet(x, y, scale) {
  if (scale <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Lush golden luminous aura around the bouquet
  const halo = ctx.createRadialGradient(0, -10, 4, 0, -10, 74);
  halo.addColorStop(0, 'rgba(255, 236, 165, 0.65)');
  halo.addColorStop(0.45, 'rgba(248, 196, 98, 0.25)');
  halo.addColorStop(1, 'rgba(248, 196, 98, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -10, 74, 0, Math.PI * 2);
  ctx.fill();

  // Cream parchment wrap cone
  const wrapGrad = ctx.createLinearGradient(-16, -2, 16, 28);
  wrapGrad.addColorStop(0, '#f5e8cc');
  wrapGrad.addColorStop(0.6, '#dcc292');
  wrapGrad.addColorStop(1, '#b8945e');
  ctx.fillStyle = wrapGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.quadraticCurveTo(0, 6, 22, -6);
  ctx.lineTo(6, 28);
  ctx.lineTo(-6, 28);
  ctx.closePath();
  ctx.fill();

  // Delicate emerald eucalyptus foliage leaves framing the bouquet
  [
    [-19, -18, -0.65],
    [19, -18, 0.65],
    [-12, -26, -0.35],
    [12, -26, 0.35],
    [0, -29, 0],
  ].forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = '#388563';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Rich arrangement of roses, lilies, and floating blossoms
  drawFlowerArt(ctx, -15, -14, 'lily', 0.68, -0.35, false, 0.4);
  drawFlowerArt(ctx, 15, -14, 'blossom', 0.72, 0.35, false, 0.4);
  drawFlowerArt(ctx, -7, -23, 'rose', 0.68, -0.15, false, 0.5);
  drawFlowerArt(ctx, 8, -22, 'lily', 0.62, 0.25, false, 0.5);
  drawFlowerArt(ctx, 0, -11, 'rose', 0.85, 0, false, 0.9);
  drawFlowerArt(ctx, -10, -6, 'blossom', 0.55, -0.2, false, 0.3);
  drawFlowerArt(ctx, 11, -5, 'rose', 0.52, 0.2, false, 0.3);

  // Flowing golden satin ribbon & bow tied neatly around the wrap
  ctx.fillStyle = '#e8b342';
  ctx.beginPath();
  ctx.moveTo(-1, 10);
  ctx.bezierCurveTo(-16, 2, -17, 17, -1, 12);
  ctx.bezierCurveTo(17, 17, 16, 2, 1, 10);
  ctx.closePath();
  ctx.fill();

  const tailWave = Math.sin(time * 2.8) * 3.5;
  ctx.strokeStyle = '#e8b342';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, 11);
  ctx.quadraticCurveTo(-8 + tailWave * 0.5, 22, -11 + tailWave, 31);
  ctx.moveTo(1, 11);
  ctx.quadraticCurveTo(8 + tailWave * 0.5, 22, 12 + tailWave, 30);
  ctx.stroke();

  ctx.fillStyle = '#fff0b3';
  ctx.beginPath();
  ctx.arc(0, 10.5, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ============================================================================
 *  STYLIZED ANIMATED CHARACTERS — HARRY & HIS GIRLFRIEND
 * ============================================================================ */
function drawBroomstick(ctx) {
  ctx.save();
  // Soft luminous golden halo trailing behind the broom tail
  const tailGlow = ctx.createRadialGradient(-52, -14, 3, -52, -14, 36);
  tailGlow.addColorStop(0, 'rgba(255, 224, 128, 0.42)');
  tailGlow.addColorStop(0.5, 'rgba(245, 180, 74, 0.14)');
  tailGlow.addColorStop(1, 'rgba(245, 180, 74, 0)');
  ctx.fillStyle = tailGlow;
  ctx.beginPath();
  ctx.arc(-52, -14, 36, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping feathery golden-brown birch bristle tail
  const flutter = Math.sin(time * 9.5) * 2.2;
  const tailGrad = ctx.createLinearGradient(-28, -14, -76, -14);
  tailGrad.addColorStop(0, '#6c421e');
  tailGrad.addColorStop(0.45, '#b87d34');
  tailGrad.addColorStop(0.85, '#dfaa52');
  tailGrad.addColorStop(1, '#f4cf7c');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-27, -18);
  ctx.quadraticCurveTo(-48, -28 + flutter * 0.4, -75, -26 + flutter);
  ctx.lineTo(-71, -19 + flutter * 0.6);
  ctx.lineTo(-78, -15 + flutter * 0.3);
  ctx.lineTo(-72, -10 - flutter * 0.4);
  ctx.lineTo(-75, -4 - flutter * 0.8);
  ctx.quadraticCurveTo(-48, -1 - flutter * 0.4, -27, -10);
  ctx.closePath();
  ctx.fill();

  // Delicate individual twig curve lines for rich handcrafted texture
  ctx.strokeStyle = 'rgba(72, 39, 14, 0.45)';
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  [-6, -2.5, 1.5, 5].forEach((off, idx) => {
    const wave = flutter * (idx % 2 === 0 ? 0.5 : -0.4);
    ctx.beginPath();
    ctx.moveTo(-28, -14 + off * 0.45);
    ctx.quadraticCurveTo(-50, -14 + off * 1.15, -72, -14 + off * 1.7 + wave);
    ctx.stroke();
  });

  // Carved polished mahogany Nimbus-style wooden handle shaft
  const woodGrad = ctx.createLinearGradient(0, -19, 0, -9);
  woodGrad.addColorStop(0, '#8d5630');
  woodGrad.addColorStop(0.42, '#5a321a');
  woodGrad.addColorStop(1, '#2f190c');
  ctx.fillStyle = woodGrad;
  ctx.beginPath();
  ctx.moveTo(-28, -18);
  ctx.quadraticCurveTo(8, -18.5, 42, -15.5);
  ctx.quadraticCurveTo(56, -15, 62, -11.5);
  ctx.quadraticCurveTo(55, -8.5, 42, -10);
  ctx.quadraticCurveTo(8, -11, -28, -10);
  ctx.closePath();
  ctx.fill();

  // Warm moonlight specular highlight along top edge of shaft
  ctx.strokeStyle = 'rgba(245, 206, 152, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-25, -16.8);
  ctx.quadraticCurveTo(10, -17.3, 56, -12.6);
  ctx.stroke();

  // Gleaming golden brass ferrule bands securing the bristles
  ctx.fillStyle = '#e8b648';
  drawRoundedPath(ctx, -30, -18.6, 5.2, 9.2, 2);
  ctx.fill();
  drawRoundedPath(ctx, -23.5, -18.4, 3.6, 8.8, 1.5);
  ctx.fill();
  ctx.fillStyle = '#fff0b3';
  ctx.fillRect(-29, -17.4, 1.8, 4.0);

  // Subtle brass footrest stirrup hanging beneath the handle
  ctx.strokeStyle = '#c89b3b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(6, -10);
  ctx.lineTo(10, 4);
  ctx.lineTo(18, 4);
  ctx.stroke();

  ctx.restore();
}

function drawParkedBroomstick() {
  if (!player.broomParked) return;
  ctx.save();
  // Rests gracefully leaning beside the outer left stone gazebo pillar
  ctx.translate(GAZEBO_X - 160, GROUND_Y - 62);
  ctx.rotate(1.34);
  ctx.scale(0.88, 0.88);
  drawBroomstick(ctx);
  ctx.restore();
}

function drawHarry() {
  // Draw parked Nimbus leaning by the gazebo once Harry dismounts
  if (player.broomParked) {
    drawParkedBroomstick();
  }

  // Flowing Gryffindor Scarf (drawn in world coordinates from Verlet chain!)
  drawScarfRibbon();

  if (player.ridingBroom) {
    const hover = Math.sin(time * 2.5) * 6;
    const speedRatio = clamp(Math.hypot(player.vx, player.vy) / MAX_SPEED, 0, 1);
    const groundDist = clamp((GROUND_Y - (player.y + hover)) / 240, 0, 1);

    // Soft floating ground shadow far below Harry on the cobblestones
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * (1 - groundDist * 0.6)})`;
    ctx.beginPath();
    ctx.ellipse(player.x, GROUND_Y + 4, 30 * (1 - groundDist * 0.4), 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(player.x, player.y + hover);
    ctx.scale(player.facing, 1);
    ctx.rotate(player.broomPitch * player.facing);

    // Subtle warm moon-gold rim aura behind flying Harry
    const aura = ctx.createRadialGradient(0, -32, 6, 0, -32, 62);
    aura.addColorStop(0, 'rgba(255, 224, 136, 0.16)');
    aura.addColorStop(1, 'rgba(255, 224, 136, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -32, 62, 0, Math.PI * 2);
    ctx.fill();

    // 1. Back leg behind broomstick
    ctx.strokeStyle = '#151a25';
    ctx.lineWidth = 8.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.lineTo(10, -4);
    ctx.lineTo(14, 2);
    ctx.stroke();

    // 2. Iconic Nimbus Broomstick beneath Harry!
    drawBroomstick(ctx);

    // 3. Front bent leg & cozy boot resting firmly on the stirrup
    ctx.strokeStyle = '#202634';
    ctx.lineWidth = 8.8;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(12, -4);
    ctx.lineTo(12, 3);
    ctx.stroke();
    ctx.fillStyle = '#332620';
    ctx.beginPath();
    ctx.ellipse(15, 4, 8.2, 4.0, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // 4. Torso leaning dynamically forward over the broomstick handle
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(0.28 + speedRatio * 0.12);

    // Billowing Dark Wizard Cloak streaming behind him over the bristles!
    const flare = 24 + speedRatio * 24 + Math.sin(time * 7.2) * 4.5;
    const cloakGrad = ctx.createLinearGradient(-flare, -30, 10, 18);
    cloakGrad.addColorStop(0, '#0d131d');
    cloakGrad.addColorStop(0.6, '#1a2232');
    cloakGrad.addColorStop(1, '#111622');
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.bezierCurveTo(-22 - flare * 0.5, -18, -32 - flare * 0.85, 0, -28 - flare * 0.9, 10);
    ctx.quadraticCurveTo(-12, 16, 10, 4);
    ctx.lineTo(9, -32);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(175, 208, 236, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.bezierCurveTo(-22 - flare * 0.5, -18, -32 - flare * 0.85, 0, -28 - flare * 0.9, 10);
    ctx.stroke();

    // Hogwarts sweater torso
    ctx.fillStyle = '#202634';
    drawRoundedPath(ctx, -10.5, -32, 21, 31, 9);
    ctx.fill();

    // Gryffindor crimson V-neck tie glint
    ctx.fillStyle = '#8b1e29';
    ctx.beginPath();
    ctx.moveTo(2, -31);
    ctx.lineTo(7, -21);
    ctx.lineTo(10, -31);
    ctx.closePath();
    ctx.fill();

    // Snug Gryffindor scarf collar around his neck
    ctx.fillStyle = '#9c1c28';
    drawRoundedPath(ctx, -12.5, -37, 26, 9.5, 4.5);
    ctx.fill();
    ctx.fillStyle = '#e6b249';
    ctx.fillRect(-6.5, -36.5, 4, 8.5);
    ctx.fillRect(3, -36.5, 4, 8.5);

    // BOTH hands gripping the carved mahogany broom handle ahead (no wand!)
    ctx.strokeStyle = '#18202f';
    ctx.lineWidth = 7.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -23);
    ctx.lineTo(22, -6);
    ctx.stroke();
    ctx.fillStyle = '#f2ccb0';
    ctx.beginPath();
    ctx.arc(23, -6, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(17, -4.5, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Expressive Head facing eagerly forward!
    ctx.save();
    ctx.translate(2, -51);
    ctx.rotate(-0.2);

    const skinGrad = ctx.createRadialGradient(4, -3, 2, 0, 0, 19);
    skinGrad.addColorStop(0, '#fae0cb');
    skinGrad.addColorStop(1, '#e8ba9b');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16.5, 17.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cheek blush
    ctx.fillStyle = 'rgba(235, 138, 128, 0.34)';
    ctx.beginPath();
    ctx.ellipse(10, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    if (player.isBlinking) {
      ctx.strokeStyle = '#241c1a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(4.5, -0.5);
      ctx.lineTo(10.5, -0.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e2c26';
      ctx.beginPath();
      ctx.ellipse(7.5, -1, 2.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8.4, -2.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Happy flying smile
    ctx.strokeStyle = '#75463a';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5, 7.2);
    ctx.quadraticCurveTo(9, 10.6, 13, 6.6);
    ctx.stroke();

    // Messy raven hair whipping back gently in the night wind
    ctx.fillStyle = '#131620';
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.bezierCurveTo(-24, -7, -18, -24, -2, -23);
    ctx.quadraticCurveTo(6, -26, 12, -19);
    ctx.quadraticCurveTo(19, -18, 17, -7);
    ctx.quadraticCurveTo(13, -12, 8, -11);
    ctx.lineTo(5, -7);
    ctx.lineTo(1, -12);
    ctx.quadraticCurveTo(-8, -9, -10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.quadraticCurveTo(-27, -14, -22, -3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(-8, -27, 3, -25);
    ctx.closePath();
    ctx.fill();

    // Golden-soft lightning scar
    ctx.strokeStyle = '#f2c882';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(7.5, -13);
    ctx.lineTo(5.8, -9.8);
    ctx.lineTo(8.2, -9.3);
    ctx.lineTo(6.6, -6.2);
    ctx.stroke();

    // Round Gold-Rimmed Glasses
    ctx.strokeStyle = '#d9ae52';
    ctx.lineWidth = 1.9;
    ctx.fillStyle = 'rgba(220, 240, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(7.5, -0.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1.3, -0.8);
    ctx.lineTo(-4.5, -2.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(7.5, -0.5, 4.1, -Math.PI * 0.78, -Math.PI * 0.42);
    ctx.stroke();

    ctx.restore(); // head
    ctx.restore(); // torso
    ctx.restore(); // riding player
    return;
  }

  // ---- STANDING / KNEELING AT THE MOONLIT GAZEBO (NO WAND) ----
  const k = player.kneelProgress;
  const speedRatio = clamp(Math.abs(player.vx) / MAX_SPEED, 0, 1);
  const bob = Math.sin(player.runPhase * 2) * (speedRatio > 0.1 ? 3.5 * speedRatio : 1.0);

  // Soft ground shadow oval
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 3, 24, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.scale(player.facing, 1);

  const torsoLean = k > 0.05 ? 0.16 * k : speedRatio * 0.14;
  const hipY = -28 + k * 14;
  const legSwing = Math.sin(player.runPhase) * 14 * speedRatio;

  // Subtle warm amber rim glow on Harry during the romantic proposal!
  if (ambientWarmth > 0.2) {
    const rim = ctx.createRadialGradient(18, -50, 6, 18, -50, 68);
    rim.addColorStop(0, `rgba(255, 214, 122, ${0.22 * ambientWarmth})`);
    rim.addColorStop(1, 'rgba(255, 214, 122, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(18, -50, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs & boots
  if (k > 0.25) {
    ctx.strokeStyle = '#181c26';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, hipY);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-18, -4);
    ctx.stroke();

    ctx.strokeStyle = '#202634';
    ctx.beginPath();
    ctx.moveTo(4, hipY);
    ctx.lineTo(18, hipY + 3);
    ctx.lineTo(16, -2);
    ctx.stroke();

    ctx.fillStyle = '#2c221d';
    ctx.beginPath();
    ctx.ellipse(20, -2, 8.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-20, -5, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#161b26';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, hipY);
    ctx.lineTo(-3 - legSwing, -3);
    ctx.stroke();
    ctx.fillStyle = '#2a201b';
    ctx.beginPath();
    ctx.ellipse(1 - legSwing, -2.5, 7.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f2533';
    ctx.beginPath();
    ctx.moveTo(3, hipY);
    ctx.lineTo(3 + legSwing, -3);
    ctx.stroke();
    ctx.fillStyle = '#332620';
    ctx.beginPath();
    ctx.ellipse(7 + legSwing, -2.5, 8.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  // Billowing Dark Wizard Cloak Cape
  const flare = 12 + speedRatio * 20 + Math.sin(time * 4.5) * 3;
  const cloakGrad = ctx.createLinearGradient(-flare, -34, 10, 22);
  cloakGrad.addColorStop(0, '#0f141e');
  cloakGrad.addColorStop(0.65, '#192130');
  cloakGrad.addColorStop(1, '#111622');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.bezierCurveTo(-18 - flare * 0.6, -16, -24 - flare, 6, -18 - flare * 0.9, 20 - k * 8);
  ctx.quadraticCurveTo(-4, 24 - k * 8, 12, 16 - k * 6);
  ctx.lineTo(10, -34);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(175, 205, 232, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.bezierCurveTo(-18 - flare * 0.6, -16, -24 - flare, 6, -18 - flare * 0.9, 20 - k * 8);
  ctx.stroke();

  // Torso
  ctx.fillStyle = '#202634';
  drawRoundedPath(ctx, -11, -34, 22, 34, 9);
  ctx.fill();

  ctx.fillStyle = '#8b1e29';
  ctx.beginPath();
  ctx.moveTo(2, -33);
  ctx.lineTo(7, -23);
  ctx.lineTo(10, -33);
  ctx.closePath();
  ctx.fill();

  // Snug wrapped Gryffindor scarf collar
  ctx.fillStyle = '#9c1c28';
  drawRoundedPath(ctx, -13, -39, 27, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e6b249';
  ctx.fillRect(-7, -38.5, 4, 9);
  ctx.fillRect(3, -38.5, 4, 9);

  const kp = kissProgress;
  // Arms (presenting bouquet, embracing her during kiss, or warmly relaxed at side — no wand!)
  if (player.armPresentProgress > 0.15) {
    const ext = player.armPresentProgress;
    ctx.strokeStyle = '#18202f';
    ctx.lineWidth = 8.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.lineTo(24 + ext * 18, -26 - ext * 8);
    ctx.stroke();
    ctx.fillStyle = '#f2ccb0';
    ctx.beginPath();
    ctx.arc(25 + ext * 18, -26 - ext * 8, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kp > 0.08) {
    ctx.strokeStyle = '#18202f';
    ctx.lineWidth = 8.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.quadraticCurveTo(14, -20, 18 + kp * 14, -24 + kp * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2ccb0';
    ctx.beginPath();
    ctx.arc(19 + kp * 14, -24 + kp * 2, 3.9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#18202f';
    ctx.lineWidth = 8.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.lineTo(13, -12);
    ctx.stroke();
    ctx.fillStyle = '#f2ccb0';
    ctx.beginPath();
    ctx.arc(14, -11, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head tilted slightly upward during kneel OR leaning tenderly toward her during the kiss!
  ctx.save();
  ctx.translate(1 + kp * 5, -54 - kp * 1.5);
  ctx.rotate(-k * 0.14 + kp * 0.16);

  // Warm stylized face
  const skinGrad = ctx.createRadialGradient(4, -3, 2, 0, 0, 19);
  skinGrad.addColorStop(0, '#fae0cb');
  skinGrad.addColorStop(1, '#e8ba9b');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16.5, 17.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle cheek blush growing warmer during the kiss
  ctx.fillStyle = `rgba(235, 128, 122, ${0.28 + player.smileProgress * 0.25 + kp * 0.22})`;
  ctx.beginPath();
  ctx.ellipse(10, 4.5, 4.2, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive dark eye (closed peacefully & smiling during the kiss!)
  if (player.isBlinking || kp > 0.35) {
    ctx.strokeStyle = '#241c1a';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (kp > 0.35) {
      ctx.arc(7.5, -0.2, 3.4, Math.PI * 0.12, Math.PI * 0.88);
    } else {
      ctx.moveTo(4.5, -0.5);
      ctx.lineTo(10.5, -0.5);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e2c26';
    ctx.beginPath();
    ctx.ellipse(7.5, -1, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8.4, -2.2, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft smile / tender kiss expression
  ctx.strokeStyle = '#75463a';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kp > 0.6) {
    ctx.moveTo(10, 5.2);
    ctx.quadraticCurveTo(14.5, 4.8, 16.5, 3.8);
  } else {
    ctx.moveTo(5, 7.5);
    ctx.quadraticCurveTo(9, 10 + player.smileProgress * 2.2, 13, 6.8);
  }
  ctx.stroke();

  // Iconic tousled messy raven hair (layered curved storybook locks!)
  ctx.fillStyle = '#131620';
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.bezierCurveTo(-22, -8, -16, -24, -2, -23);
  ctx.quadraticCurveTo(6, -26, 12, -19);
  ctx.quadraticCurveTo(19, -18, 17, -7);
  ctx.quadraticCurveTo(13, -12, 8, -11);
  ctx.lineTo(5, -7);
  ctx.lineTo(1, -12);
  ctx.quadraticCurveTo(-8, -9, -10, 4);
  ctx.closePath();
  ctx.fill();

  // Extra wispy front bangs & messy back spike
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.quadraticCurveTo(-24, -14, -20, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.quadraticCurveTo(-6, -27, 4, -25);
  ctx.closePath();
  ctx.fill();

  // Subtle golden-soft lightning scar peeking gently above his glasses!
  ctx.strokeStyle = '#f2c882';
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(7.5, -13);
  ctx.lineTo(5.8, -9.8);
  ctx.lineTo(8.2, -9.3);
  ctx.lineTo(6.6, -6.2);
  ctx.stroke();

  // Iconic Round Gold-Rimmed Glasses with crisp lens glint!
  ctx.strokeStyle = '#d9ae52';
  ctx.lineWidth = 1.9;
  ctx.fillStyle = 'rgba(220, 240, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(7.5, -0.5, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1.3, -0.8);
  ctx.lineTo(-4.5, -2.5);
  ctx.stroke();
  // Specular curved crescent glint
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(7.5, -0.5, 4.1, -Math.PI * 0.78, -Math.PI * 0.42);
  ctx.stroke();

  ctx.restore(); // head
  ctx.restore(); // torso
  ctx.restore(); // player
}

function drawScarfRibbon() {
  const nodes = player.scarf;
  if (nodes.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1];
    const b = nodes[i];
    const isGold = i % 2 === 0;
    ctx.strokeStyle = isGold ? '#e7b44b' : '#9e1c29';
    ctx.lineWidth = lerp(9.5, 6.8, i / nodes.length);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Tiny swinging golden fringe tassels at the scarf tail
  const tail = nodes[nodes.length - 1];
  const prev = nodes[nodes.length - 2];
  const ang = Math.atan2(tail.y - prev.y, tail.x - prev.x);
  ctx.strokeStyle = '#f2cc6f';
  ctx.lineWidth = 1.6;
  [-2.5, 0, 2.5].forEach((off) => {
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y + off * 0.6);
    ctx.lineTo(tail.x + Math.cos(ang + off * 0.08) * 6, tail.y + Math.sin(ang + off * 0.08) * 6);
    ctx.stroke();
  });

  ctx.restore();
}

function drawPartner() {
  if (partner.x < camera.x - 150 || partner.x > camera.x + view.worldW + 150) return;

  const sway = Math.sin(time * 1.55) * 2.2;
  const breath = Math.sin(time * 2.1) * 1.2;
  const joyHop = partner.joyProgress > 0.1 ? Math.abs(Math.sin(time * 4.2)) * 4.5 * partner.joyProgress : 0;
  const hairWave = Math.sin(time * 2.0) * 6;

  // Soft shadow on gazebo dais
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(partner.x, partner.y + 3, 21, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(partner.x, partner.y - joyHop);
  ctx.scale(-1, 1); // Facing left tenderly toward Harry!

  // Soft golden luminous halo behind her during proposal & joy!
  const auraAlpha = 0.12 + ambientWarmth * 0.28 + partner.joyProgress * 0.22;
  const aura = ctx.createRadialGradient(0, -52, 6, 0, -52, 74);
  aura.addColorStop(0, `rgba(255, 224, 148, ${auraAlpha})`);
  aura.addColorStop(1, 'rgba(255, 224, 148, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -52, 74, 0, Math.PI * 2);
  ctx.fill();

  // Flowing back wavy chestnut-dark hair swaying gently in the moonlit breeze
  ctx.fillStyle = '#2d1c19';
  ctx.beginPath();
  ctx.moveTo(-12, -88 + breath);
  ctx.bezierCurveTo(-24, -74, -28 - hairWave * 0.4, -46, -22 - hairWave, -28);
  ctx.quadraticCurveTo(-8, -22, 4, -36);
  ctx.closePath();
  ctx.fill();

  // Cozy ankle boots
  ctx.fillStyle = '#2c1f1c';
  ctx.beginPath();
  ctx.ellipse(-2, -3, 7, 3.8, 0, 0, Math.PI * 2);
  ctx.ellipse(8, -2.5, 7.6, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#1f2330';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(-4, -4);
  ctx.moveTo(5, -22);
  ctx.lineTo(5, -4);
  ctx.stroke();

  // Graceful pleated flowing coat/skirt (emerald velvet with golden rim)
  const skirtGrad = ctx.createLinearGradient(-16, -42, 16, -12);
  skirtGrad.addColorStop(0, '#133b37');
  skirtGrad.addColorStop(0.55, '#1e544c');
  skirtGrad.addColorStop(1, '#102e2b');
  ctx.fillStyle = skirtGrad;
  ctx.beginPath();
  ctx.moveTo(-9, -42 + breath);
  ctx.bezierCurveTo(-18 - sway * 0.6, -28, -22 - sway, -18, -20 - sway, -11);
  ctx.quadraticCurveTo(0, -7, 19 - sway * 0.3, -12);
  ctx.bezierCurveTo(16, -26, 12, -34, 9, -42 + breath);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 206, 128, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-19 - sway, -11.5);
  ctx.quadraticCurveTo(0, -7.5, 18 - sway * 0.3, -12.5);
  ctx.stroke();

  // Cozy winter velvet knit torso
  const coatGrad = ctx.createLinearGradient(-12, -68, 12, -38);
  coatGrad.addColorStop(0, '#1b4f48');
  coatGrad.addColorStop(1, '#123834');
  ctx.fillStyle = coatGrad;
  drawRoundedPath(ctx, -10.5, -67 + breath, 21, 29, 9);
  ctx.fill();

  // Warm cream & gold knit scarf collar
  ctx.fillStyle = '#efe2c6';
  drawRoundedPath(ctx, -11, -71 + breath, 23, 9.5, 4.5);
  ctx.fill();
  ctx.fillStyle = '#dfb04b';
  ctx.fillRect(2, -70.5 + breath, 3.5, 8.5);
  // Scarf drape
  ctx.fillStyle = '#e5d4b4';
  ctx.beginPath();
  ctx.moveTo(4, -63 + breath);
  ctx.lineTo(10, -63 + breath);
  ctx.quadraticCurveTo(11 + hairWave * 0.25, -52, 9 + hairWave * 0.3, -44);
  ctx.lineTo(3 + hairWave * 0.25, -45);
  ctx.closePath();
  ctx.fill();

  // Expressive arms: gently clasped -> rising toward her heart -> embracing him during the kiss!
  ctx.strokeStyle = '#184741';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const heartLift = partner.surpriseProgress;
  const openJoy = partner.joyProgress;
  const kp = kissProgress;
  const handX = lerp(lerp(lerp(9, 12, heartLift), 20, openJoy), 18, kp);
  const handY = lerp(lerp(lerp(-47, -59, heartLift), -61, openJoy), -59, kp) + breath;
  ctx.beginPath();
  ctx.moveTo(4, -60 + breath);
  ctx.quadraticCurveTo(14, -50 + breath, handX, handY);
  ctx.stroke();

  ctx.fillStyle = '#f6d6bf';
  ctx.beginPath();
  ctx.arc(handX, handY, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Head leans softly toward Harry for their kiss!
  ctx.save();
  ctx.translate(1 + kp * 4.5, -86 + breath + kp * 1.5);
  ctx.rotate(heartLift * 0.08 - openJoy * 0.05 + kp * 0.14);

  const skin = ctx.createRadialGradient(3, -3, 2, 0, 0, 17);
  skin.addColorStop(0, '#fde5d2');
  skin.addColorStop(1, '#ecc2a6');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15.2, 16.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm rosy blush growing sweetly as they kiss
  ctx.fillStyle = `rgba(238, 120, 126, ${0.32 + heartLift * 0.25 + openJoy * 0.12 + kp * 0.2})`;
  ctx.beginPath();
  ctx.ellipse(8.5, 4, 4.4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyes (softly closed smiling during kiss!)
  if (partner.isBlinking || openJoy > 0.6 || kp > 0.35) {
    ctx.strokeStyle = '#33201b';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (kp > 0.35) {
      ctx.arc(7, -0.2, 3.3, Math.PI * 0.12, Math.PI * 0.88);
    } else if (openJoy > 0.6) {
      ctx.arc(7, 0.5, 3.4, Math.PI * 1.1, Math.PI * 1.9);
    } else {
      ctx.moveTo(4, -0.5);
      ctx.lineTo(10, -0.5);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.ellipse(7, -1, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(7.8, -2.2, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant smile / sweet kiss expression
  ctx.strokeStyle = '#8b4e43';
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kp > 0.6) {
    ctx.moveTo(9, 4.8);
    ctx.quadraticCurveTo(13, 4.6, 15.2, 3.6);
  } else {
    ctx.moveTo(4.5, 6.8);
    ctx.quadraticCurveTo(8.5, 9.6 + heartLift * 2 + openJoy * 2.2, 12.2, 6.2);
  }
  ctx.stroke();

  // Stylish crown hair & side framing wave
  ctx.fillStyle = '#33201c';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.bezierCurveTo(-19, -10, -14, -22, 0, -21);
  ctx.bezierCurveTo(12, -21, 17, -13, 14, -4);
  ctx.quadraticCurveTo(8, -12, -2, -10);
  ctx.quadraticCurveTo(-8, -4, -6, 12);
  ctx.closePath();
  ctx.fill();

  // Soft warm highlight ribbon across hair + tiny glowing golden star hairpin!
  ctx.strokeStyle = 'rgba(210, 168, 128, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -4, 14, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();

  ctx.fillStyle = '#ffe594';
  drawFourPointStar(ctx, -6, -9, 4.2);

  ctx.restore(); // head
  ctx.restore(); // partner

  // Warm golden-rose glow & sweet little pulsing heart right above their kiss!
  if (kissProgress > 0.55) {
    const ka = clamp((kissProgress - 0.55) / 0.45, 0, 1);
    const kx = (player.x + partner.x) * 0.5;
    const ky = GROUND_Y - 102;
    const kGlow = ctx.createRadialGradient(kx, ky + 6, 4, kx, ky + 6, 62);
    kGlow.addColorStop(0, `rgba(255, 224, 152, ${0.42 * ka})`);
    kGlow.addColorStop(0.5, `rgba(248, 166, 158, ${0.2 * ka})`);
    kGlow.addColorStop(1, 'rgba(248, 166, 158, 0)');
    ctx.fillStyle = kGlow;
    ctx.beginPath();
    ctx.arc(kx, ky + 6, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = ka * (0.85 + 0.15 * Math.sin(time * 4.5));
    ctx.shadowColor = 'rgba(255, 200, 120, 0.9)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffe09b';
    drawHeart(ctx, kx, ky - 24 + Math.sin(time * 3.0) * 4, 13 + Math.sin(time * 4.5) * 1.5, 0);
    ctx.restore();
  }
}

/* ============================================================================
 *  WAND TRAIL, PARTICLES, FIREWORKS, HEARTS & CINEMATIC LIGHTING
 * ============================================================================ */
function drawBroomTrail() {
  const tr = player.broomTrail;
  if (tr.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < tr.length; i++) {
    const a = tr[i - 1];
    const b = tr[i];
    const age = clamp(1 - b.life / 0.58, 0, 1);
    const ratio = (i / tr.length) * age;
    ctx.strokeStyle = `rgba(255, 224, 128, ${ratio * 0.52})`;
    ctx.lineWidth = ratio * 8.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 248, 212, ${ratio * 0.6})`;
    ctx.lineWidth = ratio * 2.8;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticlesAndFX() {
  // Fireworks behind sparkles
  for (const fw of fireworks) {
    const p = fw.life / fw.maxLife;
    const alpha = Math.pow(1 - p, 1.35);
    ctx.save();
    for (const sp of fw.sparks) {
      if (sp.trail.length > 1) {
        ctx.strokeStyle = fw.color;
        ctx.globalAlpha = alpha * 0.45;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fw.x + sp.trail[0].x, fw.y + sp.trail[0].y);
        for (let k = 1; k < sp.trail.length; k++) {
          ctx.lineTo(fw.x + sp.trail[k].x, fw.y + sp.trail[k].y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fw.color;
      ctx.beginPath();
      ctx.arc(fw.x + sp.x, fw.y + sp.y, sp.r * (1 - p * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rising golden sky lanterns
  for (const sl of skyLanterns) {
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.scale(sl.scale, sl.scale);
    ctx.globalAlpha = sl.alpha;

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    halo.addColorStop(0, 'rgba(255, 222, 134, 0.48)');
    halo.addColorStop(1, 'rgba(255, 174, 76, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(0, 3, 1, 0, 0, 12);
    g.addColorStop(0, '#fffbef');
    g.addColorStop(0.6, '#ffd272');
    g.addColorStop(1, '#d97d26');
    ctx.fillStyle = g;
    drawRoundedPath(ctx, -7, -9, 14, 18, 5);
    ctx.fill();
    ctx.restore();
  }

  // Magical sparkle particles
  for (const p of particles) {
    const t = p.life / p.maxLife;
    const alpha = Math.pow(1 - t, 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.star) {
      drawFourPointStar(ctx, p.x, p.y, p.size * 1.9, p.phase + t * 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Fluttering celebration confetti
  for (const c of confetti) {
    const t = c.life / c.maxLife;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.pow(1 - t, 1.15);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.rot * 2)));
    ctx.restore();
  }

  // Golden floating hearts
  for (const h of floatingHearts) {
    const t = h.life / h.maxLife;
    const alpha = Math.min(1, t * 5) * Math.pow(1 - t, 1.25);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(255, 212, 112, 0.72)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = h.color;
    drawHeart(ctx, h.x, h.y, h.size, h.rot);
    ctx.restore();
  }
}

function drawFireflies() {
  for (const f of fireflies) {
    if (f.x < camera.x - 40 || f.x > camera.x + view.worldW + 40) continue;
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase));
    const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.r * 6.5);
    g.addColorStop(0, `rgba(255, 236, 152, ${0.85 * pulse})`);
    g.addColorStop(0.4, `rgba(248, 200, 92, ${0.28 * pulse})`);
    g.addColorStop(1, 'rgba(248, 200, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 250, 218, ${pulse})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCinematicLighting() {
  // Delicate moonlight vignette framing the scene without hiding any magic
  const cx = view.worldW * 0.5;
  const cy = WORLD_H * 0.48;
  const outer = Math.max(view.worldW, view.bottomY - view.topOffset) * 0.74;
  const vig = ctx.createRadialGradient(cx, cy, outer * 0.38, cx, cy, outer);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(4, 7, 16, ${0.44 - celebrationGlow * 0.14})`);
  ctx.fillStyle = vig;
  ctx.fillRect(-10, view.topOffset - 10, view.worldW + 20, view.bottomY - view.topOffset + 20);
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255,
    ag = (pa >> 8) & 255,
    ab = pa & 255;
  const br = (pb >> 16) & 255,
    bg = (pb >> 8) & 255,
    bb = pb & 255;
  const r = Math.round(lerp(ar, br, t));
  const g = Math.round(lerp(ag, bg, t));
  const bl = Math.round(lerp(ab, bb, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

/* ============================================================================
 *  MAIN ANIMATION LOOP & BOOTSTRAP
 * ============================================================================ */
let lastTimestamp = 0;

function loop(ts) {
  if (!lastTimestamp) lastTimestamp = ts;
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTimestamp) / 1000));
  lastTimestamp = ts;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

// Smoothly bootstrap the world and lift the cinematic intro curtain
applyConfigText();
buildWorld();
resetRun();

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    introCurtain.classList.add('revealed');
  });
});

requestAnimationFrame(loop);
