import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindAudioUnlock, playNewOrderSound, soundToggle } from '../src/core/notifications/sound.ts';

test('tapping the sound button while audio is locked unlocks and never mutes', () => {
  assert.deepEqual(soundToggle(true, true), { soundOn: true, ring: true });
  assert.deepEqual(soundToggle(true, false), { soundOn: false, ring: false });
  assert.deepEqual(soundToggle(false, true), { soundOn: true, ring: true });
});

test('resumes suspended audio before ringing and reports state changes', async (t) => {
  let context;
  let tones = 0;
  class FakeAudioContext extends EventTarget {
    constructor() {
      super();
      context = this;
      this.state = 'suspended';
      this.currentTime = 0;
    }
    async resume() {
      this.set('running');
    }
    set(state) {
      this.state = state;
      this.dispatchEvent(new Event('statechange'));
    }
    createOscillator() {
      tones += 1;
      return { frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
  }
  globalThis.window = Object.assign(new EventTarget(), { AudioContext: FakeAudioContext });
  t.after(() => delete globalThis.window);
  const seen = [];
  const unbind = bindAudioUnlock((unlocked) => seen.push(unlocked));
  playNewOrderSound();
  await new Promise(setImmediate);
  assert.equal(tones, 3);
  assert.equal(seen.at(-1), true);
  context.set('interrupted');
  assert.equal(seen.at(-1), false);
  unbind();
});
