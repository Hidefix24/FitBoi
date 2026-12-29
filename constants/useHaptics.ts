import * as Haptics from 'expo-haptics';
import { useStore } from './store';

export function useHaptics() {
  const { profile } = useStore();
  const on = profile.hapticsEnabled !== false;
  return {
    light:     () => { if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); },
    medium:    () => { if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); },
    heavy:     () => { if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); },
    success:   () => { if (on) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); },
    warning:   () => { if (on) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); },
    selection: () => { if (on) Haptics.selectionAsync(); },
  };
}
