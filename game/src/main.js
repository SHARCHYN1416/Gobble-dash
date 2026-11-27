// Game bootstrap, fixed-timestep loop, audio/HUD bindings, local best score persistence,
// and deterministic ?shot= staging hook.

import { MAX_FRAME_DELTA, STEP, STORAGE_KEY } from './config.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM,
  ACTION_DASH,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  createInput,
} from './input.js';
import { createRandom } from './random.js';
import {
  createRenderer,
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import {
  createWorld,
  EVENT_BOUNCE,
  EVENT_CAUGHT,
  EVENT_CLOSE_CALL,
  EVENT_DASH,
  EVENT_ESCAPED,
  EVENT_HIDE,
  EVENT_HIT,
  EVENT_JUMP,
  EVENT_KNIFE,
  EVENT_OVEN,
  EVENT_PICKUP,
  EVENT_SPOTTED,
} from './world.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const rawSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(rawSeed) ? rawSeed : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(score));
  } catch {
    // Ignore storage denial in restricted browser contexts.
  }
}

function runShot(name) {
  const staged = stageShot(name, world);
  let frames = 0;
  function paint() {
    renderer.draw(world.state, staged.screen, staged.best, world.rankTitle(), false);
    frames += 1;
    if (frames < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = loadBest();
  let accumulator = 0;
  let lastTime = performance.now();

  function announce(msg) {
    statusEl.textContent = msg;
  }

  function startRun(mode = world.state.mode) {
    audio.unlock();
    world.reset(mode);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Gobble Dash started in ${mode} mode. 3 lives.`);
  }

  function finishRun(escaped) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) {
      audio.playWin();
      announce(`Escaped to freedom! Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.playLose();
      announce(`Caught for dinner! Score ${world.state.score}. Best ${best}.`);
    }
  }

  function dispatchButton(id) {
    if (id === 'mute') {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound enabled.');
      return true;
    }
    if (id === 'pause' && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return true;
    }
    if (id === 'resume' && screen === SCREEN_PAUSED) {
      audio.unlock();
      screen = SCREEN_PLAY;
      announce('Resumed.');
      return true;
    }
    if (id === 'start' || id === 'restart') {
      startRun(world.state.mode);
      return true;
    }
    if (id === 'mode') {
      const nextMode = world.state.mode === 'escape' ? 'endless' : 'escape';
      if (screen === SCREEN_TITLE) {
        world.reset(nextMode);
        announce(`Mode switched to ${nextMode}.`);
      } else {
        startRun(nextMode);
      }
      return true;
    }
    return false;
  }

  function processInputs() {
    const actions = input.takeActions();
    const clicks = input.takeClicks();
    let jumpPressed = (actions & ACTION_JUMP) !== 0;
    let dashPressed = (actions & ACTION_DASH) !== 0;
    let dashDir = input.moveAxis() || world.state.turkey.facing;

    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound enabled.');
    }

    for (const click of clicks) {
      audio.unlock();
      const btnId = renderer.hitTest(click.x, click.y);
      if (btnId && dispatchButton(btnId)) continue;

      if (screen === SCREEN_PLAY) {
        if (click.button === 2) {
          jumpPressed = true;
        } else {
          dashPressed = true;
          const center = world.state.turkey.x + world.state.turkey.width / 2;
          dashDir = click.x >= center ? 1 : -1;
        }
      }
    }

    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startRun(world.state.mode);
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        audio.unlock();
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    }

    return {
      moveAxis: input.moveAxis(),
      jumpPressed,
      jumpHeld: input.isJumpHeld(),
      duckHeld: input.isDuckHeld(),
      dashPressed,
      dashDir,
    };
  }

  function triggerEventAudio(events) {
    if (events & EVENT_JUMP) audio.playJump();
    if (events & EVENT_DASH) audio.playDash();
    if (events & EVENT_PICKUP) audio.playPickup(world.state.lastPickupKind);
    if (events & EVENT_HIDE) audio.playHide();
    if (events & EVENT_SPOTTED) audio.playSpotted();
    if (events & EVENT_KNIFE) audio.playKnifeThrow();
    if (events & EVENT_OVEN) audio.playOvenFlare();
    if (events & EVENT_BOUNCE) audio.playBounce();
    if (events & EVENT_CLOSE_CALL) audio.playCloseCall();
    if (events & EVENT_HIT) {
      audio.playHit();
      announce(`Hit! ${world.state.turkey.lives} lives remaining.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
    lastTime = now;
    accumulator += frameDt;

    const controls = processInputs();
    audio.updateMusic(frameDt, screen === SCREEN_PLAY, world.state.stageIndex);

    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, { moveAxis: 0, jumpPressed: false, jumpHeld: false, duckHeld: false, dashPressed: false, dashDir: 1 }, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      let stepControls = controls;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, stepControls, false);
        stepControls = { ...stepControls, jumpPressed: false, dashPressed: false };
        triggerEventAudio(events);
        if (events & EVENT_ESCAPED) finishRun(true);
        else if (events & EVENT_CAUGHT) finishRun(false);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(
      world.state,
      screen,
      best,
      world.rankTitle(),
      audio.isMuted(),
      input.getPointer(),
    );
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash ready. Press Space or click Start Escape.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
