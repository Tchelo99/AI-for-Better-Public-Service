// Design tokens (same as the web app's styles.css) and small shared building blocks.
import { createContext, useContext } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { I } from './icons';

export const C = {
  g: '#0E5E4B', gd: '#0A4537', gl: '#E6F0EC', ink: '#14211D', mute: '#56635E', line: '#E1E5E0', line2: '#CFD8D3',
  bg: '#F6F7F5', page: '#E9ECE8', gold: '#F2D29B', sand: '#FBF3E4', sandline: '#EBD7B0', sandink: '#5C3F10',
  amber: '#7A4F0E', ok: '#1E6B3A', okbg: '#E3F1E8', red: '#9A2C1F', soft: '#D5E8E1', white16: 'rgba(255,255,255,0.16)', white14: 'rgba(255,255,255,0.14)'
};

// Custom fonts need one family per weight (fontWeight alone does not pick a weight on Android).
const FR = { 400: 'IBMPlexSans_400Regular', 500: 'IBMPlexSans_500Medium', 600: 'IBMPlexSans_600SemiBold', 700: 'IBMPlexSans_700Bold' };
const AR = { 400: 'IBMPlexSansArabic_400Regular', 500: 'IBMPlexSansArabic_500Medium', 600: 'IBMPlexSansArabic_600SemiBold', 700: 'IBMPlexSansArabic_700Bold' };
const MONO = 'IBMPlexMono_500Medium';

/* Direction.
 * The app flips between Arabic (RTL) and French (LTR) live, without restarting, so the mirroring is done
 * here instead of with I18nManager.forceRTL (which needs an app reload). If the phone itself runs in RTL,
 * React Native already mirrors the layout: `flip` accounts for that so the result is always correct. */
export const DirCtx = createContext(false);
const deviceRTL = () => !!(I18nManager.isRTL ?? I18nManager.getConstants?.().isRTL); // isRTL is undefined on web
export function useDir() {
  const rtl = useContext(DirCtx);
  const flip = rtl !== deviceRTL();
  return {
    rtl,
    flip,
    row: flip ? 'row-reverse' : 'row',
    start: flip ? 'flex-end' : 'flex-start', // alignSelf / alignItems toward the reading start
    end: flip ? 'flex-start' : 'flex-end',
    ta: flip ? 'right' : 'left',
    endKey: flip ? 'left' : 'right' // absolute position on the reading end side (RN swaps left/right itself in device RTL)
  };
}

/** Text. w = weight (400–700), size, color, center, mono, lh = line height ratio. */
export function Txt({ w = 400, size = 16, color = C.ink, center, mono, lh, style, children, ...rest }) {
  const { rtl, ta } = useDir();
  return (
    <Text
      {...rest}
      style={[{
        fontFamily: mono ? MONO : (rtl ? AR : FR)[w] || FR[400],
        fontSize: size,
        color,
        textAlign: center ? 'center' : ta,
        writingDirection: mono ? 'ltr' : rtl ? 'rtl' : 'ltr',
        lineHeight: lh ? Math.round(size * lh) : undefined
      }, style]}
    >
      {children}
    </Text>
  );
}

/** Section label (uppercase in French, larger in Arabic). */
export function Lbl({ children, style, color = C.mute }) {
  const { rtl } = useDir();
  return (
    <Txt w={600} size={rtl ? 14 : 12} color={color} accessibilityRole="header"
      style={[rtl ? null : { letterSpacing: 0.5, textTransform: 'uppercase' }, style]}>
      {children}
    </Txt>
  );
}

export const Small = ({ children, center, color = C.mute, style }) => <Txt size={12} lh={1.5} color={color} center={center} style={style}>{children}</Txt>;

