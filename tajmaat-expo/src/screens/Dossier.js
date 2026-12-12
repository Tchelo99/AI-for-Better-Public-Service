/* 7 · Case tracking */
import { Pressable, ScrollView, View } from 'react-native';
import { I } from '../icons';
import { Btn, C, Card, Ico, Lbl, PressCard, Row, Txt, useDir } from '../ui';
import { Header, L, LangBtn, hhmm } from './common';

function FormCard({ t, go }) {
  return (
    <PressCard onPress={() => go('form')}>
      <Row gap={12}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={700} size={15}>{t.formTitle}</Txt>
          <Txt size={12} color={C.mute}>{t.s12Done}</Txt>
        </View>
        <I n="chev" s={18} flip />
      </Row>
    </PressCard>
  );
}

export function Dossier({ c }) {
  const { t, lang, go, kase, pros, formDone, withdraw } = c;
  const { endKey, start } = useDir();

  if (!kase) {
    return (
      <>
        <Header c={c} title={t.tabs[3]} />
        <ScrollView style={{ flex: 1 }}>
          <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 20 }}>
            <Card><Txt size={15} lh={1.5}>{t.noCase}</Txt></Card>
            {formDone && <FormCard t={t} go={go} />}
            <Btn label={t.assistant} onPress={() => go('assistant')} />
          </View>
        </ScrollView>
      </>
    );
  }

  const pro = [...(pros.lawyer || []), ...(pros.notary || [])].find((p) => p.id === kase.proId);
  const name = pro ? L(pro.name, lang) : '';
  const g = pro?.gender;
  const st = kase.status;
  const tm = kase.times || {};
  const steps = [
    [true, t.stepShared, t.today(hhmm(kase.sharedAt))],
    [!!tm.read, t.stepRead(name, g), tm.read ? t.today(hhmm(tm.read)) : t.waiting],
    [!!tm.accepted, t.stepAccepted, tm.accepted ? t.today(hhmm(tm.accepted)) : t.waiting],
    [false, t.stepRdv, t.rdvLater]
  ];
  const last = kase.messages?.[kase.messages.length - 1];
  const icon = st === 'accepted' ? 'check' : st === 'withdrawn' ? 'ban' : 'plane';

  return (
    <ScrollView style={{ flex: 1 }}>
      <View style={{ paddingTop: 24 + c.insets.top, paddingHorizontal: 20, paddingBottom: 24, backgroundColor: C.g, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 10 }}>
        <Ico size={48} bg={C.white16} style={{ borderRadius: 14, alignSelf: start }}><I n={icon} s={24} w={2.2} color="#fff" /></Ico>
        <Txt w={700} size={24} color="#fff" accessibilityRole="header">{t.sentHead[st]}</Txt>
        <Txt size={15} lh={1.5} color={C.soft}>{t.sentSub[st](name, g)}</Txt>
        <View style={{ position: 'absolute', top: 16 + c.insets.top, [endKey]: 16 }}><LangBtn c={c} light /></View>
      </View>

      <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 24 }}>
        <View style={{ gap: 12 }}>
          <Lbl>{t.follow}</Lbl>
          <Card style={{ gap: 16 }}>
            {steps.map(([on, label, sub], i) => (
              <Row key={i} gap={12} align="flex-start">
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? C.g : 'transparent', borderWidth: on ? 0 : 2, borderStyle: 'dashed', borderColor: '#A9B5AF' }}>
                  {on && <I n="check" s={14} w={3} color="#fff" />}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt w={700} size={15} color={on ? C.ink : C.mute}>{label}</Txt>
                  <Txt size={13} color={C.mute}>{sub}</Txt>
                </View>
              </Row>
            ))}
          </Card>
        </View>

        {last && st !== 'withdrawn' && (
          <View style={{ gap: 12 }}>
            <Lbl>{t.lastMsg}</Lbl>
            <Card style={{ gap: 12 }}>
              <Row gap={10}>
                <Ico size={36}><Txt w={700} size={13} color={C.g} center>{pro && L(pro.initials, lang)}</Txt></Ico>
                <Txt w={700} size={14} style={{ flex: 1 }}>{name}</Txt>
                <Txt size={12} color={C.mute}>{hhmm(last.at)}</Txt>
              </Row>
              <Txt size={14} lh={1.6}>{L(last.text, lang)}</Txt>
              <Row gap={8}>
                <Btn label={t.reply} minHeight={48} style={{ flex: 1 }} />
                <Btn label={t.bookRdv} variant="line" minHeight={48} style={{ flex: 1 }} />
              </Row>
            </Card>
          </View>
        )}

        {formDone && (
          <View style={{ gap: 12 }}>
            <Lbl>{t.otherFiles}</Lbl>
            <FormCard t={t} go={go} />
          </View>
        )}

        {st !== 'withdrawn' && (
          <Pressable accessibilityRole="button" onPress={withdraw} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
            <Txt w={600} size={14} color={C.red} center>{t.withdraw}</Txt>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
