let context: AudioContext | null = null;
const listeners = new Set<(unlocked: boolean) => void>();
let resuming = false;

/** A ring older than this is no longer worth playing once audio comes back. */
const LATE_RING_MS = 1500;

function notify(ctx: AudioContext): void {
  for (const listener of listeners) listener(ctx.state === 'running');
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  if (!context) {
    const created = new window.AudioContext();
    // Phones suspend or interrupt audio (calls, screen lock) without any gesture.
    created.addEventListener('statechange', () => notify(created));
    context = created;
  }
  return context;
}

/** Browsers only allow audio after a gesture: resume the context on each one. */
export function bindAudioUnlock(onChange: (unlocked: boolean) => void): () => void {
  listeners.add(onChange);
  if (context) onChange(context.state === 'running');
  const unlock = () => {
    const ctx = getContext();
    if (!ctx) return;
    void ctx.resume().then(() => notify(ctx), () => onChange(false));
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
}

/** What a tap on the sound button does. While audio is locked it only unlocks: it never mutes. */
export function soundToggle(soundOn: boolean, locked: boolean): { soundOn: boolean; ring: boolean } {
  if (soundOn && locked) return { soundOn: true, ring: true };
  return { soundOn: !soundOn, ring: !soundOn };
}

function tone(ctx: AudioContext, frequency: number, offset: number, duration: number): void {
  const start = ctx.currentTime + offset;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.35, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function chime(ctx: AudioContext): void {
  tone(ctx, 739.99, 0, 0.18);
  tone(ctx, 987.77, 0.19, 0.18);
  tone(ctx, 1318.51, 0.38, 0.32);
}

export function playNewOrderSound(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'running') return chime(ctx);
  notify(ctx);
  // Without a gesture resume() can stay pending: keep only one and drop late rings.
  if (resuming) return;
  resuming = true;
  const requested = Date.now();
  void ctx.resume().then(
    () => {
      resuming = false;
      notify(ctx);
      if (ctx.state === 'running' && Date.now() - requested < LATE_RING_MS) chime(ctx);
    },
    () => {
      resuming = false;
    },
  );
}

export function canNotify(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Only when the user granted permission and the tab is hidden. */
export function showOrderNotification(title: string, body: string): void {
  if (!canNotify() || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    new Notification(title, { body, tag: 'protenice-new-order', icon: '/images/logo.png' });
  } catch {
    // Some mobile browsers only allow notifications from a service worker.
  }
}
