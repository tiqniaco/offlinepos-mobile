/**
 * On/off switch with clear colours in every theme: OFF is a solid grey track (not the near-white line colour that
 * disappeared on light cards), ON is the brand colour, the knob is always white.
 */
import { Platform, Switch, type SwitchProps } from 'react-native';
import colors from './colors';

export function Toggle(props: SwitchProps) {
  const off = colors.ink.faint;
  const on = colors.primary[600];
  return (
    <Switch
      {...props}
      trackColor={{ false: off, true: on }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={off}
      style={[Platform.OS === 'android' ? { transform: [{ scale: 1.1 }] } : null, props.style]}
    />
  );
}
