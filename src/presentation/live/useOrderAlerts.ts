import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectArrivals, pendingAlerts, shouldRepeat } from '../../core/notifications/alerts.ts';
import { bindAudioUnlock, playNewOrderSound, showOrderNotification } from '../../core/notifications/sound.ts';
import type { BrokenOrder, Order, OrderList } from '../../core/orders/order.ts';
import { useToast } from '../shared/Toasts.tsx';

const SOUND_KEY = 'protenice.sound';
const ACK_KEY = 'protenice.acknowledged';

function readAcknowledged(): Set<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(ACK_KEY) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

/** New web order alerts: immediate ring and toast, then repeats until attended or silenced. */
export function useOrderAlerts(list: OrderList | undefined) {
  // Malformed rows still ring: they are orders somebody is waiting for.
  const orders = useMemo(
    (): readonly (Order | BrokenOrder)[] | undefined => list && [...list.orders, ...list.broken],
    [list],
  );
  const toast = useToast();
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const [unlocked, setUnlocked] = useState(false);
  const [acknowledged, setAcknowledged] = useState(readAcknowledged);
  const seen = useRef<Set<string> | null>(null);
  const lastRing = useRef(Date.now());

  const pending = useMemo(() => pendingAlerts(orders ?? [], acknowledged), [orders, acknowledged]);

  useEffect(() => bindAudioUnlock(setUnlocked), []);
  useEffect(() => localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'), [soundOn]);

  useEffect(() => {
    if (!orders) return;
    const first = seen.current === null;
    const result = detectArrivals(seen.current, orders);
    seen.current = result.seen;
    // The first load is silent; the repeat starts counting from here.
    if (first) lastRing.current = Date.now();
    const arrived = orders.filter((order) => result.arrivals.includes(order.id));
    if (arrived.length === 0) return;
    if (soundOn) playNewOrderSound();
    lastRing.current = Date.now();
    for (const order of arrived) {
      const message = `Pedido nuevo #${order.number} de ${order.customer_name}`;
      toast({ message, link: { to: `/pedidos/${order.id}`, label: 'Ver' } });
      showOrderNotification('PROTENICE', message);
    }
  }, [orders, soundOn, toast]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!shouldRepeat(pending.length, soundOn, lastRing.current, Date.now())) return;
      lastRing.current = Date.now();
      playNewOrderSound();
    }, 5000);
    return () => clearInterval(timer);
  }, [pending.length, soundOn]);

  const acknowledge = useCallback((ids: readonly string[]) => {
    setAcknowledged((current) => {
      if (ids.every((id) => current.has(id))) return current;
      const next = [...new Set([...current, ...ids])].slice(-300);
      localStorage.setItem(ACK_KEY, JSON.stringify(next));
      return new Set(next);
    });
  }, []);

  return { pending, acknowledge, soundOn, setSoundOn, unlocked };
}
