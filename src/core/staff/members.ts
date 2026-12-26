import type { Staff } from '../auth/staff.ts';

export const ROLE_LABEL: Record<Staff['role'], string> = { owner: 'Dueño', seller: 'Vendedor' };

export interface MemberChange {
  role: Staff['role'];
  active: boolean;
}

export interface ChangeCheck {
  /** Why the change cannot be made at all. */
  blocked?: string;
  /** What to confirm before making it. */
  confirm?: string;
}

/** Mirrors the database's last-owner rule so it is explained before trying. */
export function checkMemberChange(list: readonly Staff[], member: Staff, next: MemberChange, myId: string): ChangeCheck {
  const isOwnerNow = member.role === 'owner' && member.active;
  const staysOwner = next.role === 'owner' && next.active;
  if (isOwnerNow && !staysOwner && !list.some((other) => other.user_id !== member.user_id && other.role === 'owner' && other.active)) {
    return { blocked: 'Es el único dueño activo. Primero sumá o promové a otro dueño.' };
  }
  const mine = member.user_id === myId;
  if (mine && !next.active) return { confirm: 'Vas a desactivar tu propia cuenta: perdés el acceso al panel enseguida.' };
  if (mine && isOwnerNow && !staysOwner) {
    return { confirm: 'Vas a dejar de ser dueño: ya no vas a poder cambiar precios, la configuración ni los vendedores.' };
  }
  if (!next.active) return { confirm: `${member.full_name} ya no va a poder usar el panel.` };
  if (staysOwner && !isOwnerNow) {
    return { confirm: `${member.full_name} va a poder cambiar precios, la configuración y los vendedores.` };
  }
  return {};
}
