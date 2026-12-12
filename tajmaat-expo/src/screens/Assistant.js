/* 2 · Assistant (S12 answer, dismissal + 4 questions, refusal) */
import { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { demoAnswerIn } from '../api';
import { I } from '../icons';
import { Btn, C, Chip, Conf, Lbl, List, Row, Tag, Txt, useDir } from '../ui';
import { Header, L, Loading, Source } from './common';

function Bubble({ children, style }) {
  const { flip } = useDir();
  return (
    <View style={[{ backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16, gap: 14 },
      flip ? { borderTopRightRadius: 4 } : { borderTopLeftRadius: 4 }, style]}>
      {children}
    </View>
  );
}

function Opt({ label, on, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', borderWidth: 1, backgroundColor: on ? C.g : '#fff', borderColor: on ? C.g : C.line2 }}>
      <Txt w={500} size={14} color={on ? '#fff' : C.ink}>{label}</Txt>
    </Pressable>
  );
}

/* 4 · Dismissal questions (inside the assistant) */
function Questions({ c }) {
  const { t, lang, questions, answers, setAnswer, go, user } = c;
  if (!questions) return <Loading t={t} />;
  const n = questions.filter((_, i) => answers[i] !== undefined).length;
  return (
    <>
      {questions.map((q, i) => (
        <Bubble key={i} style={{ gap: 10 }}>
          <Txt w={600} size={12} color={C.mute}>{t.qN(i + 1)}</Txt>
          <Txt w={600} size={15} lh={1.6}>{q.text}</Txt>
          <Row wrap gap={8}>
            {q.options.map((o, k) => <Opt key={o} label={o} on={answers[i] === k} onPress={() => setAnswer(i, answers[i] === k ? undefined : k)} />)}
          </Row>
        </Bubble>
      ))}
      {n === questions.length ? (
        <View style={{ backgroundColor: C.ink, borderRadius: 18, padding: 18, gap: 12 }}>
          <Row gap={8}><I n="warn" s={18} color={C.gold} /><Txt w={600} size={13} color={C.gold}>{t.serious}</Txt></Row>
          <Txt size={15} lh={1.6} color="#fff">{t.seriousText}</Txt>
          <Btn variant="gold" label={t.seeLawyers(L(user?.wilaya, lang))} onPress={() => go('pros', 'lawyer')} />
          <Txt size={12} lh={1.5} color="#B9C4BF">{t.nothingShared}</Txt>
        </View>
      ) : (
        <Txt size={12} color={C.mute} center>{t.remaining(questions.length - n)}</Txt>
      )}
    </>
  );
}

function BotMsg({ m, c, last, latest }) {
  const { t, lang, go, ask, busy } = c;
  const { start } = useDir();
  const d = demoAnswerIn(m.data, lang); // demo answers follow the language switch; AI answers stay as written
  if (d.type === 'refusal') {
    return (
      <>
        <Bubble>
          <View style={{ alignSelf: start }}>
            <Row gap={6} style={{ backgroundColor: '#EEF1EE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
              <I n="ban" s={13} color={C.mute} /><Txt w={600} size={12} color={C.mute}>{t.outScope}</Txt>
            </Row>
          </View>
          <Txt size={15} lh={1.6}>{d.text}</Txt>
        </Bubble>
        <View style={{ gap: 10 }}>
          <Lbl>{t.canHelp}</Lbl>
          <Row wrap gap={8}>
            {t.helpChips.map(([label, q]) => <Chip key={label} tone="out" label={label} onPress={() => (q === '#form' ? go('form') : ask(q))} />)}
          </Row>
        </View>
      </>
    );
  }
  if (d.type === 'no_source') {
    return <Bubble><Conf level="low" label={t.noSourceTag} /><Txt size={15} lh={1.6}>{d.text}</Txt></Bubble>;
  }
  return (
    <>
      <Bubble>
        <Row justify="space-between" wrap gap={8}>
          <Row wrap gap={6} style={{ flexShrink: 1 }}>
            {d.tag ? <Tag label={d.tag} /> : null}
            {d._from === 'ai' && <Tag label={t.aiBadge} />}
          </Row>
          {d.confidence && <Conf level={d.confidence} label={t.conf[d.confidence]} />}
        </Row>
        {d.type === 'general' && <Conf level="low" label={t.generalTag} />}
        <Txt size={15} lh={1.6}>{d.summary}</Txt>
        {d.warning ? (
          <Row gap={8} align="flex-start" style={{ backgroundColor: C.sand, borderWidth: 1, borderColor: C.sandline, borderRadius: 12, padding: 12 }}>
            <I n="warn" s={16} color="#8A5A12" style={{ marginTop: 2 }} />
            <Txt size={14} lh={1.5} color={C.sandink} style={{ flex: 1 }}>{d.warning}</Txt>
          </Row>
        ) : null}
        {d.steps?.length > 0 && <View style={{ gap: 8 }}><Lbl>{t.steps}</Lbl><List items={d.steps} numbered gap={8} /></View>}
        {d.documents?.length > 0 && (
          <View style={{ gap: 8 }}>
            <Lbl>{t.documents}</Lbl>
            <View style={{ gap: 6 }}>
              {d.documents.map((s) => <Row key={s} gap={8}><I n="check" s={16} w={2.2} color={C.g} /><Txt size={14} style={{ flex: 1 }}>{s}</Txt></Row>)}
            </View>
          </View>
        )}
        {d.tips?.length > 0 && <View style={{ gap: 8 }}><Lbl>{t.tips}</Lbl><List items={d.tips} gap={6} /></View>}
        {(d.sources || []).map((s, i) => <Source key={i} t={t} s={s} />)}
        {d.type === 'procedure' && <Txt size={12} lh={1.5} color={C.mute}>{t.disclaimer}</Txt>}
      </Bubble>
      {latest && !busy && d.followups?.length > 0 && (
        <Row wrap gap={8}>{d.followups.map((f) => <Chip key={f} tone="out" label={f} onPress={() => ask(f)} />)}</Row>
      )}
      {d.next === 'fill_form' && <Btn icon="pen" label={t.fillS12} onPress={() => go('form')} />}
      {d.next === 'questions' && last && <Questions c={c} />}
    </>
  );
}

function Typing({ label }) {
  const { start } = useDir();
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const loops = dots.map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 150),
      Animated.timing(v, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 500, useNativeDriver: true })
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);
  return (
    <View accessibilityLabel={label} style={{ alignSelf: start, flexDirection: 'row', gap: 4, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16 }}>
      {dots.map((v, i) => (
        <Animated.View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.mute,
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }} />
      ))}
    </View>
  );
}

