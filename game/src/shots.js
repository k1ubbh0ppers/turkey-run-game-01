// The screenshot scenes behind ?shot=start|play|end|action. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (jump
// the ground hazards, duck the knives, grab the corn), so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { FIELD, PLAYER_X, STEP } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 18;
const ACTION_SECONDS = 11;
const END_LIMIT_SECONDS = 600;
/** How far ahead, in px, the autopilot reacts: the play scene jumps in time; the end scene
 * never reacts, so it is caught out once the hazards speed up, as a hurried player is. */
const JUMP_AHEAD = 150;
const DUCK_AHEAD = 300;

/** The next ground hazard or flying knife ahead of the turkey, if any. */
function nextHazard(state) {
  let best = null;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const item = state.obstacles[index];
    if (!item.active || item.x + item.width < PLAYER_X) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** Jump ground hazards, duck knives, otherwise stay on the ground. */
function autopilot(state) {
  const hazard = nextHazard(state);
  if (hazard === null) return { jump: false, duck: false };
  const gap = hazard.x - (PLAYER_X + 64);
  if (hazard.kind === KIND_KNIFE) {
    return { jump: false, duck: gap < DUCK_AHEAD };
  }
  return { jump: gap < JUMP_AHEAD && state.player.grounded, duck: false };
}

/**
 * Set `world` to the named scene (start, play, action or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'action') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, false, false, true);
    }
    world.state.player.invulnerable = 0;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A player who never jumps or ducks: stumbles, the farmer closes in, and is caught.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, false, false, false);
      if (events & EVENT_CAUGHT) break;
      if (events & EVENT_ESCAPED) break;
    }
    const over = world.state.lives === 0 || world.state.farmerGap <= 26;
    // Staged scenes never blink: the turkey must be visible in the screenshot.
    world.state.player.invulnerable = 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  const seconds = name === 'action' ? ACTION_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const move = autopilot(world.state);
    const events = world.step(STEP, move.jump, move.duck, false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  const over = world.state.lives === 0 || world.state.farmerGap <= 26;
  const won = world.state.distance >= 1500;
  world.state.player.invulnerable = 0;
  return {
    screen: won ? SCREEN_WIN : over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(world.state.score),
  };
}
