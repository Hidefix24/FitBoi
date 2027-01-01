import React, { useEffect } from 'react';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { View, Text, Pressable, useWindowDimensions, type ViewStyle, type TextStyle, type StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FORGE, Font, Type, Radius } from '@/constants/theme';
import { rankDisplay } from '@/constants/gamification';
import { Tap } from '@/components/ui/motion';

// ─── Typography ─────────────────────────────────────────────────────────────
export function Display({ children, size = 28, color = FORGE.text1, style }: {
  children: React.ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle>;
}) {
  return (
    <Text style={[{
      fontFamily: Font.black, fontSize: size, color,
      letterSpacing: -size * 0.035, lineHeight: size * 1.06,
    }, style]}>
      {children}
    </Text>
  );
}

export function Label({ children, color = FORGE.text3, style }: {
  children: React.ReactNode; color?: string; style?: StyleProp<TextStyle>;
}) {
  return (
    <Text style={[{ fontFamily: Font.semibold, fontSize: 12, color, letterSpacing: 0 }, style]}>
      {children}
    </Text>
  );
}

// ─── Surfaces ──────────────────────────────────────────────────────────────
export function Card({ children, style, glow }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; glow?: string;
}) {
  return (
    <View style={[{
      backgroundColor: FORGE.bg2,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: glow ? `${glow}55` : FORGE.border,
      ...(glow && {
        shadowColor: glow, shadowOpacity: 0.28, shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 }, elevation: 6,
      }),
    }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginTop: 10 }}>
      <Text style={{ flex: 1, fontFamily: Font.bold, fontSize: 16, color: FORGE.text1, letterSpacing: -0.3 }}>{children}</Text>
      {right}
    </View>
  );
}

const settle = { duration: 210, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

export function TabIndicator({ index, count, top = false }: { index: number; count: number; top?: boolean }) {
  const width = useWindowDimensions().width / count;
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(index * width, settle) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[
      { position: 'absolute', left: 0, width, alignItems: 'center' },
      top ? { top: 0 } : { bottom: 0 }, motion,
    ]}>
      <View style={{ width: '68%', height: 3, borderRadius: 2, backgroundColor: FORGE.accent }} />
    </Animated.View>
  );
}

// ─── Navigation ────────────────────────────────────────────────────────────
export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Tap accessibilityRole="button" accessibilityLabel="Retour" onPress={onPress} depth={0.88}
      style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: FORGE.bg2 }}>
      <Ionicons name="chevron-back" size={24} color={FORGE.accent} />
    </Tap>
  );
}

// ─── Buttons ──────────────────────────────────────────────────────────────
export function NeonButton({ label, icon, onPress, color = FORGE.accentFill, textColor = FORGE.onAccentFill, style, disabled }: {
  label: string; icon?: keyof typeof Ionicons.glyphMap; onPress: () => void;
  color?: string; textColor?: string; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { scale.value = withTiming(0.97, { ...settle, duration: 100 }); }}
      onPressOut={() => { scale.value = withTiming(1, settle); }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [style, { opacity: disabled ? 0.35 : pressed ? 0.85 : 1 }]}
    >
      <Animated.View style={[{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: color, borderRadius: Radius.md, paddingVertical: 14, paddingHorizontal: 16,
        minHeight: 54, borderBottomWidth: 3,
        borderBottomColor: color === FORGE.accentFill ? '#3D1F6C' : 'rgba(0,0,0,0.2)',
      }, motion]}>
        {icon && <Ionicons name={icon} size={18} color={textColor} />}
        <Text style={{ fontFamily: Font.bold, fontSize: 16, color: textColor, flexShrink: 1, textAlign: 'center', letterSpacing: -0.2 }}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

// ─── Chips ───────────────────────────────────────────────────────────────
export function Chip({ label, color = FORGE.text2, active, onPress, icon }: {
  label: string; color?: string; active?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap;
}) {
  const content = (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill,
      backgroundColor: active ? `${color}22` : 'rgba(255,255,255,0.04)',
      borderWidth: 1, borderColor: active ? `${color}55` : 'transparent',
    }}>
      {icon && <Ionicons name={icon} size={12} color={active ? color : FORGE.text3} />}
      <Text style={{ fontFamily: Font.semibold, fontSize: 12, color: active ? color : FORGE.text3 }}>{label}</Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}>
      {content}
    </Tap>
  );
}