export function Assistant({ c }) {
  const { t, msgs, ask, go, left, busy, user, ai } = c;
  const { rtl, flip, end, ta } = useDir();
  const [q, setQ] = useState('');
  const scroll = useRef(null);
  const lastQY = useRef(0);
  const lastMe = msgs.map((m) => m.role).lastIndexOf('me');
  const lastLabor = msgs.map((m) => m.data?.next === 'questions' || m.data?.intent === 'labor').lastIndexOf(true);

  // While waiting, show the typing dots; when the answer arrives, show the question and the start of the answer.
  useEffect(() => {
    const id = setTimeout(() => {
      if (busy) scroll.current?.scrollToEnd({ animated: true });
      else if (msgs.length) scroll.current?.scrollTo({ y: Math.max(0, lastQY.current - 8), animated: true });
    }, 80);
    return () => clearTimeout(id);
  }, [msgs.length, busy]);

  const submit = () => { if (q.trim() && !busy) { ask(q); setQ(''); } };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header c={c} title={t.assistant} sub={ai ? `${t.officialOnly} · ${t.aiOn}` : t.officialOnly} onBack={c.back}
        right={<Txt w={600} size={12} color={C.mute}>{left} / {user?.messagesTotal ?? 15}</Txt>} />
      <ScrollView ref={scroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 24, gap: 16 }}>
          {msgs.length === 0 && (
            <Row wrap gap={8}>{t.suggestions.map((s) => <Chip key={s} tone="out" label={s} onPress={() => ask(s)} />)}</Row>
          )}
          {msgs.map((m, i) => (m.role === 'me'
            ? (
              <View key={i} onLayout={i === lastMe ? (e) => { lastQY.current = e.nativeEvent.layout.y; } : undefined}
                style={[{ alignSelf: end, maxWidth: '84%', backgroundColor: C.g, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18 },
                  flip ? { borderBottomLeftRadius: 4 } : { borderBottomRightRadius: 4 }]}>
                <Txt size={15} lh={1.5} color="#fff">{m.text}</Txt>
              </View>
            )
            : <BotMsg key={i} m={m} c={c} last={i === lastLabor} latest={i === msgs.length - 1} />))}
          {busy && <Typing label={t.loading} />}
        </View>
      </ScrollView>
      <Row gap={8} style={{ paddingTop: 12, paddingHorizontal: 16, paddingBottom: 14, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.attach} onPress={() => go('form')}
          style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <I n="clip" />
        </Pressable>
        <TextInput
          accessibilityLabel={t.yourQuestion}
          value={q} onChangeText={setQ} onSubmitEditing={submit} placeholder={t.askPh} placeholderTextColor="#7C8883"
          returnKeyType="send" autoCorrect={false} autoComplete="off"
          style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line2, paddingHorizontal: 14, fontSize: 16, backgroundColor: C.bg, color: C.ink,
            textAlign: ta, writingDirection: rtl ? 'rtl' : 'ltr', fontFamily: rtl ? 'IBMPlexSansArabic_400Regular' : 'IBMPlexSans_400Regular' }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={t.send} disabled={busy} onPress={submit}
          style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.g, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
          <I n="up" s={18} color="#fff" />
        </Pressable>
      </Row>
    </KeyboardAvoidingView>
  );
}
