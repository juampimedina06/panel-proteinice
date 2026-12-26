import { useRef, useState } from 'react';
import { Bell, Volume2, VolumeX } from 'lucide-react';
import { canNotify, playNewOrderSound, soundToggle } from '../../core/notifications/sound.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { Button } from '../shared/Button.tsx';

export function SoundControls() {
  const { soundOn, setSoundOn, unlocked } = useLiveOrders();
  const [permission, setPermission] = useState(() => (canNotify() ? Notification.permission : 'denied'));
  const label = soundOn ? (unlocked ? 'Sonido activado' : 'Tocá para habilitar el sonido') : 'Sonido silenciado';

  // The same gesture that taps the button also unlocks audio, so remember how it was before.
  const lockedAtPress = useRef<boolean | null>(null);
  const rememberLock = () => {
    lockedAtPress.current = !unlocked;
  };

  return (
    <>
      <Button variant="ghost" className="lg:justify-start" aria-pressed={soundOn} aria-label={label} title={label}
        onPointerDown={rememberLock}
        onKeyDown={rememberLock}
        onClick={() => {
          const next = soundToggle(soundOn, lockedAtPress.current ?? !unlocked);
          lockedAtPress.current = null;
          setSoundOn(next.soundOn);
          // A short delay lets the unlock gesture resume the audio context first.
          if (next.ring) setTimeout(playNewOrderSound, 150);
        }}>
        {soundOn ? <Volume2 aria-hidden className={`size-5 ${unlocked ? '' : 'text-amber'}`} /> : <VolumeX aria-hidden className="size-5" />}
        <span className="hidden text-left text-sm lg:inline">{label}</span>
      </Button>
      {permission === 'default' && (
        <Button variant="ghost" className="lg:justify-start" aria-label="Activar avisos del navegador"
          onClick={() => void Notification.requestPermission().then(setPermission)}>
          <Bell aria-hidden className="size-5" />
          <span className="hidden text-left text-sm lg:inline">Activar avisos del navegador</span>
        </Button>
      )}
    </>
  );
}
