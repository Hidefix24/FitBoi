import { useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, Switch } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { Font, Type } from '@/constants/theme';
import { BackButton } from '@/components/ui/kit';
import { RestInput } from '@/components/RestTimer';
import { useTheme } from '@/constants/useTheme';
import { getAllExercises, importWorkouts, updateProfile, useStore } from '@/constants/store';
import { parseWorkoutsCSV } from '@/constants/importers';
import { autoName } from '@/constants/sets';
import type { Workout } from '@/constants/mockData';

export default function SettingsScreen() {
  const FORGE = useTheme();
  const insets = useSafeAreaInsets();
  const { profile } = useStore();
  const [preview, setPreview]     = useState<Workout[] | null>(null);
  const [fileName, setFileName]   = useState<string | null>(null);
  const [loading, setLoading]     = useState(false);

  function Row({ icon, label, sublabel, onPress, color, chevron = true }: {
    icon: any; label: string; sublabel?: string; onPress: () => void; color?: string; chevron?: boolean;
  }) {
    const c = color ?? FORGE.text1;
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', gap: 14,
          paddingHorizontal: 16, paddingVertical: 14,
          backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : 'transparent',
        })}
      >
        <View style={{
          width: 36, height: 36, borderRadius: 10,
          backgroundColor: color ? `${color}20` : FORGE.bg3,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Ionicons name={icon} size={19} color={c} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ ...Type.body, color: c }}>{label}</Text>
          {sublabel ? <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>{sublabel}</Text> : null}
        </View>
        {chevron && <Ionicons name="chevron-forward" size={16} color={FORGE.text3} />}
      </Pressable>
    );
  }

  function Divider() {
    return <View style={{ height: 1, backgroundColor: FORGE.border, marginLeft: 66 }} />;
  }

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={{ marginBottom: 28 }}>
        <Text style={{
          ...Type.label,
          paddingHorizontal: 16, marginBottom: 8,
        }}>
          {title}
        </Text>
        <View style={{
          backgroundColor: FORGE.bg2, borderRadius: 16,
          borderWidth: 1, borderColor: FORGE.border,
          overflow: 'hidden', marginHorizontal: 16,
        }}>
          {children}
        </View>
      </View>
    );
  }

  const setting = (icon: keyof typeof Ionicons.glyphMap, color: string, label: string, control: React.ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${color}20`, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <Text style={{ flex: 1, fontSize: 15, fontFamily: Font.medium, color: FORGE.text1 }}>{label}</Text>
      {control}
    </View>
  );
  const weeklyGoal = profile.weeklyGoal ?? 3;

  async function handlePickFile() {
    try {
      setLoading(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/plain', 'public.comma-separated-values-text', '*/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) { setLoading(false); return; }

      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const content  = await response.text();
      const parsed   = parseWorkoutsCSV(content, getAllExercises()).map(w => ({ ...w, name: w.name || autoName(w.exercises) }));

      setFileName(asset.name);
      setPreview(parsed);
      setLoading(false);
    } catch {
      setLoading(false);
      Alert.alert('Erreur', 'Impossible de lire le fichier.');
    }
  }

  function handleImport() {
    if (!preview || preview.length === 0) return;
    const count = importWorkouts(preview);
    const skipped = preview.length - count;
    setPreview(null);
    setFileName(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      count ? 'Importé !' : 'Rien à ajouter',
      `${count} séance${count > 1 ? 's' : ''} ajoutée${count > 1 ? 's' : ''} à ton historique.`
        + (skipped ? `\n${skipped} déjà présente${skipped > 1 ? 's' : ''}, non ajoutée${skipped > 1 ? 's' : ''}.` : ''),
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: FORGE.bg }}>
      {/* Header */}
      <View style={{
        paddingTop: insets.top + 14, paddingBottom: 14, paddingHorizontal: 16,
        flexDirection: 'row', alignItems: 'center', gap: 12,
        borderBottomWidth: 1, borderBottomColor: FORGE.border,
      }}>
        <BackButton onPress={() => router.back()} />
        <Text style={Type.title}>Réglages</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingTop: 28, paddingBottom: insets.bottom + 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Haptiques */}
        <Section title="Général">
          <Pressable
            onPress={() => {
              const next = !(profile.hapticsEnabled !== false);
              if (next) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              updateProfile({ hapticsEnabled: next });
            }}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 14,
              paddingHorizontal: 16, paddingVertical: 14,
              backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : 'transparent',
            })}
          >
            <View style={{
              width: 36, height: 36, borderRadius: 10,
              backgroundColor: `${FORGE.accent}20`,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Ionicons name="phone-portrait-outline" size={19} color={FORGE.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontFamily: Font.medium, color: FORGE.text1 }}>Vibrations</Text>
              <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, marginTop: 1 }}>
                {profile.hapticsEnabled !== false ? 'Activées' : 'Désactivées'}
              </Text>
            </View>
            <Switch
              value={profile.hapticsEnabled !== false}
              onValueChange={next => {
                if (next) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                updateProfile({ hapticsEnabled: next });
              }}
              trackColor={{ false: FORGE.border2, true: `${FORGE.accent}80` }}
              thumbColor={profile.hapticsEnabled !== false ? FORGE.accent : FORGE.text3}
            />
          </Pressable>
          <Divider />
          {setting('calendar-outline', FORGE.accent, 'Séances par semaine', <>
            <Pressable onPress={() => updateProfile({ weeklyGoal: Math.max(1, weeklyGoal - 1) })} accessibilityRole="button" accessibilityLabel="Une séance de moins" hitSlop={12}>
              <Ionicons name="remove-circle-outline" size={24} color={FORGE.text3} />
            </Pressable>
            <Text style={{ fontFamily: Font.black, fontSize: 16, color: FORGE.accent, minWidth: 16, textAlign: 'center' }}>{weeklyGoal}</Text>
            <Pressable onPress={() => updateProfile({ weeklyGoal: Math.min(7, weeklyGoal + 1) })} accessibilityRole="button" accessibilityLabel="Une séance de plus" hitSlop={12}>
              <Ionicons name="add-circle-outline" size={24} color={FORGE.accent} />
            </Pressable>
          </>)}
          <Divider />
          {setting('body-outline', FORGE.pink, 'Silhouettes', <View style={{ flexDirection: 'row', gap: 12 }}>
            {(['H', 'F'] as const).map(s => (
              <Pressable key={s} onPress={() => updateProfile({ sex: s })} accessibilityRole="button" accessibilityState={{ selected: profile.sex === s }} hitSlop={6}
                style={{ paddingHorizontal: 8, paddingVertical: 10, borderRadius: 8, backgroundColor: profile.sex === s ? FORGE.accentFill : 'rgba(255,255,255,0.05)' }}>
                <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: profile.sex === s ? FORGE.onAccentFill : FORGE.text3 }}>{s === 'H' ? 'Homme' : 'Femme'}</Text>
              </Pressable>
            ))}
          </View>)}
        </Section>

        {/* Hors de Section, recréée à chaque rendu : le champ y perdrait le clavier à chaque chiffre. */}
        <View style={{ marginHorizontal: 16, marginTop: -16, marginBottom: 28, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: FORGE.border, backgroundColor: FORGE.bg2, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontFamily: Font.medium, color: FORGE.text1 }}>Repos par défaut</Text>
            <Text style={{ ...Type.caption, marginTop: 1 }}>Pour les exercices sans repos réglé à part</Text>
          </View>
          <RestInput secs={profile.restDefault ?? 90} onChange={secs => { if (secs) updateProfile({ restDefault: secs }); }} fontSize={22} />
        </View>

        {/* Données */}
        <Section title="Données">
          <Row
            icon="document-attach-outline"
            label="Importer mes séances"
            sublabel="Fichier .csv de Liftoff ou FitNotes"
            color={FORGE.accent}
            onPress={handlePickFile}
          />
        </Section>

        {/* Preview du fichier sélectionné */}
        {(fileName || preview !== null) && (
          <View style={{ marginHorizontal: 16, marginTop: -12, marginBottom: 28 }}>
            {fileName && (
              <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 10,
                backgroundColor: FORGE.bg2, borderRadius: 12, padding: 12,
                borderWidth: 1, borderColor: FORGE.border, marginBottom: 12,
              }}>
                <Ionicons name="document-text-outline" size={18} color={FORGE.accent} />
                <Text style={{ flex: 1, fontSize: 13, color: FORGE.text1, fontFamily: Font.medium }} numberOfLines={1}>
                  {fileName}
                </Text>
                <Pressable onPress={() => { setPreview(null); setFileName(null); }} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={FORGE.text3} />
                </Pressable>
              </View>
            )}

            {preview !== null && (
              preview.length === 0 ? (
                <View style={{
                  backgroundColor: 'rgba(255,92,108,0.08)', borderRadius: 12, padding: 14,
                  borderWidth: 1, borderColor: 'rgba(255,92,108,0.25)',
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Ionicons name="warning-outline" size={16} color={FORGE.danger} />
                    <Text style={{ color: FORGE.danger, fontFamily: Font.bold, fontSize: 13 }}>Format non reconnu</Text>
                  </View>
                  <Text style={{ color: FORGE.text3, fontFamily: Font.medium, fontSize: 12, lineHeight: 17 }}>
                    Choisis le fichier .csv exporté par Liftoff (en français) ou par FitNotes.
                  </Text>
                </View>
              ) : (
                <View style={{
                  backgroundColor: 'rgba(61,220,151,0.07)', borderRadius: 12, padding: 14,
                  borderWidth: 1, borderColor: 'rgba(61,220,151,0.25)', marginBottom: 12,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={FORGE.success} />
                    <Text style={{ color: FORGE.success, fontFamily: Font.bold, fontSize: 14 }}>
                      {preview.length} séance{preview.length > 1 ? 's' : ''} détectée{preview.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                  {preview.slice(0, 4).map(w => (
                    <Text key={w.id} style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2, marginBottom: 3 }}>
                      · {w.date} — {w.name}
                      <Text style={{ color: FORGE.text3 }}> ({w.exercises.reduce((s, e) => s + e.sets.length, 0)} séries)</Text>
                    </Text>
                  ))}
                  {preview.length > 4 && (
                    <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 4 }}>
                      ... et {preview.length - 4} autre{preview.length - 4 > 1 ? 's' : ''}
                    </Text>
                  )}
                </View>
              )
            )}

            {preview !== null && preview.length > 0 && (
              <Pressable
                onPress={handleImport}
                style={({ pressed }) => ({
                  padding: 16, borderRadius: 14, backgroundColor: FORGE.accentFill,
                  alignItems: 'center', opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ fontSize: 15, fontFamily: Font.bold, color: FORGE.onAccentFill }}>
                  Importer {preview.length} séance{preview.length > 1 ? 's' : ''}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Guide */}
        <Section title="Comment importer tes séances">
          {[
            { icon: 'settings-outline' as const,       text: 'Dans Liftoff ou FitNotes, exporte tes données en CSV depuis les paramètres' },
            { icon: 'folder-open-outline' as const,    text: 'Le fichier .csv est enregistré dans tes fichiers ou partagé par email' },
            { icon: 'document-attach-outline' as const, text: 'Reviens ici et appuie sur « Importer mes séances »' },
            { icon: 'cloud-upload-outline' as const,   text: "Sélectionne le fichier et confirme l'import" },
          ].map((step, i) => (
            <View key={i}>
              {i > 0 && <Divider />}
              <View style={{
                flexDirection: 'row', alignItems: 'flex-start', gap: 14,
                paddingHorizontal: 16, paddingVertical: 13,
              }}>
                <View style={{
                  width: 28, height: 28, borderRadius: 14,
                  backgroundColor: FORGE.accentDim, alignItems: 'center', justifyContent: 'center', marginTop: 1,
                }}>
                  <Text style={{ fontSize: 11, fontFamily: Font.extrabold, color: FORGE.accent }}>{i + 1}</Text>
                </View>
                <Text style={{ flex: 1, fontFamily: Font.medium, fontSize: 13, color: FORGE.text2, lineHeight: 19 }}>{step.text}</Text>
              </View>
            </View>
          ))}
        </Section>

        {/* App */}
        <Section title="Application">
          <Row icon="barbell-outline" label="FitBoi" sublabel={`Version ${Constants.expoConfig?.version}`} color={FORGE.cyan} onPress={() => {}} chevron={false} />
          <Divider />
          <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3, lineHeight: 18, paddingHorizontal: 16, paddingVertical: 13 }}>
            Images et mouvements 3D : talktofit-3d-exercises, © 2026 Mustafa Cihat Aykaş, et gym3d, © 2026 devteamdrew (licence MIT). Noms adaptés de MoveKit (CC BY 4.0).
          </Text>
        </Section>
      </ScrollView>

      {loading && (
        <View style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
        }}>
          <View style={{ backgroundColor: FORGE.bg2, borderRadius: 16, padding: 24, alignItems: 'center', gap: 12 }}>
            <Ionicons name="cloud-upload-outline" size={32} color={FORGE.accent} />
            <Text style={{ color: FORGE.text1, fontFamily: Font.semibold, fontSize: 14 }}>Lecture du fichier…</Text>
          </View>
        </View>
      )}
    </View>
  );
}
