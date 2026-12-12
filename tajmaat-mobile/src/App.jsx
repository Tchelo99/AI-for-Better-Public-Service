// App state and flow. All data is loaded through src/api.js (today: JSON files in public/mock/).
import { useEffect, useRef, useState } from 'react';
import { T } from './i18n.js';
import * as api from './api.js';
import { Home, Assistant, Form, Pros, Consent, Dossier, Tabs } from './Screens.jsx';

const TAB = { home: 'home', assistant: 'assistant', form: 'assistant', pros: 'pros', consent: 'pros', dossier: 'dossier' };
const SCREENS = { home: Home, assistant: Assistant, form: Form, pros: Pros, consent: Consent, dossier: Dossier };

export default function App() {
  const [lang, setLang] = useState('ar');
  const [screen, setScreen] = useState('home');
  const [history, setHistory] = useState([]); // previous screens, for the back buttons
  const [error, setError] = useState(null);

  // Data from the API layer
  const [user, setUser] = useState(null);
  const [pros, setPros] = useState({});
  const [questions, setQuestions] = useState(null);
  const [form, setForm] = useState(null);
  const [brief, setBrief] = useState(null);
  const [kase, setKase] = useState(null);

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

  // First load
  useEffect(() => {
    (async () => {
      try {
        await api.preload();
        const [u, lawyer, notary] = await Promise.all([api.getUser(), api.getProfessionals('lawyer'), api.getProfessionals('notary')]);
        setUser(u);
        setLeft(u.messagesLeft);
        setPros({ lawyer, notary });
        setPicked(lawyer[0]?.id ?? null);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    api.getQuestions('labor', lang).then(setQuestions).catch((e) => setError(e.message));
  }, [lang]);

  // The brief is rebuilt when the consent screen opens, or when the language changes there.
  useEffect(() => {
    if (screen !== 'consent') return;
    setBrief(null);
    api.makeBrief('labor', answers, lang).then(setBrief).catch((e) => setError(e.message));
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
  const tabRoots = ['home', 'assistant', 'pros', 'dossier'];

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
      const data = await api.ask(text, lang);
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
      const c = await api.shareCase({ proId: picked, topic: 'labor', answers, share });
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
    t, lang, setLang, go, ask, busy, msgs, left, user, pros, questions, form, brief, kase, answers, kind, picked, sel,
    checked, formDone, share, consent, sending, back,
    setAnswer: (i, v) => setAnswers((a) => ({ ...a, [i]: v })),
    setKind: (k) => { setKind(k); setPicked(pros[k]?.[0]?.id ?? null); },
    setPicked: (id) => { setPicked(id); setConsent(false); }, setChecked, setFormDone, setShare, setConsent, sendBrief,
    withdraw: async () => kase && setKase(await api.withdrawCase(kase))
  };
  const Screen = SCREENS[screen];

  return (
    <div className="app" dir={t.dir}>
      <div className="screen">
        {error ? (
          <div className="scroll"><div className="pad"><div className="note"><p>{error}</p></div>
            <button type="button" className="btn" onClick={() => location.reload()}>{t.loading.replace('…', '')} ↻</button></div></div>
        ) : <Screen c={c} />}
        <Tabs t={t} tab={TAB[screen]} go={go} />
      </div>
    </div>
  );
}
