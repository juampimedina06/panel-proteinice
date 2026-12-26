let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  context ??= new window.AudioContext();
  return context;
}

/** Browsers only allow audio after a gesture: resume the context on the first one. */
export function bindAudioUnlock(onChange: (unlocked: boolean) => void): () => void {
  const unlock = () => {
    const ctx = getContext();
    if (!ctx) return;
    void ctx.resume().then(() => onChange(ctx.state === 'running'), () => onChange(false));
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  return () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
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

export function playNewOrderSound(): void {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;
  tone(ctx, 739.99, 0, 0.18);
  tone(ctx, 987.77, 0.19, 0.18);
  tone(ctx, 1318.51, 0.38, 0.32);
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
