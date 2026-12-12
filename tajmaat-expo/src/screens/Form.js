/* 3 · S12 form filled from the ID card */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { I } from '../icons';
import { Btn, C, Card, Check, Ico, Lbl, Note, Row, Txt, useDir } from '../ui';
import { Header, L, Loading } from './common';

export function Form({ c }) {
  const { t, lang, form, checked, setChecked, formDone, setFormDone } = c;
  const { start } = useDir();
  const [keep, setKeep] = useState(false); // keep the ID in the document wallet (default: deleted after processing)
  const fields = form?.fields || [];
  const n = fields.filter((f) => checked[f.key]).length;
  const all = fields.length > 0 && n === fields.length;
  return (
    <>
      <Header c={c} title={t.formTitle} sub={t.formSub} onBack={c.back} />
      <ScrollView style={{ flex: 1 }}>
        <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 28, gap: 20 }}>
          <View style={{ gap: 10 }}>
            <Lbl>{t.docsUsed}</Lbl>
            <Card style={{ paddingVertical: 12, paddingHorizontal: 14 }}>
              <Row gap={12}>
                <Ico n="doc" />
                <Txt w={700} size={14} style={{ flex: 1 }}>{t.s12Form}</Txt>
                <Txt size={12} color={C.mute}>PDF</Txt>
              </Row>
            </Card>
            <Card style={{ paddingVertical: 12, paddingHorizontal: 14, gap: 10 }}>
              <Row gap={12}>
                <Ico n="card" bg={C.sand} color="#8A5A12" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt w={700} size={14}>{t.cni}</Txt>
                  <Txt size={12} color={C.mute}>{t.deletedAfter}</Txt>
                </View>
              </Row>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: keep }} onPress={() => setKeep(!keep)}>
                <Row gap={10} style={{ minHeight: 32 }}>
                  <Check on={keep} size={18} />
                  <Txt size={13} style={{ flex: 1 }}>{t.keepWallet}</Txt>
                </Row>
              </Pressable>
            </Card>
          </View>

          <Note icon="info">{t.namesExact}</Note>

          {!form ? <Loading t={t} /> : (
            <View style={{ gap: 10 }}>
              <Row justify="space-between">
                <Lbl>{t.filled}</Lbl>
                <Txt w={700} size={13} color={C.g}>{t.progress(n, fields.length)}</Txt>
              </Row>
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                {fields.map((f, i) => {
                  const fromId = f.source === 'id';
                  const on = !!checked[f.key];
                  return (
                    <Row key={f.key} gap={12} align="flex-start" style={{ paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: '#EEF1EE' }}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Txt size={12} color={C.mute}>{L(f.label, lang)}</Txt>
                        <Txt w={600} size={16} mono={f.mono}>{L(f.value, lang)}</Txt>
                        <View style={{ alignSelf: start }}>
                          <Row gap={5} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: fromId ? C.gl : '#EEF0F3' }}>
                            <I n="arrow" s={12} w={2.4} color={fromId ? C.g : '#3D4752'} />
                            <Txt w={500} size={12} color={fromId ? C.g : '#3D4752'}>{fromId ? t.fromId(L(f.label, lang)) : t.byYou}</Txt>
                          </Row>
                        </View>
                      </View>
                      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${t.verified}: ${L(f.label, lang)}`}
                        onPress={() => { setChecked({ ...checked, [f.key]: !on }); setFormDone(false); }}
                        style={{ alignItems: 'center', gap: 4, paddingTop: 4, minWidth: 44 }}>
                        <Check on={on} />
                        <Txt size={11} color={C.mute} center>{t.verified}</Txt>
                      </Pressable>
                    </Row>
                  );
                })}
              </Card>
            </View>
          )}

          <Btn disabled={!all} icon={all ? (formDone ? 'check' : 'down') : undefined}
            label={!all ? t.checkAll : formDone ? t.downloaded : t.download} onPress={() => setFormDone(true)} />
          <Txt size={12} lh={1.5} color={C.mute} center style={{ marginTop: -8 }}>{t.cleanPdf}</Txt>
        </View>
      </ScrollView>
    </>
  );
}
