// Pieces shared by several screens.
import { Linking, Pressable, View } from 'react-native';
import { I } from '../icons';
import { C, Conf, Row, Txt, useDir } from '../ui';

export const L = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v); // pick a language from { fr, ar }
const pad2 = (n) => String(n).padStart(2, '0');
export const hhmm = (ms) => { const d = new Date(ms); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };

export function LangBtn({ c, light }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={c.t.langLabel} onPress={() => c.setLang(c.lang === 'ar' ? 'fr' : 'ar')}
      style={({ pressed }) => ({
        minWidth: 44, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8,
        backgroundColor: light ? C.white14 : '#fff', borderWidth: light ? 0 : 1, borderColor: C.line2, opacity: pressed ? 0.7 : 1
      })}>
      <Txt w={700} size={15} color={light ? '#fff' : C.g} center>{c.t.langBtn}</Txt>
    </Pressable>
  );
}

export function BackBtn({ c }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={c.t.back} onPress={c.back} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.bg : 'transparent' })}>
      <I n="back" s={22} flip />
    </Pressable>
  );
}

export function Header({ c, title, sub, onBack, right }) {
  return (
    <Row gap={12} style={{ paddingTop: 14 + c.insets.top, paddingBottom: 14, paddingHorizontal: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: C.line }}>
      {onBack && <BackBtn c={c} />}
      <View style={{ flex: 1 }}>
        <Txt w={700} size={17} accessibilityRole="header">{title}</Txt>
        {sub ? <Txt size={12} color={C.mute} style={{ marginTop: 2 }}>{sub}</Txt> : null}
      </View>
      {right}
      <LangBtn c={c} />
    </Row>
  );
}

export const Loading = ({ t }) => <Txt size={12} color={C.mute} center style={{ padding: 24 }}>{t.loading}</Txt>;

export function Tabs({ t, tab, go, bottom }) {
  const items = [['home', 'home'], ['assistant', 'chat'], ['pros', 'user'], ['dossier', 'folder']];
  return (
    <Row justify="space-around" style={{ paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(14, bottom), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line }} accessibilityRole="tablist">
      {items.map(([k, icon], i) => {
        const on = tab === k;
        return (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => go(k)}
            style={{ alignItems: 'center', gap: 4, minWidth: 72, padding: 6 }}>
            <I n={icon} s={22} w={1.8} color={on ? C.g : C.mute} />
            <Txt w={on ? 700 : 500} size={11} color={on ? C.g : C.mute} center>{t.tabs[i]}</Txt>
          </Pressable>
        );
      })}
    </Row>
  );
}

export function Source({ t, s }) {
  return (
    <View style={{ backgroundColor: '#F3F6F4', borderWidth: 1, borderColor: '#DCE4DF', borderRadius: 12, padding: 12, gap: 4 }}>
      <Row gap={6}>
        <I n="file" s={16} />
        <Txt w={700} size={13} style={{ flex: 1 }}>{t.officialSource}</Txt>
        {s.verified === false && <Conf level="medium" label={t.toVerify} />}
      </Row>
      <Txt size={13} lh={1.5}>{s.title}</Txt>
      <Txt size={13} lh={1.5} color={C.mute}>{s.ref}{s.date ? ' · ' + (s.dateKind === 'seen' ? t.seenOn + ' ' : '') + s.date : ''}</Txt>
      {s.url && (
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(s.url)}>
          <Txt w={600} size={13} color={C.g}>{s.url.replace(/^https?:\/\//, '')}</Txt>
        </Pressable>
      )}
    </View>
  );
}
