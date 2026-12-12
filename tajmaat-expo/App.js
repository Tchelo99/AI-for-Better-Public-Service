// App state and flow. All data is loaded through src/api.js (the API in ./api, with its demo data as fallback).
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold, IBMPlexSans_700Bold } from '@expo-google-fonts/ibm-plex-sans';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { T } from './src/i18n';
import * as api from './src/api';
import { Btn, C, DirCtx, Note } from './src/ui';
import { Tabs } from './src/screens/common';
import { Home } from './src/screens/Home';
import { Assistant } from './src/screens/Assistant';
import { Form } from './src/screens/Form';
import { Pros } from './src/screens/Pros';
import { Consent } from './src/screens/Consent';
import { Dossier } from './src/screens/Dossier';

const TAB = { home: 'home', assistant: 'assistant', form: 'assistant', pros: 'pros', consent: 'pros', dossier: 'dossier' };
const SCREENS = { home: Home, assistant: Assistant, form: Form, pros: Pros, consent: Consent, dossier: Dossier };
const tabRoots = ['home', 'assistant', 'pros', 'dossier'];

// Last exchanges sent to the API so follow-up questions keep their context. Bot text = summary, or the refusal text.
const chatHistory = (msgs) => msgs.slice(-12).map((m) => ({ role: m.role, text: m.role === 'me' ? m.text : (m.data?.summary || m.data?.text || '') }));

