import { ReactNode, useRef } from 'react';
import { Pressable, Animated, View } from 'react-native';
import { useTheme } from '@/constants/useTheme';

interface Props {
  children: ReactNode;
  onAction: () => void;
}

export function HoldToEditRow({ children, onAction }: Props) {
  const FORGE = useTheme();
  const fillAnim = useRef(new Animated.Value(0)).current;

  function handlePressIn() {
    Animated.timing(fillAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: false, // width/backgroundColor requires false
    }).start();
  }

  function handlePressOut() {
    Animated.timing(fillAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }

  return (
    <Pressable
      onLongPress={onAction}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      delayLongPress={350}
      style={({ pressed }) => ({ 
        overflow: 'hidden', 
        borderRadius: 12,
        opacity: pressed ? 0.9 : 1
      })}
    >
      <Animated.View style={{
        position: 'absolute',
        left: 0, top: 0, bottom: 0,
        backgroundColor: FORGE.accentDim,
        width: fillAnim.interpolate({
          inputRange: [0, 1],
          outputRange: ['0%', '100%']
        })
      }} />
      <View style={{ backgroundColor: 'transparent' }}>
        {children}
      </View>
    </Pressable>
  );
}
