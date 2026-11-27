// The game's rules and state, with no drawing and no browser in it: a side-scrolling escape
// runner. The turkey auto-runs right; ovens, fences and flying carving knives scroll in from
// the right, corn bobs above the ground, and the farmer chases from the left. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.
import { CORN, DISTANCE_POINTS, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLE, PLAYER, PLAYER_X, POOL_SIZE } from './config.js';

export const KIND_OVEN = 0;
export const KIND_FENCE = 1;
export const KIND_KNIFE = 2;
export const KIND_CORN = 3;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;

/** Sizes per obstacle kind: [width, height, y offset from the ground (negative = floats)]. */
const SIZES = {
  oven: [72, 84, 0],
  fence: [64, 52, 0],
  knife: [110, 30, -110],
};
const KIND_BY_NAME = { oven: KIND_OVEN, fence: KIND_FENCE, knife: KIND_KNIFE };

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * The turkey's hitbox is narrower than its drawing (the tail fan and beak do not count),
 * so a jump that visually clears an oven is not punished for a feather's width.
 */
function hitbox(player) {
  return { x: player.x + 12, y: player.y, width: player.width - 24, height: player.height };
}

export function createWorld(random) {
  const player = {
    x: PLAYER_X,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    grounded: true,
    ducking: false,
    invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_OVEN, x: 0, y: 0, width: 0, height: 0, passed: false });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0, golden: false, bob: 0 });
  }
  const state = {
    player,
    obstacles,
    pickups,
    score: 0,
    distance: 0,
    lives: LIVES,
    farmerGap: FARMER.startGap,
    speed: OBSTACLE.speedStart,
    elapsed: 0,
    obstacleTimer: 0,
    cornTimer: 0,
    cornCount: 0,
    scroll: 0,
  };

  function reset() {
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.grounded = true;
    player.ducking = false;
    player.invulnerable = 0;
    player.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.farmerGap = FARMER.startGap;
    state.speed = OBSTACLE.speedStart;
    state.elapsed = 0;
    state.obstacleTimer = 0.9;
    state.cornTimer = 0.6;
    state.cornCount = 0;
    state.scroll = 0;
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) {
      if (!obstacles[index].active) return obstacles[index];
    }
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) {
      if (!pickups[index].active) return pickups[index];
    }
    return null;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const kind = OBSTACLE.kinds[Math.floor(random() * OBSTACLE.kinds.length)];
    const size = SIZES[kind];
    item.active = true;
    item.kind = KIND_BY_NAME[kind];
    item.width = size[0];
    item.height = size[1];
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY + size[2] - size[1];
    item.passed = false;
  }

  function spawnCorn() {
    const item = freePickup();
    if (item === null) return;
    state.cornCount += 1;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = FIELD.width + 40;
    // Corn floats at jump height or just above the ground, alternating, so both moves pay off.
    item.y = FIELD.groundY - (state.cornCount % 2 === 0 ? 150 : 52) - CORN.size / 2;
    item.golden = state.cornCount % CORN.goldenEvery === 0;
    item.bob = random() * Math.PI * 2;
  }

  /** Current scroll speed: starts easy, grows with distance, caps out. */
  function speed() {
    return Math.min(OBSTACLE.speedMax, OBSTACLE.speedStart + OBSTACLE.speedPerMetre * state.distance);
  }

  function obstacleInterval() {
    const shrink = Math.max(OBSTACLE.intervalMin, OBSTACLE.interval - state.distance * 0.00025);
    return shrink;
  }

  /**
   * One fixed step. `jump` is a one-shot press, `duck` is held. With `harmless` set (the title
   * screen's backdrop) the turkey runs and things scroll, but nothing can hurt it and nothing
   * scores. Returns EVENT_* bit flags.
   */
  function step(dt, jump, duck, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.speed = speed();
    const metres = (state.speed * dt) / 24;
    state.distance += metres;
    state.scroll += state.speed * dt;
    if (!harmless) state.score += metres * DISTANCE_POINTS;

    // The turkey: jump, gravity, land, duck. Ducking while airborne fast-falls.
    player.ducking = duck && player.grounded;
    player.height = player.ducking ? PLAYER.duckHeight : PLAYER.height;
    if (jump && player.grounded) {
      player.vy = -PLAYER.jumpVelocity;
      player.grounded = false;
      player.ducking = false;
      player.height = PLAYER.height;
    }
    if (!player.grounded) {
      if (duck) player.vy += PLAYER.gravity * 1.6 * dt;
      else player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.grounded = true;
      }
    } else {
      player.y = FIELD.groundY - player.height;
    }
    player.runPhase += dt * (player.grounded ? state.speed / 34 : 4);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // The farmer: drifts back when the turkey runs clean, lunges forward on every stumble.
    if (!harmless) {
      state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 14 * dt);
      if (state.farmerGap <= FARMER.catchGap) {
        events |= EVENT_CAUGHT;
        return events;
      }
    }

    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval() + random() * 0.35;
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }

    for (let index = 0; index < obstacles.length; index += 1) {
      const item = obstacles[index];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      // A knife only hits a standing turkey: ducking slides clean under it.
      if (item.kind === KIND_KNIFE && player.ducking) {
        if (!item.passed && item.x + item.width < player.x) item.passed = true;
        continue;
      }
      if (!overlaps(item, hitbox(player))) {
        if (!item.passed && item.x + item.width < player.x) {
          item.passed = true;
          state.score += 5;
        }
        continue;
      }
      if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.farmerGap -= FARMER.stumbleClose;
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0 || state.farmerGap <= FARMER.catchGap) {
          events |= EVENT_CAUGHT;
          return events;
        }
      }
    }

    for (let index = 0; index < pickups.length; index += 1) {
      const item = pickups[index];
      if (!item.active) continue;
      item.x -= state.speed * dt;
      item.bob += dt * 5;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (!overlaps(item, player)) continue;
      item.active = false;
      state.score += item.golden ? CORN.goldenPoints : CORN.points;
      events |= EVENT_CORN;
    }

    if (!harmless && state.distance >= ESCAPE_DISTANCE) events |= EVENT_ESCAPED;
    return events;
  }

  reset();
  return { state, reset, step };
}
