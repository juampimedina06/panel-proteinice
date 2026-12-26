import { useState } from 'react';
import { Bell, Volume2, VolumeX } from 'lucide-react';
import { canNotify, playNewOrderSound } from '../../core/notifications/sound.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { Button } from '../shared/Button.tsx';

export function SoundControls() {
  const { soundOn, setSoundOn, unlocked } = useLiveOrders();
  const [permission, setPermission] = useState(() => (canNotify() ? Notification.permission : 'denied'));
  const label = soundOn ? (unlocked ? 'Sonido activado' : 'Tocá para habilitar el sonido') : 'Sonido silenciado';

  return (
    <>
      <Button variant="ghost" aria-pressed={soundOn} aria-label={label} title={label}
        onClick={() => {
          setSoundOn(!soundOn);
          // A short delay lets the unlock gesture resume the audio context first.
          if (!soundOn) setTimeout(playNewOrderSound, 150);
        }}>
        {soundOn ? <Volume2 aria-hidden className={`size-5 ${unlocked ? '' : 'text-amber'}`} /> : <VolumeX aria-hidden className="size-5" />}
        <span className="hidden text-left text-sm lg:inline">{label}</span>
      </Button>
      {permission === 'default' && (
        <Button variant="ghost" aria-label="Activar avisos del navegador"
          onClick={() => void Notification.requestPermission().then(setPermission)}>
          <Bell aria-hidden className="size-5" />
          <span className="hidden text-left text-sm lg:inline">Activar avisos del navegador</span>
        </Button>
      )}
    </>
  );
}
