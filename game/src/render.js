// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour.
// An autumn farm at sunset: gradient sky, low sun, drifting clouds, a red barn and rolling
// hills in parallax, a fence line, hay bales, falling leaves, and the farm gate far ahead.
// The turkey runs with a flapping, squash-and-stretch stride; the farmer lumbers behind it.
import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, LIVES, PALETTE, PLAYER_X } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 640, top: 138, line: 34, bottom: 74 };
const HEART = 22;

/** Deterministic scenery: clouds, hills, fence posts, hay bales and leaves keyed off scroll. */
const CLOUDS = [
  { x: 120, y: 90, scale: 1.0, speed: 0.12 },
  { x: 480, y: 60, scale: 0.7, speed: 0.12 },
  { x: 820, y: 110, scale: 1.25, speed: 0.12 },
  { x: 1120, y: 70, scale: 0.85, speed: 0.12 },
];
const LEAVES = [];
for (let i = 0; i < 26; i += 1) {
  LEAVES.push({
    x: (i * 173) % 1280,
    y: (i * 97) % 560,
    size: 7 + (i % 3) * 2,
    drift: 18 + (i % 5) * 7,
    fall: 22 + (i % 4) * 9,
    color: PALETTE.leaf[i % PALETTE.leaf.length],
    phase: i * 0.7,
  });
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  let skyGradient = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    skyGradient = null;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(time) {
    if (skyGradient === null) {
      skyGradient = context.createLinearGradient(0, 0, 0, FIELD.height);
      skyGradient.addColorStop(0, PALETTE.skyTop);
      skyGradient.addColorStop(0.55, PALETTE.skyMid);
      skyGradient.addColorStop(1, PALETTE.skyBottom);
    }
    context.fillStyle = skyGradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low autumn sun with a soft halo.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1050, 150, 46, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.25;
    context.beginPath();
    context.arc(1050, 150, 78, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    // Clouds drift slowly with the wind, independent of the run.
    context.fillStyle = PALETTE.cloud;
    for (const cloud of CLOUDS) {
      const cx = (((cloud.x + time * 12 * cloud.speed) % 1500) + 1500) % 1500 - 110;
      context.beginPath();
      context.ellipse(cx, cloud.y, 62 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
      context.ellipse(cx + 34 * cloud.scale, cloud.y + 6, 44 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
      context.ellipse(cx - 36 * cloud.scale, cloud.y + 8, 40 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHills(scroll) {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY - 96);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const sx = x - ((scroll * 0.15) % 320);
      context.lineTo(sx, FIELD.groundY - 96 - Math.sin((x + scroll * 0.15) * 0.004) * 34);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.lineTo(0, FIELD.groundY);
    context.closePath();
    context.fill();
    // The red barn sits on the far hill, sliding past slowly.
    const barnX = 900 - ((scroll * 0.15) % 2400);
    if (barnX > -260 && barnX < FIELD.width + 40) {
      context.fillStyle = PALETTE.barn;
      context.fillRect(barnX, FIELD.groundY - 210, 190, 122);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(barnX - 12, FIELD.groundY - 210);
      context.lineTo(barnX + 95, FIELD.groundY - 268);
      context.lineTo(barnX + 202, FIELD.groundY - 210);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.barnTrim;
      context.lineWidth = 5;
      context.strokeRect(barnX + 68, FIELD.groundY - 158, 54, 70);
      context.beginPath();
      context.moveTo(barnX + 68, FIELD.groundY - 158);
      context.lineTo(barnX + 122, FIELD.groundY - 88);
      context.moveTo(barnX + 122, FIELD.groundY - 158);
      context.lineTo(barnX + 68, FIELD.groundY - 88);
      context.stroke();
    }
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY - 34);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 34 - Math.sin((x + scroll * 0.35) * 0.006) * 18);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.lineTo(0, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawGround(scroll, time) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.groundY - 4, FIELD.width, 6);
    // Fence posts and rails scrolling at full speed, plus hay bales every stretch.
    context.fillStyle = PALETTE.fence;
    const spacing = 130;
    const offset = scroll % spacing;
    for (let x = -offset; x < FIELD.width + spacing; x += spacing) {
      context.fillRect(x, FIELD.groundY - 52, 10, 52);
    }
    context.fillRect(0, FIELD.groundY - 46, FIELD.width, 7);
    context.fillRect(0, FIELD.groundY - 26, FIELD.width, 7);
    for (let x = 420 - (scroll % 900); x < FIELD.width; x += 900) {
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.arc(x, FIELD.groundY - 6, 34, Math.PI, 0);
      context.fill();
      context.strokeStyle = '#b57e1e';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, FIELD.groundY - 6, 22, Math.PI, 0);
      context.stroke();
      context.fillStyle = PALETTE.fence;
    }
    // Falling autumn leaves, deterministic so screenshots repeat.
    for (const leaf of LEAVES) {
      const lx = (leaf.x - scroll * 0.55 + Math.sin(time * 1.4 + leaf.phase) * leaf.drift + 2560) % 1280;
      const ly = (leaf.y + time * leaf.fall) % 620;
      context.save();
      context.translate(lx, ly);
      context.rotate(Math.sin(time * 2 + leaf.phase) * 0.9);
      context.fillStyle = leaf.color;
      context.beginPath();
      context.ellipse(0, 0, leaf.size, leaf.size * 0.45, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // The farm gate: the finish line, visible as the turkey nears escape.
    // (Drawn by drawGate when the run is almost over; see drawField.)
  }

  function drawGate(state) {
    const remaining = ESCAPE_DISTANCE - state.distance;
    if (remaining > 260) return;
    const gateX = FIELD.width - 120 + remaining * 2.2;
    if (gateX < -80 || gateX > FIELD.width + 80) return;
    context.fillStyle = PALETTE.fence;
    context.fillRect(gateX - 8, FIELD.groundY - 170, 14, 170);
    context.fillRect(gateX + 96, FIELD.groundY - 170, 14, 170);
    context.fillRect(gateX - 8, FIELD.groundY - 170, 118, 14);
    context.fillStyle = PALETTE.panelEdge;
    text('FREEDOM', gateX + 51, FIELD.groundY - 182, 26, PALETTE.panelEdge, 'center', true);
  }

  /** The turkey: fan tail, plump body, head and wattle; legs blur in a run cycle. */
  function drawTurkey(player, time) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const squash = player.grounded ? 1 + Math.sin(player.runPhase * 2) * 0.05 : 1.12;
    const stretch = player.grounded ? 1 - Math.sin(player.runPhase * 2) * 0.04 : 0.92;
    context.save();
    context.translate(cx, base);
    context.scale(stretch, squash);
    context.translate(-cx, -base);
    // Tail fan, five feathers fanning up behind.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.34 + (player.grounded ? Math.sin(player.runPhase) * 0.05 : 0.12);
      context.save();
      context.translate(cx - 8, base - 26);
      context.rotate(angle + Math.PI / 2);
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.ellipse(0, -30, 13, 32, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255,240,200,0.55)';
      context.beginPath();
      context.ellipse(0, -52, 5, 8, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - 30, 30, 32, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(cx - 6, base - 18, 20, 18, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping while airborne, tucked while running.
    const flap = player.grounded ? Math.sin(player.runPhase * 2) * 6 : -16 - Math.sin(time * 18) * 8;
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(cx - 4, base - 30 + flap * 0.3, 20, 13, -0.5 + flap * 0.02, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle and a panicked eye.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 22, base - 62, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 33, base - 64);
    context.lineTo(cx + 48, base - 59);
    context.lineTo(cx + 33, base - 55);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(cx + 30, base - 50, 5, 9, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#241a12';
    context.beginPath();
    context.arc(cx + 26, base - 65, 3, 0, Math.PI * 2);
    context.fill();
    // Legs: two-step run cycle, tucked when ducking or flying.
    if (player.grounded && !player.ducking) {
      const swing = Math.sin(player.runPhase) * 12;
      context.strokeStyle = PALETTE.beak;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx - 8, base - 6);
      context.lineTo(cx - 8 + swing, base + 2);
      context.moveTo(cx + 8, base - 6);
      context.lineTo(cx + 8 - swing, base + 2);
      context.stroke();
    }
    context.restore();
  }

  /** The farmer: straw hat, red-checked shirt, overalls, apron, and a carving fork in hand. */
  function drawFarmer(state, time) {
    const gap = state.farmerGap;
    const fx = PLAYER_X - gap - FARMER.width;
    if (fx + FARMER.width < -40) return;
    const fy = FIELD.groundY - FARMER.height;
    const bob = Math.abs(Math.sin(time * 9)) * 5;
    context.save();
    context.translate(fx, fy - bob);
    // Legs.
    const swing = Math.sin(time * 9) * 14;
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(28, 78);
    context.lineTo(28 + swing, 106);
    context.moveTo(48, 78);
    context.lineTo(48 - swing, 106);
    context.stroke();
    // Overalls and shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(18, 44, 42, 38);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(14, 30, 50, 22);
    context.fillStyle = '#e8e0c8';
    context.fillRect(24, 46, 30, 30);
    // Arm reaching forward with the carving fork.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(58, 38);
    context.lineTo(84, 52);
    context.stroke();
    context.strokeStyle = PALETTE.knife;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(84, 52);
    context.lineTo(98, 58);
    context.moveTo(84, 52);
    context.lineTo(96, 46);
    context.stroke();
    // Head, moustache and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(40, 16, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a6a42';
    context.fillRect(30, 18, 20, 5);
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(40, 4, 26, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(24, -10, 32, 12);
    context.restore();
    // "HE'S COMING" warning when the farmer is dangerously close.
    if (gap < 90) {
      const blink = Math.floor(time * 4) % 2 === 0;
      if (blink) text('HE\'S RIGHT BEHIND YOU!', PLAYER_X + 130, FIELD.groundY - 190, 24, '#ff5340', 'center', true);
    }
  }

  function drawOven(item, time) {
    const flicker = 0.7 + Math.sin(time * 11 + item.x * 0.05) * 0.3;
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 12, item.y + 18, item.width - 24, item.height - 34);
    context.fillStyle = `rgba(255,123,36,${flicker})`;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height - 22, 26, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffd97d';
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height - 20, 12, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Danger chevrons above the oven, telegraphing the hazard.
    context.fillStyle = '#ff5340';
    context.beginPath();
    context.moveTo(item.x + item.width / 2 - 14, item.y - 34);
    context.lineTo(item.x + item.width / 2 + 14, item.y - 34);
    context.lineTo(item.x + item.width / 2, item.y - 12);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff3e0';
    text('!', item.x + item.width / 2, item.y - 16, 20, '#fff3e0', 'center', true);
    // Heat shimmer lines.
    context.strokeStyle = 'rgba(255,180,90,0.6)';
    context.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const hx = item.x + 20 + i * 28;
      context.beginPath();
      context.moveTo(hx, item.y - 44);
      context.quadraticCurveTo(hx + 6, item.y - 56, hx, item.y - 66);
      context.stroke();
    }
  }

  function drawKnife(item, time) {
    const spin = Math.sin(time * 6 + item.x * 0.02) * 0.12;
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(spin);
    context.fillStyle = PALETTE.knifeEdge;
    context.beginPath();
    context.moveTo(-item.width / 2, -6);
    context.lineTo(item.width / 2 - 26, -6);
    context.lineTo(item.width / 2, 0);
    context.lineTo(item.width / 2 - 26, 8);
    context.lineTo(-item.width / 2, 8);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.handle;
    context.fillRect(-item.width / 2 - 22, -7, 26, 16);
    context.fillStyle = '#ffd97d';
    context.fillRect(-item.width / 2 - 22, -7, 4, 16);
    context.restore();
    // Glint warning above a knife that is about to cross the turkey.
    if (item.x > PLAYER_X - 60 && item.x < PLAYER_X + 420) {
      context.fillStyle = '#ff5340';
      text('DUCK!', item.x + item.width / 2, item.y - 18, 22, '#ff5340', 'center', true);
    }
  }

  function drawCorn(item, time) {
    const bobY = Math.sin(item.bob) * 5;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bobY;
    context.fillStyle = item.golden ? '#ffe066' : PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 12, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c98f1b';
    context.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(cx + i * 5, cy - 12);
      context.lineTo(cx + i * 5, cy + 12);
      context.stroke();
    }
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 10, cy + 8);
    context.lineTo(cx - 18, cy + 24);
    context.lineTo(cx - 2, cy + 16);
    context.closePath();
    context.fill();
    if (item.golden) {
      context.fillStyle = 'rgba(255,224,102,0.8)';
      context.beginPath();
      context.arc(cx, cy, 22 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawField(state, time) {
    drawSky(time);
    drawHills(state.scroll);
    drawGround(state.scroll, time);
    drawGate(state);
    for (const item of state.pickups) {
      if (item.active) drawCorn(item, time);
    }
    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_OVEN) drawOven(item, time);
      else if (item.kind === KIND_FENCE) {
        context.fillStyle = PALETTE.fence;
        context.fillRect(item.x, item.y, item.width, item.height);
        context.fillRect(item.x - 6, item.y - 8, item.width + 12, 10);
        context.fillStyle = '#8a5a30';
        context.fillRect(item.x, item.y + 18, item.width, 6);
      } else if (item.kind === KIND_KNIFE) drawKnife(item, time);
    }
    drawFarmer(state, time);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, time);
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    // Score top-left, distance top-centre, lives top-right as hearts.
    text(scoreLabel(Math.floor(state.score)), 24, 18, 30, PALETTE.text, 'left', true);
    const metres = Math.floor(state.distance);
    const remaining = Math.max(0, ESCAPE_DISTANCE - metres);
    text(distanceLabel(`${metres}m  ·  ${remaining}m to the gate`), FIELD.width / 2, 22, 24, PALETTE.text, 'center', true);
    const firstHeart = FIELD.width - 24 - LIVES * (HEART + 8) + 8;
    for (let life = 0; life < LIVES; life += 1) {
      const hx = firstHeart + life * (HEART + 8);
      context.fillStyle = life < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      context.beginPath();
      context.moveTo(hx + 11, 42);
      context.bezierCurveTo(hx, 30, hx - 2, 22, hx + 11, 30);
      context.bezierCurveTo(hx + 24, 22, hx + 22, 30, hx + 11, 42);
      context.fill();
    }
    // Progress bar to the farm gate under the distance line.
    const barWidth = 260;
    const bx = FIELD.width / 2 - barWidth / 2;
    context.fillStyle = 'rgba(43,29,18,0.55)';
    context.fillRect(bx, 56, barWidth, 8);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(bx, 56, barWidth * Math.min(1, state.distance / ESCAPE_DISTANCE), 8);
    // Controls reminder, bottom-left, small.
    text('SPACE jump  ·  ↓ duck  ·  P pause', 24, FIELD.height - 34, 18, 'rgba(255,243,224,0.75)', 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(43,29,18,0.88)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.panelEdge, 'center', true);
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. You are the dinner.',
    'Outrun the farmer for 1500m to the farm gate.',
    'Jump the ovens and fences. Duck the carving knives.',
    'Grab corn for points. Golden corn is worth 25.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const CAUGHT_LINES = ['', '', 'The farmer caught up. Dinner is served.'];
  const WIN_LINES = ['', '', 'You slipped through the farm gate. Free!'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, time);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press SPACE or click to run for it!');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    else if (screen === SCREEN_OVER) {
      CAUGHT_LINES[0] = finalLabel(Math.floor(state.score));
      CAUGHT_LINES[1] = `You ran ${Math.floor(state.distance)}m of 1500m.  ${bestLabel(best)}`;
      drawPanel('CAUGHT FOR DINNER', CAUGHT_LINES, 'Press SPACE or click to run again');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = finalLabel(Math.floor(state.score));
      WIN_LINES[1] = `You ran all 1500m!  ${bestLabel(best)}`;
      drawPanel('ESCAPED!', WIN_LINES, 'Press SPACE or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
