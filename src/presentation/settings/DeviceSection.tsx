import { useState } from 'react';
import { canNotify, playNewOrderSound } from '../../core/notifications/sound.ts';
import { useLiveOrders } from '../live/LiveOrdersProvider.tsx';
import { Button } from '../shared/Button.tsx';
import { Section } from '../shared/Section.tsx';

const PERMISSION_TEXT = {
  granted: 'Activados: avisan cuando el panel está en segundo plano.',
  denied: 'Bloqueados o no disponibles en este navegador. Se habilitan desde los permisos del sitio.',
  default: 'Sin activar.',
} as const;

export function DeviceSection() {
  const { soundOn, setSoundOn } = useLiveOrders();
  const [permission, setPermission] = useState(() => (canNotify() ? Notification.permission : 'denied'));

  return (
    <Section title="Este dispositivo">
      <div className="panel flex max-w-2xl flex-col gap-4">
        <p className="text-sm text-muted">Valen solo para este teléfono o computadora.</p>
        <label className="sunken flex min-h-14 items-center gap-3 px-3 font-bold">
          <input type="checkbox" className="size-6" checked={soundOn} onChange={(event) => setSoundOn(event.target.checked)} />
          Sonido de pedidos nuevos
        </label>
        <Button className="self-start" onClick={() => setTimeout(playNewOrderSound, 150)}>Probar sonido</Button>
        <p className="text-sm text-muted">Si no se escucha, revisá el volumen y que el dispositivo no esté en silencio.</p>
        <div className="flex flex-col items-start gap-2">
          <p><strong>Avisos del navegador.</strong> <span className="text-muted">{PERMISSION_TEXT[permission]}</span></p>
          {permission === 'default' && (
            <Button onClick={() => void Notification.requestPermission().then(setPermission)}>Activar avisos</Button>
          )}
        </div>
      </div>
    </Section>
  );
}
