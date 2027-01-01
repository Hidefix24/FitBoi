import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useReducedMotion } from 'react-native-reanimated';
import { FORGE, Font, Type } from '@/constants/theme';
import { currentSlug, movementNames } from '@/constants/movekit';
import { useStore } from '@/constants/store';
import movementFiles from '@/constants/movementFiles.json';
import womenMovementFiles from '@/constants/movementFilesFemale.json';
import MovementPlayer from './MovementPlayer';

const assets = require.context('../assets/movements', true, /\.bin$/);

/** Adresses lisibles par le lecteur 3D. Une page intégrée ne peut pas ouvrir les fichiers de l’app : ils lui sont transmis en entier. */
async function movementUrls(slug: string, female: boolean) {
  const shared: Record<string, string[]> = female ? womenMovementFiles : movementFiles;
  const names = [`clips/${slug}`, 'shared/skin', ...shared[slug].map(name => `shared/${name}`)];
  // Le lecteur demande les mêmes noms pour les deux corps.
  const women: Record<string, string> = { [`clips/${slug}`]: `clips-female/${slug}`, 'shared/skin': 'shared/skin-female' };
  return Object.fromEntries(await Promise.all(names.map(async name => {
    const asset = Asset.fromModule(assets(`./${(female && women[name]) || name}.bin`));
    if (Platform.OS === 'web') return [name, asset.uri];
    await asset.downloadAsync();
    return [name, `data:application/octet-stream;base64,${await new File(asset.localUri!).base64()}`];
  })));
}

export function Preview({ slug, aspectRatio = 0.9 }: { slug: string; aspectRatio?: number }) {
  const female = useStore().profile.sex === 'F';
  const [files, setFiles] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    movementUrls(slug, female).then(urls => { if (active) setFiles(urls); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [slug, female]);
  if (failed) return <Text style={Type.body}>Mouvement indisponible. Ferme cette fenêtre et réessaie.</Text>;
  return (
    <>
      <View style={{ aspectRatio, backgroundColor: FORGE.bg, overflow: 'hidden', borderRadius: 10, justifyContent: 'center' }}>
        {files
          ? <MovementPlayer slug={slug} files={files} accent={FORGE.accent} background={FORGE.bg} color={FORGE.text1}
              // nestedScrollEnabled : sur Android, glisser sur le personnage le tourne au lieu de faire défiler la fiche.
              dom={{ scrollEnabled: false, nestedScrollEnabled: true, style: { flex: 1, backgroundColor: FORGE.bg } }} />
          : <ActivityIndicator color={FORGE.accent} />}
      </View>
      <Text style={{ ...Type.caption, marginTop: 12 }}>Glisse pour tourner autour, pince pour zoomer.</Text>
    </>
  );
}

/** `children` remplace le bouton : les toucher ouvre la démonstration. */
export function Movement({ slug: saved, compact = false, children }: { slug: string; compact?: boolean; children?: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  const slug = currentSlug(saved);
  if (!slug) return children;
  const name = movementNames[slug];
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Voir le mouvement · ${name}`}
        onPress={() => setVisible(true)}
        style={({ pressed }) => ({ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44,
          paddingHorizontal: compact || children ? 0 : 12, borderRadius: 12, backgroundColor: compact || children ? 'transparent' : FORGE.accentDim,
          opacity: pressed ? 0.65 : 1 })}>
        {children ?? <>
          <Ionicons name="play-circle" size={compact ? 19 : 26} color={FORGE.accent} />
          <Text style={{ ...Type.body, flexShrink: 1, fontFamily: Font.bold, color: FORGE.accent }}>
            {compact ? 'Mouvement' : 'Voir le mouvement 3D'}
          </Text>
        </>}
      </Pressable>
      {visible && (
        <Modal transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 16 }}>
            <View style={{ backgroundColor: FORGE.bg2, borderRadius: 20, padding: 16, maxHeight: '90%', width: '100%', maxWidth: 480, alignSelf: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ ...Type.headline, flex: 1 }}>{name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Fermer la démonstration" onPress={() => setVisible(false)}
                  style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={26} color={FORGE.text1} />
                </Pressable>
              </View>
              <Preview slug={slug} />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/-/g, ' ');
const catalogue = Object.entries(movementNames);

export function MovementField({ slug: saved, onChange }: { slug?: string; onChange: (value: string) => void }) {
  const slug = currentSlug(saved);
  const [search, setSearch] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const query = normalize(search?.trim() ?? '');
  const results = query ? catalogue.filter(([id, name]) => normalize(name + ' ' + id).includes(query)) : [];
  return (
    <View style={{ marginBottom: 16 }}>
      {slug && <Preview key={slug} slug={slug} aspectRatio={1.2} />}
      {slug && <Text style={{ ...Type.caption, marginTop: 6 }}>{movementNames[slug]}</Text>}
      <Pressable onPress={() => setSearch(search === null ? '' : null)} accessibilityRole="button"
        style={{ minHeight: 48, justifyContent: 'center' }}>
        <Text style={{ ...Type.body, color: FORGE.accent }}>{search !== null ? 'Fermer la recherche' : slug ? 'Changer la démonstration' : 'Associer un mouvement 3D'}</Text>
      </Pressable>
      {search !== null && (
        <>
          <TextInput value={search} onChangeText={value => { setSearch(value); setLimit(10); }} autoFocus placeholder="Rechercher un mouvement" accessibilityLabel="Rechercher un mouvement"
            placeholderTextColor={FORGE.text3} style={{ ...Type.body, color: FORGE.text1, padding: 12, backgroundColor: FORGE.bg2, borderRadius: 10 }} />
          {query && !results.length ? <Text style={Type.body}>Aucun mouvement trouvé.</Text> : null}
          {results.slice(0, limit).map(([id, name]) => (
            <Pressable key={id} accessibilityRole="button" onPress={() => { onChange(id); setSearch(null); }}
              style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderColor: FORGE.border }}>
              <Text style={{ ...Type.body, color: FORGE.text1 }}>{name}</Text>
            </Pressable>
          ))}
          {results.length > limit && (
            <Pressable accessibilityRole="button" onPress={() => setLimit(limit + 10)} style={{ paddingVertical: 14 }}>
              <Text style={{ ...Type.body, color: FORGE.accent }}>Voir plus · {limit} sur {results.length}</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}
