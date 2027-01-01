import { useEffect, type ReactNode } from 'react';
import { View, Text, Pressable, type ViewStyle } from 'react-native';
import Animated, {
  Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { TabIndicator } from '@/components/ui/kit';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useNavigationState } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FORGE, Font } from '@/constants/theme';
import { useStore } from '@/constants/store';
import { useHaptics } from '@/constants/useHaptics';

const TABS = [
  { name: 'index', label: 'Accueil', icon: 'home', color: '#4796FF' },
  { name: 'entrainement', label: 'Séances', icon: 'clipboard', color: '#FFAC45' },
  { name: 'progres', label: 'Progrès', icon: 'stats-chart', color: '#4BD6B0' },
  { name: 'rang', label: 'Rangs', icon: 'star', color: '#FF9900' },
  { name: 'profil', label: 'Profil', icon: 'person', color: '#AA39CA' },
] as const;

const loop = (duration: number) => ({ duration, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System });

// Flamme du bandeau « séance en cours » : elle ondule, respire, avec un halo et une braise qui monte.
function BannerFlame() {
  const reduceMotion = useReducedMotion();
  const sway = useSharedValue(0);
  const lift = useSharedValue(0);
  const ember = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    sway.value = withRepeat(withTiming(1, loop(560)), -1, true);
    lift.value = withRepeat(withTiming(1, loop(820)), -1, true);
    ember.value = withRepeat(withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }), -1, false);
  }, [reduceMotion, sway, lift, ember]);

  const flameStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift.value * 1.5 },
      { rotate: `${-5 + sway.value * 10}deg` },
      { scale: 1 + lift.value * 0.1 },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + lift.value * 0.32,
    transform: [{ scale: 0.85 + lift.value * 0.35 }],
  }));
  const emberStyle = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - ember.value) * (ember.value < 0.08 ? ember.value / 0.08 : 1),
    transform: [{ translateY: -ember.value * 13 }, { translateX: Math.sin(ember.value * 7) * 3 }, { scale: 1 - ember.value * 0.5 }],
  }));

  return (
    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: FORGE.orange }, glowStyle]} />
      <Animated.View style={[{ alignItems: 'center', justifyContent: 'center' }, flameStyle]}>
        <Ionicons name="flame" size={26} color={FORGE.orange} />
        <View style={{ position: 'absolute', bottom: 5 }}>
          <Ionicons name="flame" size={12} color="#FFE29A" />
        </View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 3, width: 3, height: 3, borderRadius: 1.5, backgroundColor: FORGE.amber }, emberStyle]} />
    </View>
  );
}

/** L’icône saute quand son onglet s’ouvre. */
function TabIcon({ focused, style, children }: { focused: boolean; style: ViewStyle; children: ReactNode }) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (focused) pop.value = withSequence(withTiming(0.82, { duration: 80 }), withSpring(1, { damping: 11, stiffness: 320 }));
  }, [focused, pop]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}

/** L’écran arrive du côté de son onglet. Il reste toujours visible, jamais noir. */
function TabScene({ routeKey, children }: { routeKey: string; children: ReactNode }) {
  const side = useNavigationState(state => Math.sign(state.routes.findIndex(route => route.key === routeKey) - state.index));
  const motion = useAnimatedStyle(() => ({
    opacity: withTiming(side ? 0.5 : 1, { duration: side ? 0 : 200 }),
    transform: [{ translateX: withTiming(side * 28, { duration: side ? 0 : 280, easing: Easing.out(Easing.cubic) }) }],
  }));
  return <Animated.View style={[{ flex: 1 }, motion]}>{children}</Animated.View>;
}

function ArcadeTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const haptic = useHaptics();
  const { active } = useStore();
  const currentName = state.routes[state.index]?.name;

  const selected = TABS.findIndex(tab => tab.name === currentName);

  const go = (name: string) => {
    haptic.selection();
    navigation.navigate(name);
  };

  return (
    <View style={{ backgroundColor: FORGE.nav, paddingBottom: insets.bottom, borderTopWidth: 1, borderTopColor: FORGE.border2 }}>
      {active && (
        <Pressable
          onPress={() => { haptic.medium(); router.push('/workout'); }}
          accessibilityRole="button"
          accessibilityLabel={`${active.name} en cours, reprendre la séance`}
          style={({ pressed }) => ({
            flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48, paddingHorizontal: 14,
            backgroundColor: FORGE.orangeDim, opacity: pressed ? 0.7 : 1,
          })}
        >
          <BannerFlame />
          <Text numberOfLines={1} style={{ flex: 1, color: FORGE.text1, fontFamily: Font.semibold }}>{active.name} en cours</Text>
          <Text style={{ color: FORGE.amber, fontFamily: Font.bold }}>Reprendre</Text>
          <Ionicons name="play" size={16} color={FORGE.amber} />
        </Pressable>
      )}
      <View style={{ flexDirection: 'row' }}>
        {TABS.map(tab => {
          const focused = currentName === tab.name;
          return (
            <Pressable
              key={tab.name}
              onPress={() => go(tab.name)}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.label}
              style={({ pressed }) => ({
                flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 64,
                paddingVertical: 8,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <TabIcon focused={focused} style={{ width: 30, height: 30, justifyContent: 'center', alignItems: 'center',
                backgroundColor: ['rang', 'profil'].includes(tab.name) ? tab.color : 'transparent',
                borderRadius: tab.name === 'profil' ? 15 : 10 }}>
                <Ionicons name={tab.icon} size={tab.name === 'rang' ? 21 : tab.name === 'profil' ? 24 : 30}
                  color={tab.name === 'rang' ? '#FFF3D2' : tab.name === 'profil' ? '#EA9BFF' : tab.color} />
                {tab.name === 'entrainement' && (
                  <View style={{ position: 'absolute', top: 8, width: 16, height: 18, borderRadius: 2, backgroundColor: '#FFF8E8', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="menu" size={14} color="#C8BFAF" />
                  </View>
                )}
                {tab.name === 'index' && (
                  <View style={{ position: 'absolute', bottom: 3, width: 10, height: 15, backgroundColor: '#D5EDFF', borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
                )}
              </TabIcon>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{
                fontFamily: focused ? Font.bold : Font.medium, fontSize: 12,
                color: focused ? FORGE.accent : FORGE.text2,
              }}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
        {selected >= 0 && <TabIndicator index={selected} count={TABS.length} top />}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={props => <ArcadeTabBar {...props} />}
      screenOptions={{ headerShown: false }}
      screenLayout={({ route, children }) => <TabScene routeKey={route.key}>{children}</TabScene>}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="entrainement" />
      <Tabs.Screen name="progres" />
      <Tabs.Screen name="rang" />
      <Tabs.Screen name="profil" />

      {/* Routes conservées mais hors barre d'onglets */}
      <Tabs.Screen name="seance" options={{ href: null }} />
      <Tabs.Screen name="historique" options={{ href: null }} />
      <Tabs.Screen name="programmes" options={{ href: null }} />
      <Tabs.Screen name="exercices" options={{ href: null }} />
    </Tabs>
  );
}
