const REPO = 'Hidefix24/FitBoi';

/** « v1.0.12 » est plus récent que « 1.0.9 » : comparaison nombre par nombre. */
export function isNewer(latest: string, current: string): boolean {
  const parse = (v: string) => v.replace(/^v/, '').split('.').map(Number);
  const a = parse(latest), b = parse(current);
  if ([...a, ...b].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff) return diff > 0;
  }
  return false;
}

/** Vrai pour tout fichier téléchargé qui n'est pas un APK complet plus récent que l'app. */
export function isLeftover(file: string, current: string): boolean {
  const version = /^FitBoi-([\d.]+)\.apk$/.exec(file)?.[1];
  return !version || !isNewer(version, current);
}

/** Dernière version publiée si elle est plus récente, sinon null. */
export async function findUpdate(current: string): Promise<{ version: string; url: string } | null> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
  if (!res.ok) return null;
  const { tag_name: tag } = await res.json();
  if (typeof tag !== 'string' || !isNewer(tag, current)) return null;
  return { version: tag.replace(/^v/, ''), url: `https://github.com/${REPO}/releases/download/${tag}/FitBoi.apk` };
}
