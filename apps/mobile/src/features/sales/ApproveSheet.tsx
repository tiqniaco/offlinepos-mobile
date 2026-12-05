import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Pressable } from '../../ui/Press';
import { useTranslation } from 'react-i18next';
import { roleHas } from '@daftarak/shared';
import { Sheet, Text, Avatar, PinDots, PinPad, Button, colors, fonts } from '../../ui';
import { getDb } from '../../db/client';
import { listActiveUsers, unlockWithPin, PinError, type SessionUser } from '../../domain/auth/users';
import { useApp } from '../../state/app';
import { approveWithPin, ApprovalError, type Approval, type SensitiveAction } from '../../domain/auth/approval';

const SENSITIVE: readonly string[] = ['void', 'return', 'productDelete', 'priceChange', 'export', 'restore'] satisfies SensitiveAction[];

/**
 * Manager PIN override (SPEC §5: discounts capped per role). Verifies the approver's PIN with the
 * normal lock-out rules; the posting service re-checks the approver's own caps and audits it.
 * For «تأكيد المدير للعمليات الحساسة» (`needs` = a SensitiveAction) it also hands back a single-use approval
 * token that the domain service redeems (domain/auth/approval.ts).
 */
export function ApproveSheet({ visible, onClose, onApproved, needs }: { visible: boolean; onClose: () => void; onApproved: (u: SessionUser, approval?: Approval) => void; needs: 'discount' | 'price' | 'credit' | 'creditLimit' | SensitiveAction }) {
  const { t } = useTranslation();
  const [users, setUsers] = useState<Awaited<ReturnType<typeof listActiveUsers>>>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  /** Sensitive actions: someone else approves (domain/auth/approval.ts). */
  const me = useApp((s) => s.user?.id ?? null);
  useEffect(() => {
    let alive = true;
    if (visible)
      void listActiveUsers(getDb())
        .then(
          (u) => alive && setUsers(u.filter((x) => x.roleKey !== 'cashier' && !(SENSITIVE.includes(needs) && x.id === me))),
          () => alive && setUsers([]),
        )
        .finally(() => alive && setLoaded(true));
    setPin('');
    setMsg(null);
    return () => {
      alive = false;
    };
  }, [visible, needs, me]);
  const submit = async () => {
    if (!sel) return;
    try {
      if (SENSITIVE.includes(needs)) {
        const r = await approveWithPin(getDb(), sel, pin, needs as SensitiveAction);
        return onApproved(r.user, r.approval);
      }
      const u = await unlockWithPin(getDb(), sel, pin);
      if (needs === 'price' && !roleHas(u.permissions, 'price.change')) return setMsg(t('approve.noRight'));
      if ((needs === 'credit' || needs === 'creditLimit') && !roleHas(u.permissions, 'doc.void')) return setMsg(t('approve.noRight'));
      onApproved(u);
    } catch (e) {
      setPin('');
      if (e instanceof ApprovalError) return setMsg(t('approve.noRight'));
      if (e instanceof PinError && e.code === 'locked') {
        const secs = Math.max(1, Math.ceil(((e.lockedUntil ?? Date.now()) - Date.now()) / 1000));
        setMsg(t('lock.lockedFor', { time: secs >= 60 ? t('approve.minutes', { n: Math.ceil(secs / 60) }) : t('approve.seconds', { n: secs }) }));
      } else setMsg(t('lock.wrong'));
    }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('approve.title')} footer={<Button title={t('approve.ok')} disabled={!sel || pin.length < 4} onPress={submit} />}>
      <Text variant="body">{needs === 'credit' ? t('approve.creditBody') : needs === 'creditLimit' ? t('approve.creditLimitBody') : SENSITIVE.includes(needs) ? t(`approve.actions.${needs}`) : t('approve.body')}</Text>
      {loaded && users.length === 0 ? <Text style={{ color: colors.rose[700], fontFamily: fonts.medium, lineHeight: 22 }}>{t('approve.noApprovers')}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {users.map((u) => (
          <Pressable key={u.id} onPress={() => { setSel(u.id); setPin(''); setMsg(null); }} style={{ alignItems: 'center', gap: 6, padding: 10, borderRadius: 16, borderWidth: 2, borderColor: sel === u.id ? colors.primary[500] : 'transparent', backgroundColor: colors.paper.card }}>
            <Avatar name={u.name} color={u.color} size={46} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.ink.DEFAULT }}>{u.name}</Text>
          </Pressable>
        ))}
      </View>
      {sel ? (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <PinDots count={pin.length} total={Math.max(4, pin.length)} error={!!msg} />
          {msg ? <Text style={{ color: colors.rose[700], fontFamily: fonts.medium }}>{msg}</Text> : null}
          <PinPad value={pin} onChange={(v) => { setPin(v); setMsg(null); }} />
        </View>
      ) : null}
    </Sheet>
  );
}
