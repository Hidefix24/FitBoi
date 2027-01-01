import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Font } from '@/constants/theme';

const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const BARS = [20, 15, 10];

export function PlateCalculator({ visible, initial, onClose }: { visible: boolean; initial: number; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [target, setTarget] = useState('');
  const [bar, setBar] = useState(20);

  useEffect(() => { if (visible) setTarget(initial > 0 ? String(initial) : ''); }, [visible, initial]);

  const total = parseFloat(target.replace(',', '.')) || 0;
  let perSide = Math.max(0, (total - bar) / 2);
  const platesOut: { plate: number; count: number }[] = [];
  for (const p of PLATES) {
    const c = Math.floor(perSide / p + 1e-9);
    if (c > 0) { platesOut.push({ plate: p, count: c }); perSide -= c * p; }
  }
  const exact = perSide < 0.01;

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? "none" : "slide"} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Pressable accessibilityLabel="Fermer" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }} onPress={onClose} />
      <View style={{ backgroundColor: FORGE.bg2, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: insets.bottom + 20, borderTopWidth: 1, borderTopColor: FORGE.border }}>
        <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: FORGE.border2, alignSelf: 'center', marginBottom: 16 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Ionicons name="disc" size={18} color={FORGE.cyan} />
          <Text style={{ fontSize: 16, fontFamily: Font.extrabold, color: FORGE.text1 }}>Calculateur de disques</Text>
        </View>
        <TextInput
          value={target}
          onChangeText={setTarget}
          placeholder="Poids total (kg)"
          placeholderTextColor={FORGE.text3}
          keyboardType="decimal-pad"
          autoFocus
          style={{ backgroundColor: FORGE.bg, borderRadius: 12, padding: 13, fontSize: 18, fontFamily: Font.bold, color: FORGE.text1, borderWidth: 1, borderColor: FORGE.border2, marginBottom: 10 }}
        />
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
          {BARS.map(b => (
            <Pressable key={b} onPress={() => setBar(b)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: bar === b ? FORGE.cyan : 'rgba(255,255,255,0.05)' }}>
              <Text style={{ fontSize: 12, fontFamily: Font.extrabold, color: bar === b ? FORGE.onAccent : FORGE.text3 }}>Barre {b} kg</Text>
            </Pressable>
          ))}
        </View>

        {total > 0 && (
          <>
            <Text style={{ fontSize: 11, fontFamily: Font.extrabold, color: FORGE.text3, marginBottom: 8 }}>
              Par côté {exact ? '' : `(il manque ${(perSide * 2).toFixed(2)} kg)`}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {platesOut.length === 0 && <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text3 }}>Barre seule ({bar} kg)</Text>}
              {platesOut.map(({ plate, count }) => (
                <View key={plate} style={{ backgroundColor: FORGE.cyanDim, borderWidth: 1, borderColor: 'rgba(34,229,255,0.4)', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <Text style={{ fontSize: 14, fontFamily: Font.black, color: FORGE.cyan }}>{count} × {plate} kg</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: Font.medium, fontSize: 12, color: FORGE.text2 }}>
              Total monté : <Text style={{ fontFamily: Font.extrabold, color: FORGE.text1 }}>{(bar + platesOut.reduce((s, p) => s + p.plate * p.count, 0) * 2).toFixed(2)} kg</Text>
            </Text>
          </>
        )}
      </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