export function Row({ children, gap = 0, align = 'center', justify, wrap, style }) {
  const { row } = useDir();
  return <View style={[{ flexDirection: row, alignItems: align, justifyContent: justify, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export const Card = ({ children, style }) => (
  <View style={[{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 16 }, style]}>{children}</View>
);

export function PressCard({ children, onPress, style, label }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [{ backgroundColor: '#fff', borderWidth: 1, borderColor: pressed ? C.g : C.line, borderRadius: 16, padding: 16 }, style]}>
      {children}
    </Pressable>
  );
}

/** Rounded icon tile. */
export const Ico = ({ n, size = 40, bg = C.gl, color = C.g, s = 20, children, style }) => (
  <View style={[{ width: size, height: size, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
    {children || <I n={n} s={s} color={color} />}
  </View>
);

/** Main button. variant: primary | gold | line. */
export function Btn({ label, icon, variant = 'primary', disabled, onPress, style, minHeight = 52 }) {
  const { row } = useDir();
  const bg = disabled ? '#DCE2DE' : variant === 'gold' ? C.gold : variant === 'line' ? '#fff' : C.g;
  const fg = disabled ? C.mute : variant === 'primary' ? '#fff' : C.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: row, alignItems: 'center', justifyContent: 'center', gap: 8, minHeight, paddingHorizontal: 18, borderRadius: 14,
        backgroundColor: pressed && !disabled && variant === 'primary' ? C.gd : bg,
        borderWidth: variant === 'line' ? 1 : 0, borderColor: C.line2, opacity: pressed && variant !== 'primary' ? 0.85 : 1
      }, style]}>
      {icon && <I n={icon} s={18} color={fg} />}
      <Txt w={600} size={15} color={fg} center style={{ flexShrink: 1 }}>{label}</Txt>
    </Pressable>
  );
}

/** Checkbox drawing (the surrounding Pressable handles the tap). */
export const Check = ({ on, size = 22, style }) => (
  <View style={[{ width: size, height: size, borderRadius: 5, borderWidth: 2, borderColor: on ? C.g : '#8A968F', backgroundColor: on ? C.g : '#fff', alignItems: 'center', justifyContent: 'center' }, style]}>
    {on && <I n="check" s={size - 6} w={3} color="#fff" />}
  </View>
);

/** Pill-shaped chip. tone: green | sand | out | grey. */
export function Chip({ label, tone = 'green', onPress, small }) {
  const tones = {
    green: { bg: C.gl, fg: C.g, bd: C.gl },
    sand: { bg: C.sand, fg: C.amber, bd: C.sand },
    out: { bg: '#fff', fg: C.ink, bd: C.line2 },
    grey: { bg: '#F3F6F4', fg: C.ink, bd: '#F3F6F4' }
  }[tone];
  const box = {
    backgroundColor: tones.bg, borderColor: tones.bd, borderWidth: 1, borderRadius: 999, justifyContent: 'center',
    paddingHorizontal: tone === 'out' ? 14 : small ? 10 : 12, paddingVertical: tone === 'out' ? 0 : small ? 4 : 5, minHeight: tone === 'out' ? 40 : undefined
  };
  const text = <Txt w={500} size={tone === 'out' ? 14 : small ? 12 : 13} color={tones.fg}>{label}</Txt>;
  if (!onPress) return <View style={box}>{text}</View>;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [box, pressed && { opacity: 0.7 }]}>{text}</Pressable>;
}

/** Small rounded tag (topic). */
export function Tag({ label }) {
  const { start } = useDir();
  return (
    <View style={{ alignSelf: start, backgroundColor: C.gl, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <Txt w={600} size={12} color={C.g}>{label}</Txt>
    </View>
  );
}

/** Confidence badge: high | medium | low. */
export function Conf({ level, label }) {
  const { start } = useDir();
  const [bg, fg] = { high: [C.okbg, C.ok], medium: ['#FBF0DC', C.amber], low: ['#F6E1DD', C.red] }[level] || [C.gl, C.g];
  return (
    <Row gap={6} style={{ alignSelf: start, backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: fg }} />
      <Txt w={600} size={12} color={fg}>{label}</Txt>
    </Row>
  );
}

/** Sand-coloured note box. */
export function Note({ icon, children }) {
  return (
    <Row gap={10} align="flex-start" style={{ backgroundColor: C.sand, borderWidth: 1, borderColor: C.sandline, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 }}>
      {icon && <I n={icon} s={18} color="#8A5A12" style={{ marginTop: 2 }} />}
      <Txt size={13} lh={1.5} color={C.sandink} style={{ flex: 1 }}>{children}</Txt>
    </Row>
  );
}

/** Bulleted (•) or numbered list. */
export function List({ items, numbered, size = 14, gap = 6 }) {
  return (
    <View style={{ gap }}>
      {items.map((s, i) => (
        <Row key={i} gap={8} align="flex-start">
          <Txt size={size} lh={1.5} style={{ minWidth: numbered ? 16 : 10 }}>{numbered ? `${i + 1}.` : '•'}</Txt>
          <Txt size={size} lh={1.5} style={{ flex: 1 }}>{s}</Txt>
        </Row>
      ))}
    </View>
  );
}

export const shadow = { shadowColor: '#0E5E4B', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 };
