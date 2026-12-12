/* 1 · Home */
import { Pressable, ScrollView, View } from 'react-native';
import { I } from '../icons';
import { C, Chip, Ico, Lbl, Note, PressCard, Row, Tag, Txt, useDir } from '../ui';
import { L, LangBtn, Loading } from './common';

export function Home({ c }) {
  const { t, lang, go, ask, user, kase, pros } = c;
  const { start } = useDir();
  if (!user) return <ScrollView style={{ flex: 1 }}><Loading t={t} /></ScrollView>;
  const icons = ['list', 'scale', 'mail', 'doc', 'pen', 'user'];
  const targets = [() => ask(t.suggestions[0]), () => ask(t.suggestions[1]), () => go('assistant'), () => go('assistant'), () => go('form'), () => go('pros')];
  const pro = kase && [...(pros.lawyer || []), ...(pros.notary || [])].find((p) => p.id === kase.proId);
  const pairs = [[0, 1], [2, 3], [4, 5]];
  return (
    <ScrollView style={{ flex: 1 }}>
      <View style={{ paddingTop: 20 + c.insets.top, paddingHorizontal: 20, paddingBottom: 24, backgroundColor: C.g, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 16 }}>
        <Row justify="space-between" gap={8}>
          <Txt w={700} size={18} color="#fff">{t.app}</Txt>
          <Row gap={6}>
            <LangBtn c={c} light />
            <Row gap={6} style={{ backgroundColor: C.white14, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999 }}>
              <I n="pin" s={14} color="#fff" />
              <Txt w={600} size={12} color="#fff">{L(user.wilaya, lang)}</Txt>
            </Row>
          </Row>
        </Row>
        <View>
          <Txt w={700} size={26} lh={1.25} color="#fff" accessibilityRole="header">{t.helloWord} {L(user.name, lang)}</Txt>
          <Txt size={15} lh={1.5} color={C.soft} style={{ marginTop: 6 }}>{t.heroSub}</Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t.askAssistant} onPress={() => ask(t.searchPh)}>
          <Row gap={10} style={{ backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 }}>
            <I n="search" color={C.g} />
            <Txt size={15} color={C.mute} style={{ flex: 1 }}>{t.searchPh}</Txt>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.g, alignItems: 'center', justifyContent: 'center' }}><I n="up" s={16} color="#fff" /></View>
          </Row>
        </Pressable>
        <Row justify="space-between" gap={8}>
          <Txt size={12} color={C.soft} style={{ flexShrink: 1 }}>{t.msgsLeft(c.left, user.messagesTotal)}</Txt>
          <Txt w={600} size={12} color={C.gold}>{t.premium}</Txt>
        </Row>
      </View>

      <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 20 }}>
        <Note icon="shield">{t.trust}</Note>

        <View style={{ gap: 12 }}>
          <Lbl>{t.whatToDo}</Lbl>
          {pairs.map((pair) => (
            <Row key={pair[0]} gap={12} align="stretch">
              {pair.map((i) => {
                const [title, sub] = t.jobs[i];
                const dark = i === 5;
                return (
                  <Pressable key={i} accessibilityRole="button" onPress={targets[i]}
                    style={({ pressed }) => ({ flex: 1, gap: 8, padding: 14, minHeight: 118, borderRadius: 16, borderWidth: 1, backgroundColor: dark ? C.g : '#fff', borderColor: dark || pressed ? C.g : C.line })}>
                    <Ico n={icons[i]} bg={dark ? C.white16 : C.gl} color={dark ? '#fff' : C.g} style={{ alignSelf: start }} />
                    <Txt w={700} size={15} color={dark ? '#fff' : C.ink}>{title}</Txt>
                    <Txt size={12} lh={1.4} color={dark ? C.soft : C.mute}>{sub}</Txt>
                  </Pressable>
                );
              })}
            </Row>
          ))}
        </View>

        <View style={{ gap: 12 }}>
          <Row justify="space-between">
            <Lbl>{t.byDomain}</Lbl>
            <Pressable accessibilityRole="button" onPress={() => go('pros')} hitSlop={10}><Txt w={600} size={13} color={C.g}>{t.seeAll}</Txt></Pressable>
          </Row>
          <Row wrap gap={8}>
            {t.domains.map(([d, notary]) => <Chip key={d} label={d} tone={notary ? 'sand' : 'green'} onPress={() => go('pros', notary ? 'notary' : 'lawyer')} />)}
          </Row>
        </View>

        {kase && kase.status !== 'withdrawn' && pro && (
          <View style={{ gap: 12 }}>
            <Lbl>{t.currentCase}</Lbl>
            <PressCard onPress={() => go('dossier')}>
              <Row gap={12}>
                <Ico n="folder" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt w={700} size={15}>{t.caseTitle}</Txt>
                  <Txt size={12} color={C.mute}>{t.caseShared(L(pro.name, lang))}</Txt>
                </View>
                <Tag label={t.sentHead[kase.status]} />
              </Row>
            </PressCard>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
