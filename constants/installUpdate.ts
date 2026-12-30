import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { isLeftover } from './update';

const DIR = FileSystem.cacheDirectory + 'update/';
const GRANT_READ = 1; // Intent.FLAG_GRANT_READ_URI_PERMISSION

/** Efface les APK déjà installés et les téléchargements coupés. */
export async function clearLeftovers(current: string) {
  if (!(await FileSystem.getInfoAsync(DIR)).exists) return;
  const files = await FileSystem.readDirectoryAsync(DIR);
  await Promise.all(files.filter(f => isLeftover(f, current)).map(f => FileSystem.deleteAsync(DIR + f, { idempotent: true })));
}

/** Télécharge l'APK (sauf s'il est déjà là), puis ouvre l'installation d'Android. */
export async function installUpdate(update: { version: string; url: string }, onProgress: (ratio: number) => void) {
  const apk = `${DIR}FitBoi-${update.version}.apk`;
  if (!(await FileSystem.getInfoAsync(apk)).exists) {
    await FileSystem.deleteAsync(DIR, { idempotent: true });
    await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
    // Nom provisoire : un téléchargement coupé ne doit jamais passer pour un APK complet.
    const part = apk + '.part';
    const result = await FileSystem.createDownloadResumable(update.url, part, {}, p => {
      if (p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
    }).downloadAsync();
    if (result?.status !== 200) throw new Error(`Téléchargement refusé (${result?.status})`);
    await FileSystem.moveAsync({ from: part, to: apk });
  }
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: await FileSystem.getContentUriAsync(apk),
    type: 'application/vnd.android.package-archive',
    flags: GRANT_READ,
  });
}
