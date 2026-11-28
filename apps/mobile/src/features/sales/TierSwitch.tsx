/**
 * «قطاعي / جملة» on the sale screen (wholesale mode): two large, clearly coloured buttons so the cashier always sees
 * which prices the invoice uses — wholesale is amber, retail is the brand blue.
 */
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text, Icon, colors, fonts } from '../../ui';
import { Pressable } from '../../ui/Press';

type Tier = 'retail' | 'wholesale';

export function TierSwitch({ value, onChange }: { value: Tier; onChange: (v: Tier) => void }) {
  const { t } = useTranslation();
  const item = (v: Tier) => {
    const on = value === v;
    const tone = v === 'wholesale' ? colors.amber : colors.primary;
    return (
      <Pressable
        key={v}
        testID={`tier-${v}`}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => onChange(v)}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingVertical: 12,
          borderRadius: 14,
          borderWidth: 2,
          borderColor: on ? tone[600] : colors.paper.line,
          backgroundColor: on ? tone[600] : colors.paper.card,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Icon name={v === 'wholesale' ? 'truck' : 'cart'} size={20} color={on ? '#FFFFFF' : colors.ink.soft} />
        <Text style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: on ? '#FFFFFF' : colors.ink.soft }}>{t(v === 'wholesale' ? 'wholesale.wholesale' : 'wholesale.retail')}</Text>
        {on ? <Icon name="check" size={18} color="#FFFFFF" /> : null}
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 6 }}>
      <Text variant="caption">{t('wholesale.saleType')}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {item('retail')}
        {item('wholesale')}
      </View>
    </View>
  );
}
