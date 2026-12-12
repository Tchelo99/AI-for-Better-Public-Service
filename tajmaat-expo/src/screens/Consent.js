/* 6 · Brief and consent */
import { Pressable, ScrollView, View } from 'react-native';
import { Btn, C, Card, Check, Ico, Lbl, List, Row, Txt } from '../ui';
import { Header, L, Loading } from './common';

function Sec({ title, first, children }) {
  return (
    <View style={{ gap: 6, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: first ? 0 : 1, borderTopColor: '#EEF1EE' }}>
      <Lbl color={C.g}>{title}</Lbl>
      {children}
    </View>
  );
}

function ShareRow({ on, label, onPress }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress}>
      <Row gap={12} style={{ minHeight: 44 }}><Check on={on} /><Txt size={14} style={{ flex: 1 }}>{label}</Txt></Row>
    </Pressable>
  );
}

export function Consent({ c }) {
  const { t, lang, sel, brief, share, setShare, consent, setConsent, sendBrief, sending } = c;
  if (!sel) return <><Header c={c} title={t.briefTitle} onBack={c.back} /><Loading t={t} /></>;
  const name = L(sel.name, lang);
  return (
    <>
      <Header c={c} title={t.briefTitle} sub={t.briefSub} onBack={c.back} />
      <ScrollView style={{ flex: 1 }}>
        <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 20 }}>
          <Card style={{ paddingVertical: 12, paddingHorizontal: 14 }}>
            <Row gap={12}>
              <Ico size={44}><Txt w={700} size={15} color={C.g} center>{L(sel.initials, lang)}</Txt></Ico>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={12} color={C.mute}>{t.recipient(sel.gender)}</Txt>
                <Txt w={700} size={15}>{name}</Txt>
              </View>
              <Txt w={600} size={12} color={C.ok}>{t.verifiedF(sel.gender)}</Txt>
            </Row>
          </Card>

          <View style={{ gap: 10 }}>
            <Row justify="space-between" align="flex-end" gap={8}>
              <Lbl style={{ flexShrink: 1 }}>{brief?.title || t.briefTitle}</Lbl>
              <Txt size={12} color={C.mute}>{t.byAssistant}</Txt>
            </Row>
            {!brief ? <Txt size={12} color={C.mute}>{t.generating}</Txt> : (
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                <Sec first title={t.secFacts}><List items={brief.facts} gap={4} /></Sec>
                <Sec title={t.secParties}><Txt size={14} lh={1.6}>{brief.parties}</Txt></Sec>
                <Sec title={t.secWants}><Txt size={14} lh={1.6}>{brief.wants}</Txt></Sec>
                <Sec title={t.secArticles}><Txt size={14} lh={1.6}>{brief.articles}</Txt></Sec>
                <Sec title={t.secOpen}><List items={brief.open_questions} gap={4} /></Sec>
              </Card>
            )}
          </View>

          <View style={{ gap: 4 }}>
            <Lbl style={{ marginBottom: 6 }}>{t.youShare}</Lbl>
            <ShareRow on={share.docs} label={t.shareDocs} onPress={() => setShare({ ...share, docs: !share.docs })} />
            <ShareRow on={share.phone} label={t.sharePhone} onPress={() => setShare({ ...share, phone: !share.phone })} />
          </View>

          {/* Explicit consent: nothing reaches the professional without this box ticked. */}
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(!consent)}
            style={{ backgroundColor: '#fff', borderWidth: 2, borderColor: consent ? C.g : C.line, borderRadius: 16, padding: 14 }}>
            <Row gap={12} align="flex-start">
              <Check on={consent} style={{ marginTop: 3 }} />
              <Txt size={14} lh={1.6} style={{ flex: 1 }}>{t.consentText[0]}<Txt w={700} size={14} lh={1.6}>{name}</Txt>{t.consentText[1]}</Txt>
            </Row>
          </Pressable>

          <Btn disabled={!consent || !brief || sending} icon={consent ? 'plane' : undefined} label={consent ? t.shareBtn : t.tickToShare} onPress={sendBrief} />
          <Txt size={12} lh={1.5} color={C.mute} center style={{ marginTop: -6 }}>{t.law1807}</Txt>
        </View>
      </ScrollView>
    </>
  );
}
