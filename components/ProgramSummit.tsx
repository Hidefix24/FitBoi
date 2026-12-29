import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export function ProgramSummit() {
  return (
    <View style={{ width: '100%', aspectRatio: 320 / 138 }}>
      <Svg width="100%" height="100%" viewBox="0 0 320 138">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#73C2F3" />
            <Stop offset="1" stopColor="#E1F7FF" />
          </LinearGradient>
        </Defs>
        <Path fill="url(#sky)" d="M0 0H320V138H0Z" />
        <Path fill="#fff" d="M0 71Q9 48 28 62Q45 45 60 71Q77 62 89 79H0ZM238 42Q244 30 255 35Q270 18 284 35Q296 30 301 39L320 42ZM0 138Q12 93 38 114Q60 90 91 138M245 138Q250 92 286 110Q308 81 320 103V138" />
        <Path fill="#E0EBF6" d="M47 138L100 87L151 138Z" />
        <Path fill="#fff" d="M57 138L100 87L85 138Z" />
        <Path fill="#D4AD78" d="M202 12H206V55H202Z" />
        <Path fill="#338FF0" d="M206 14H226V18H238V36H220V32H206Z" />
        <Path fill="#2656AC" d="M206 14H213V23H206ZM213 23H220V32H213ZM220 14H226V23H220ZM226 27H232V36H226ZM232 18H238V27H232Z" />
        <Path fill="#76889B" d="M86 138L204 46L294 138Z" />
        <Path fill="#48596B" d="M204 46L226 138H194ZM204 46L158 138H128Z" />
        <Path fill="#fff" d="M86 138L204 46L294 138H266L236 111L225 117L204 83L186 126L181 104L160 122L150 113L129 138Z" />
        <Path fill="#D8E9F7" d="M204 46L294 138H266L236 111L225 117L204 83Z" />
      </Svg>
    </View>
  );
}
