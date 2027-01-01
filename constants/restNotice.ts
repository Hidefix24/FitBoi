import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const ID = 'rest-end';
const on = Platform.OS !== 'web';

if (on) Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: false, shouldPlaySound: true, shouldSetBadge: false }),
});

// Passer le repos pendant que la demande d'autorisation est ouverte doit annuler la notification qui suit.
let latest = 0;

/** Programme la notification de fin de repos. Le même identifiant remplace la précédente. */
export async function scheduleRestNotice(endsAt: number, exercise: string) {
  if (!on) return;
  const mine = ++latest;
  try {
    // Android 13 ne montre la demande d'autorisation qu'une fois un canal créé.
    await Notifications.setNotificationChannelAsync('rest', {
      name: 'Fin du repos', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 300, 150, 300],
    });
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted || mine !== latest || endsAt <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: 'Repos terminé', body: `À toi : ${exercise}`, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: endsAt, channelId: 'rest' },
    });
    if (mine !== latest) await Notifications.cancelScheduledNotificationAsync(ID);
  } catch (e) {
    console.warn('Notification de repos impossible', e); // la séance continue sans elle
  }
}

export function cancelRestNotice() {
  if (!on) return;
  latest++;
  Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
}
