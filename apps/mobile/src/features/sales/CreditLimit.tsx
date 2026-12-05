/**
 * Customer credit limit (حد الآجل) right from the sale and payment screens, so the cashier never has to leave the
 * sale to open the customer's page. A manager / owner saves it directly; anyone else gets the manager-PIN sheet.
 */
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { roleHas } from '@daftarak/shared';
import { Sheet, Text, Button, MoneyField, Card, colors, fonts } from '../../ui';
import { getDb } from '../../db/client';
import { getCustomer, partyBalance, type PartyCtx } from '../../domain/parties/customers';
import { setCustomerCreditLimit } from '../../domain/parties/parties';
import type { SessionUser } from '../../domain/auth/users';
import { toast } from '../../state/toast';
import { errorMessage } from '../../lib/errors';
import { money } from '../../lib/format';
import { ApproveSheet } from './ApproveSheet';

/** The chosen customer's credit limit and what they owe now; `reload` after a sale or an edit. */
export function useCustomerCredit(customerId: string | null) {
  const [state, setState] = useState<{ limit: number | null; balance: number } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!customerId) return setState(null);
    let alive = true;
    void Promise.all([getCustomer(getDb(), customerId), partyBalance(getDb(), 'C', customerId)]).then(
      ([c, bal]) => alive && setState({ limit: c?.creditLimitMinor ?? null, balance: bal }),
      () => alive && setState(null),
    );
    return () => {
      alive = false;
    };
  }, [customerId, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { credit: state, reload };
}

export function CreditLimitSheet({
  visible,
  ctx,
  customerId,
  customerName,
  limit,
  balance,
  currency,
  lang,
  onClose,
  onSaved,
}: {
  visible: boolean;
  ctx: PartyCtx | null;
  customerId: string | null;
  customerName: string | null;
  limit: number | null;
  balance: number;
  currency: 'EGP' | 'SAR';
  lang: string;
  onClose: () => void;
  onSaved: (limit: number | null) => void;
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState<number | null>(limit);
  const [busy, setBusy] = useState(false);
  const [approve, setApprove] = useState(false);
  useEffect(() => {
    if (visible) setValue(limit);
  }, [visible, limit]);
  const fmt = (m: number) => money(m, currency, lang);

  const save = async (approvedBy?: SessionUser) => {
    if (!ctx || !customerId || busy) return;
    if (!approvedBy && !roleHas(ctx.user.permissions, 'doc.void')) return setApprove(true);
    setBusy(true);
    try {
      const next = value && value > 0 ? value : null;
      await setCustomerCreditLimit(ctx, customerId, next, { approvedBy });
      toast(t('creditLimit.saved'));
      onSaved(next);
    } catch (e) {
      toast(errorMessage(t, e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Sheet
        visible={visible && !approve}
        onClose={onClose}
        title={customerName ? `${t('creditLimit.title')} · ${customerName}` : t('creditLimit.title')}
        footer={
          <View style={{ gap: 8 }}>
            <Button testID="credit-limit-save" title={t('common.save')} loading={busy} onPress={() => void save()} />
            {limit ? <Button kind="ghost" title={t('creditLimit.clear')} onPress={() => setValue(null)} /> : null}
          </View>
        }
      >
        <Card>
          <Text variant="caption">{t('creditLimit.owes', { amount: fmt(balance) })}</Text>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.ink.DEFAULT }}>{limit ? t('creditLimit.is', { amount: fmt(limit) }) : t('creditLimit.none')}</Text>
        </Card>
        <MoneyField testID="credit-limit-input" label={t('creditLimit.label')} valueMinor={value} onValue={setValue} hint={t('creditLimit.hint')} />
      </Sheet>
      <ApproveSheet visible={approve} needs="creditLimit" onClose={() => setApprove(false)} onApproved={(u) => { setApprove(false); void save(u); }} />
    </>
  );
}