function App() {
  const [lang, setLang] = useState('ar');
  const [screen, setScreen] = useState('home');
  const [history, setHistory] = useState([]); // previous screens, for the back buttons
  const [error, setError] = useState(null);
  const [boot, setBoot] = useState(0); // bump to retry the first load

  // Data from the API layer
  const [user, setUser] = useState(null);
  const [pros, setPros] = useState({});
  const [questions, setQuestions] = useState(null);
  const [form, setForm] = useState(null);
  const [brief, setBrief] = useState(null);
  const [kase, setKase] = useState(null);
  const [ai, setAi] = useState(false); // true when the API is up with the real AI on

  // What the user did
  const [left, setLeft] = useState(0);
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState({});
  const [kind, setKind] = useState('lawyer');
  const [picked, setPicked] = useState(null);
  const [checked, setChecked] = useState({});
  const [formDone, setFormDone] = useState(false);
  const [share, setShare] = useState({ docs: true, phone: false });
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);

  const t = T[lang];
  const insets = useSafeAreaInsets();

  // First load
  useEffect(() => {
    (async () => {
      try {
        const [u, lawyer, notary] = await Promise.all([api.getUser(), api.getProfessionals('lawyer'), api.getProfessionals('notary')]);
        setUser(u);
        setLeft(u.messagesLeft);
        setPros({ lawyer, notary });
        setPicked(lawyer[0]?.id ?? null);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, [boot]);

  useEffect(() => {
    api.health().then((h) => setAi(!!(h.ok && h.ai)));
  }, [boot]);

  useEffect(() => {
    api.getQuestions('labor', lang).then(setQuestions).catch((e) => setError(e.message));
  }, [lang, boot]);

  // The brief is rebuilt when the consent screen opens, or when the language changes there.
  useEffect(() => {
    if (screen !== 'consent') return;
    setBrief(null);
    api.makeBrief('labor', answers, lang, chatHistory(msgs)).then(setBrief).catch((e) => setError(e.message));
  }, [screen, lang]);

  // Follow the case until it is accepted and the lawyer has written.
  // A late answer never overrides a withdrawal made in the meantime.
  useEffect(() => {
    if (!kase || kase.status === 'withdrawn' || (kase.status === 'accepted' && kase.messages?.length)) return;
    const id = setTimeout(() => api.getCase(kase)
      .then((next) => setKase((cur) => (!cur || cur.id !== next.id || cur.status === 'withdrawn' ? cur : next)))
      .catch(() => {}), 1000);
    return () => clearTimeout(id);
  }, [kase]);

  const formLoading = useRef(false);

  function go(next, proKind) {
    if (next === screen) return;
    // Tab bar = start a fresh path; inner buttons = remember where we came from.
    setHistory((h) => (tabRoots.includes(next) && !proKind && next !== 'assistant' ? [] : [...h, screen]));
    if (next === 'consent') setConsent(false);
    if (proKind && proKind !== kind) {
      setKind(proKind);
      setPicked(pros[proKind]?.[0]?.id ?? null);
    }
    if (next === 'form' && !form && !formLoading.current) {
      formLoading.current = true;
      api.extractIdFields().then((f) => {
        setForm(f);
        setChecked(Object.fromEntries(f.prechecked.map((k) => [k, true])));
      }).catch((e) => setError(e.message));
    }
    setScreen(next);
  }

  function back() {
    setScreen(history[history.length - 1] || 'home');
    setHistory((h) => h.slice(0, -1));
  }

  // Android hardware back button follows the same history as the on-screen back buttons.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home' && history.length === 0) return false; // let Android leave the app
      back();
      return true;
    });
    return () => sub.remove();
  }, [screen, history]);

  async function ask(text) {
    if (busy) return;
    if (screen !== 'assistant') { setHistory((h) => [...h, screen]); setScreen('assistant'); }
    if (left <= 0) {
      setMsgs((m) => [...m, { role: 'me', text }, { role: 'bot', data: { type: 'no_source', text: t.noMsgs } }]);
      return;
    }
    setMsgs((m) => [...m, { role: 'me', text }]);
    setLeft((n) => Math.max(0, n - 1));
    setBusy(true);
    try {
      const data = await api.ask(text, lang, chatHistory(msgs));
      setMsgs((m) => [...m, { role: 'bot', data }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendBrief() {
    setSending(true);
    try {
      const c = await api.shareCase({ proId: picked, topic: 'labor', answers, share, brief });
      setKase(c);
      setConsent(false);
      setHistory([]);
      setScreen('dossier');
    } catch (e) {
      setError(e.message);
    } finally {
      setSending(false);
    }
  }

  const sel = pros[kind]?.find((p) => p.id === picked) || pros[kind]?.[0];
  const c = {
    t, lang, setLang, go, ask, busy, ai, msgs, left, user, pros, questions, form, brief, kase, answers, kind, picked, sel,
    checked, formDone, share, consent, sending, back, insets,
    setAnswer: (i, v) => setAnswers((a) => ({ ...a, [i]: v })),
    setKind: (k) => { setKind(k); setPicked(pros[k]?.[0]?.id ?? null); },
    setPicked: (id) => { setPicked(id); setConsent(false); }, setChecked, setFormDone, setShare, setConsent, sendBrief,
    withdraw: async () => kase && setKase(await api.withdrawCase(kase))
  };
  const Screen = SCREENS[screen];
  const greenTop = screen === 'home' || (screen === 'dossier' && kase);

  return (
    <DirCtx.Provider value={t.dir === 'rtl'}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar style={greenTop ? 'light' : 'dark'} />
        {error ? (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 20 + insets.top, paddingHorizontal: 16, gap: 20 }}>
            <Note>{error}</Note>
            <Btn label={t.loading.replace('…', '') + ' ↻'} onPress={() => { setError(null); setBoot((b) => b + 1); }} />
          </ScrollView>
        ) : <Screen c={c} />}
        <Tabs t={t} tab={TAB[screen]} go={go} bottom={insets.bottom} />
      </View>
    </DirCtx.Provider>
  );
}

// On a laptop browser (expo web), show the app in a phone-sized frame, like the web demo.
function Frame({ children }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width <= 500) return children;
  return (
    <View style={{ flex: 1, backgroundColor: C.page, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <View style={{ width: 414 + 24, height: Math.min(860, height - 48) + 24, borderRadius: 46, borderWidth: 12, borderColor: '#0f1a15', overflow: 'hidden' }}>
        {children}
      </View>
    </View>
  );
}

export default function Root() {
  const [loaded] = useFonts({
    IBMPlexSans_400Regular, IBMPlexSans_500Medium, IBMPlexSans_600SemiBold, IBMPlexSans_700Bold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
    IBMPlexMono_500Medium
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.g }} />;
  return (
    <SafeAreaProvider>
      <Frame><App /></Frame>
    </SafeAreaProvider>
  );
}
