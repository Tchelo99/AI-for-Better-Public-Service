/* 5 · Lawyers and notaries */
import { Pressable, ScrollView, View } from 'react-native';
import { I } from '../icons';
import { Btn, C, Chip, Note, Row, Txt, shadow } from '../ui';
import { BackBtn, L, LangBtn, Loading } from './common';

function Meta({ icon, label }) {
  return <Row gap={6} style={{ flex: 1 }}><I n={icon} s={15} color={C.mute} /><Txt size={13} color={C.mute} style={{ flex: 1 }}>{label}</Txt></Row>;
}

export function Pros({ c }) {
  const { t, lang, go, kind, setKind, picked, setPicked, pros, user, answers, questions, ask } = c;
  const answered = questions && questions.every((_, i) => answers[i] !== undefined);
  const list = pros[kind];
  const sel = list?.find((p) => p.id === picked) || list?.[0];
  return (
    <>
      <View style={{ paddingTop: 14 + c.insets.top, paddingBottom: 14, paddingHorizontal: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: C.line, gap: 14 }}>
        <Row gap={12}>
          <BackBtn c={c} />
          <View style={{ flex: 1 }}>
            <Txt w={700} size={17} accessibilityRole="header">{t.prosTitle}</Txt>
            <Txt size={12} color={C.mute} style={{ marginTop: 2 }}>{t.prosSub}</Txt>
          </View>
          <LangBtn c={c} />
        </Row>
        <Row gap={4} style={{ padding: 4, backgroundColor: '#EEF1EE', borderRadius: 14 }}>
          {[['lawyer', t.lawyers], ['notary', t.notaries]].map(([k, label]) => {
            const on = kind === k;
            return (
              <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setKind(k)}
                style={[{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#fff' : 'transparent' },
                  on && { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 }]}>
                <Txt w={600} size={14} color={on ? C.g : C.mute} center>{label}</Txt>
              </Pressable>
            );
          })}
        </Row>
        <Row wrap gap={6}>
          {[L(user?.wilaya, lang), ...(kind === 'lawyer' ? t.critLawyer : t.critNotary)].filter(Boolean).map((x) => <Chip key={x} label={x} small />)}
        </Row>
      </View>

      <ScrollView style={{ flex: 1 }}>
        <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 12 }}>
          {!list ? <Loading t={t} /> : list.map((p) => {
            const on = p.id === sel.id;
            const tags = L(p.tags, lang);
            return (
              <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPicked(p.id)}
                style={[{ gap: 12, backgroundColor: '#fff', borderRadius: 18, padding: on ? 15 : 16, borderWidth: on ? 2 : 1, borderColor: on ? C.g : C.line }, on && shadow]}>
                <Row gap={12}>
                  <View style={{ width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === 'notary' ? C.sand : C.gl }}>
                    <Txt w={700} size={18} color={kind === 'notary' ? C.amber : C.g} center>{L(p.initials, lang)}</Txt>
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Txt w={700} size={16}>{L(p.name, lang)}</Txt>
                    <Row gap={5}><I n="shield" s={14} w={2.2} color={C.ok} /><Txt w={600} size={12} color={C.ok} style={{ flex: 1 }}>{L(p.verified, lang)}</Txt></Row>
                  </View>
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? C.g : '#A9B5AF' }} />
                </Row>
                <Row wrap gap={6}>{tags.map((x) => <Chip key={x} label={x} tone="grey" small />)}</Row>
                <View style={{ gap: 8 }}>
                  <Row gap={8}><Meta icon="brief" label={L(p.years, lang)} /><Meta icon="pin" label={L(p.place, lang)} /></Row>
                  <Row gap={8}><Meta icon="bubble" label={t.langs} /><Meta icon="clock" label={L(p.reply, lang)} /></Row>
                </View>
                <Txt size={13} lh={1.5} style={{ backgroundColor: C.bg, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, overflow: 'hidden' }}>{L(p.why, lang)}</Txt>
              </Pressable>
            );
          })}
          <Txt size={12} lh={1.5} color={C.mute} center>{t.fictive}</Txt>
          {sel && kind === 'notary' && <Note>{t.notaryLater}</Note>}
          {sel && kind === 'lawyer' && (answered
            ? <Btn label={t.continueWith(L(sel.name, lang))} onPress={() => go('consent')} />
            : <Btn label={t.answerFirst} onPress={() => ask(t.suggestions[1])} />)}
        </View>
      </ScrollView>
    </>
  );
}