// ─── Progress ────────────────────────────────────────────────────────────
export function ProgressBar({ value, color = FORGE.accent, height = 6, track = 'rgba(255,255,255,0.07)' }: {
  value: number; color?: string; height?: number; track?: string;
}) {
  const pct = Math.max(0, Math.min(1, value));
  const level = useSharedValue(0);
  useEffect(() => { level.value = withTiming(pct, { ...settle, duration: 520 }); }, [pct, level]);
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: level.value }] }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color, transformOrigin: 'left center' }, fill]} />
    </View>
  );
}

// ─── Rank plate ─────────────────────────────────────────────────────────
export function RankBadge({ points, size = 64, showLabel = true, unplaced = false }: {
  points: number; size?: number; showLabel?: boolean; unplaced?: boolean;
}) {
  const d = rankDisplay(points);
  const color = unplaced ? FORGE.accent : d.tier.color;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 80 80" style={{ position: 'absolute' }}>
          <Path d="M40 1 74 17 70 53 40 79 10 53 6 17Z" fill={color} />
          <Path d="M6 17 40 1 74 17 64 23 40 12 16 23Z" fill="#FFF" opacity={0.55} />
          <Path d="M6 17 16 23 19 48 10 53Z" fill="#FFF" opacity={0.28} />
          <Path d="M74 17 64 23 61 48 70 53 40 79 40 66 61 48Z" fill="#101426" opacity={0.34} />
          <Path d="M40 12 64 23 61 48 40 66 19 48 16 23Z" fill={FORGE.bg2} />
          <Path d="M40 15 61 25 58 47 40 62 22 47 19 25Z" fill={color} opacity={0.24} />
        </Svg>
        {unplaced ? <Ionicons name="lock-closed" color={FORGE.accentTint} size={size * 0.31} /> :
          <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: Font.extrabold, fontSize: size * 0.29, color: FORGE.text1 }}>{d.division}</Text>}
      </View>
      {showLabel && <Text style={{ ...Type.caption, marginTop: 5 }}>{unplaced ? 'Non classé' : d.tier.name}</Text>}
    </View>
  );
}

// ─── Stat ───────────────────────────────────────────────────────────────
export function StatBox({ label, value, sub, color = FORGE.text1, icon }: {
  label: string; value: string; sub?: string; color?: string; icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={{ flex: 1, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' }}>
      {icon && <Ionicons name={icon} size={14} color={color} style={{ marginBottom: 4 }} />}
      <Text style={{ fontFamily: Font.black, fontSize: 22, color, letterSpacing: -0.8, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 2, textAlign: 'center' }}>{label}</Text>
      {sub ? <Text style={{ fontFamily: Font.medium, fontSize: 11, color: FORGE.text3, marginTop: 1 }}>{sub}</Text> : null}
    </View>
  );
}

// ─── Misc ───────────────────────────────────────────────────────────────
export function IconBubble({ name, color = FORGE.accent, size = 38, iconSize = 18 }: {
  name: keyof typeof Ionicons.glyphMap; color?: string; size?: number; iconSize?: number;
}) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size * 0.32,
      backgroundColor: `${color}18`,
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Ionicons name={name} size={iconSize} color={color} />
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: FORGE.border, marginVertical: 12 }, style]} />;
}

export function EmptyState({ icon, title, body }: { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24 }}>
      <IconBubble name={icon} size={52} iconSize={24} />
      <Text style={{ ...Type.headline, marginTop: 14, textAlign: 'center' }}>{title}</Text>
      {body ? <Text style={{ ...Type.caption, textAlign: 'center', lineHeight: 18, marginTop: 5 }}>{body}</Text> : null}
    </View>
  );
}
