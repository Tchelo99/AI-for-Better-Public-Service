// The 8 screens of the citizen mobile app. All content comes from props loaded through src/api.js.
import { useEffect, useRef, useState } from 'react';
import { I } from './icons.jsx';
import { answerFor } from './api.js';

const L = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v); // pick a language from { fr, ar }
const hhmm = (ms) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function LangBtn({ c, light }) {
  return (
    <button type="button" className={'langbtn' + (light ? ' light' : '')} aria-label={c.t.langLabel} onClick={() => c.setLang(c.lang === 'ar' ? 'fr' : 'ar')}>{c.t.langBtn}</button>
  );
}

function Header({ c, title, sub, onBack, right }) {
  const { t } = c;
  return (
    <header className="hdr">
      {onBack && <button type="button" className="iconbtn" aria-label={t.back} onClick={onBack}><I n="back" s={22} className="flip" /></button>}
      <div style={{ flex: 1 }}><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {right}
      <LangBtn c={c} />
    </header>
  );
}

const Loading = ({ t }) => <p className="small center" style={{ padding: 24 }}>{t.loading}</p>;

export function Tabs({ t, tab, go }) {
  const items = [['home', 'home'], ['assistant', 'chat'], ['pros', 'user'], ['dossier', 'folder']];
  return (
    <nav className="tabs" aria-label="Navigation">
      {items.map(([k, icon], i) => (
        <button key={k} type="button" className="tab" aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
          <I n={icon} s={22} w={1.8} />{t.tabs[i]}
        </button>
      ))}
    </nav>
  );
}

const Source = ({ t, s }) => (
  <div className="src">
    <b><I n="file" s={16} />{t.officialSource}{s.verified === false && <span className="conf medium" style={{ marginInlineStart: 'auto' }}>{t.toVerify}</span>}</b>
    <span>{s.title}</span>
    <span style={{ color: 'var(--mute)' }}>{s.ref}{s.date ? ' · ' + (s.dateKind === 'seen' ? t.seenOn + ' ' : '') + s.date : ''}</span>
    {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer">{s.url.replace(/^https?:\/\//, '')}</a>}
  </div>
);

/* 1 · Home */
export function Home({ c }) {
  const { t, lang, go, ask, user, kase, pros } = c;
  if (!user) return <div className="scroll"><Loading t={t} /></div>;
  const icons = ['list', 'scale', 'mail', 'doc', 'pen', 'user'];
  const targets = [() => ask(t.suggestions[0]), () => ask(t.suggestions[1]), () => go('assistant'), () => go('assistant'), () => go('form'), () => go('pros')];
  const pro = kase && [...(pros.lawyer || []), ...(pros.notary || [])].find((p) => p.id === kase.proId);
  return (
    <div className="scroll">
      <div className="hero">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <b style={{ fontSize: 18 }}>{t.app}</b>
          <span style={{ display: 'flex', gap: 6 }}>
            <LangBtn c={c} light />
            <span className="where"><I n="pin" s={14} />{L(user.wilaya, lang)}</span>
          </span>
        </div>
        <div><h1>{t.helloWord} {L(user.name, lang)}</h1><p>{t.heroSub}</p></div>
        <button type="button" className="search" aria-label={t.askAssistant} onClick={() => ask(t.searchPh)}>
          <I n="search" style={{ color: 'var(--g)' }} />
          <span style={{ flex: 1 }}>{t.searchPh}</span>
          <span className="go"><I n="up" s={16} /></span>
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#D5E8E1' }}>
          <span>{t.msgsLeft(c.left, user.messagesTotal)}</span><span style={{ fontWeight: 600, color: 'var(--gold)' }}>{t.premium}</span>
        </div>
      </div>
      <div className="pad">
        <div className="note"><I n="shield" s={18} style={{ color: '#8A5A12', flex: 'none', marginTop: 2 }} /><p>{t.trust}</p></div>
        <section style={{ display: 'grid', gap: 12 }}>
          <h2 className="lbl">{t.whatToDo}</h2>
          <div className="jobs">
            {t.jobs.map(([title, sub], i) => (
              <button type="button" key={i} className={'job' + (i === 5 ? ' dark' : '')} onClick={targets[i]}>
                <span className="ico"><I n={icons[i]} /></span><b>{title}</b><small>{sub}</small>
              </button>
            ))}
          </div>
        </section>
        <section style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h2 className="lbl">{t.byDomain}</h2>
            <button type="button" onClick={() => go('pros')} style={{ background: 'none', border: 0, color: 'var(--g)', fontWeight: 600, fontSize: 13 }}>{t.seeAll}</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {t.domains.map(([d, notary]) => (
              <button type="button" key={d} className={'chip' + (notary ? ' sand' : '')} onClick={() => go('pros', notary ? 'notary' : 'lawyer')}>{d}</button>
            ))}
          </div>
        </section>
        {kase && kase.status !== 'withdrawn' && pro && (
          <section style={{ display: 'grid', gap: 12 }}>
            <h2 className="lbl">{t.currentCase}</h2>
            <button type="button" className="card" onClick={() => go('dossier')} style={{ display: 'flex', gap: 12, alignItems: 'center', textAlign: 'start' }}>
              <span className="ico"><I n="folder" /></span>
              <span style={{ flex: 1, display: 'grid', gap: 2 }}><b style={{ fontSize: 15 }}>{t.caseTitle}</b><small style={{ color: 'var(--mute)' }}>{t.caseShared(L(pro.name, lang))}</small></span>
              <span className="topic">{t.sentHead[kase.status]}</span>
            </button>
          </section>
        )}
      </div>
    </div>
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
        <div className="bot" key={i} style={{ gap: 10 }}>
          <span className="small" style={{ fontWeight: 600 }}>{t.qN(i + 1)}</span>
          <p style={{ fontWeight: 600 }}>{q.text}</p>
          <div className="opts">
            {q.options.map((o, k) => (
              <button type="button" key={o} className="opt" aria-pressed={answers[i] === k} onClick={() => setAnswer(i, answers[i] === k ? undefined : k)}>{o}</button>
            ))}
          </div>
        </div>
      ))}
      {n === questions.length ? (
        <div className="serious">
          <span className="hd"><I n="warn" s={18} />{t.serious}</span>
          <p>{t.seriousText}</p>
          <button type="button" className="btn gold" onClick={() => go('pros', 'lawyer')}>{t.seeLawyers(L(user?.wilaya, lang))}</button>
          <p className="small" style={{ color: '#B9C4BF' }}>{t.nothingShared}</p>
        </div>
      ) : (
        <p className="small center">{t.remaining(questions.length - n)}</p>
      )}
    </>
  );
}

function BotMsg({ m, c, last }) {
  const { t, lang, go, ask } = c;
  const d = (m.data.intent && answerFor(m.data.intent, lang)) || m.data; // mock answers follow the language switch
  if (d.type === 'refusal') {
    return (
      <>
        <div className="bot"><span className="out"><I n="ban" s={13} />{t.outScope}</span><p dir="auto">{d.text}</p></div>
        <div style={{ display: 'grid', gap: 10 }}>
          <h2 className="lbl">{t.canHelp}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {t.helpChips.map(([label, q]) => (
              <button type="button" key={label} className="chip out" onClick={() => (q === '#form' ? go('form') : ask(q))}>{label}</button>
            ))}
          </div>
        </div>
      </>
    );
  }
  if (d.type === 'no_source') {
    return <div className="bot"><span className="conf low">{t.noSourceTag}</span><p dir="auto">{d.text}</p></div>;
  }
  return (
    <>
      <div className="bot">
        <div className="tagrow">
          {d.tag && <span className="topic">{d.tag}</span>}
          {d.confidence && <span className={'conf ' + d.confidence}>{t.conf[d.confidence]}</span>}
        </div>
        <p dir="auto">{d.summary}</p>
        {d.steps?.length > 0 && (
          <div style={{ display: 'grid', gap: 8 }}><h2 className="lbl">{t.steps}</h2><ol>{d.steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
        )}
        {d.documents?.length > 0 && (
          <div style={{ display: 'grid', gap: 8 }}>
            <h2 className="lbl">{t.documents}</h2>
            <div className="docs">{d.documents.map((s) => <span key={s}><I n="check" s={16} w={2.2} style={{ color: 'var(--g)' }} />{s}</span>)}</div>
          </div>
        )}
        {(d.sources || []).map((s, i) => <Source key={i} t={t} s={s} />)}
        {d.type === 'procedure' && <p className="small">{t.disclaimer}</p>}
      </div>
      {d.next === 'fill_form' && <button type="button" className="btn" onClick={() => go('form')}><I n="pen" s={18} />{t.fillS12}</button>}
      {d.next === 'questions' && last && <Questions c={c} />}
    </>
  );
}

/* 2 · Assistant (S12 answer, dismissal, refusal) */
export function Assistant({ c }) {
  const { t, msgs, ask, go, left, busy, user } = c;
  const [q, setQ] = useState('');
  const end = useRef(null);
  const lastQ = useRef(null);
  // While waiting, show the typing dots; when the answer arrives, show the question and the start of the answer.
  useEffect(() => {
    if (busy) end.current?.scrollIntoView({ block: 'end' });
    else lastQ.current?.scrollIntoView({ block: 'start' });
  }, [msgs.length, busy]);
  const lastMe = msgs.map((m) => m.role).lastIndexOf('me');
  const lastLabor = msgs.map((m) => m.data?.next === 'questions' || m.data?.intent === 'labor').lastIndexOf(true);
  return (
    <>
      <Header c={c} title={t.assistant} sub={t.officialOnly} onBack={c.back} right={<span className="count">{left} / {user?.messagesTotal ?? 15}</span>} />
      <div className="scroll">
        <div className="chat">
          {msgs.length === 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {t.suggestions.map((s) => <button type="button" key={s} className="chip out" onClick={() => ask(s)}>{s}</button>)}
            </div>
          )}
          {msgs.map((m, i) => (m.role === 'me'
            ? <p className="me" dir="auto" key={i} ref={i === lastMe ? lastQ : undefined}>{m.text}</p>
            : <BotMsg key={i} m={m} c={c} last={i === lastLabor} />))}
          {busy && <div className="typing" aria-label={t.loading}><i /><i /><i /></div>}
          <div ref={end} />
        </div>
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { ask(q); setQ(''); } }}>
        <button type="button" className="att" aria-label={t.attach} onClick={() => go('form')}><I n="clip" /></button>
        <label htmlFor="ask" className="vh">{t.yourQuestion}</label>
        <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.askPh} autoComplete="off" />
        <button type="submit" className="sendb" aria-label={t.send} disabled={busy}><I n="up" s={18} /></button>
      </form>
    </>
  );
}

/* 3 · S12 form filled from the ID card */
export function Form({ c }) {
  const { t, lang, go, form, checked, setChecked, formDone, setFormDone } = c;
  const fields = form?.fields || [];
  const n = fields.filter((f) => checked[f.key]).length;
  const all = fields.length > 0 && n === fields.length;
  return (
    <>
      <Header c={c} title={t.formTitle} sub={t.formSub} onBack={c.back} />
      <div className="scroll"><div className="pad">
        <section style={{ display: 'grid', gap: 10 }}>
          <h2 className="lbl">{t.docsUsed}</h2>
          <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="ico"><I n="doc" /></span><b style={{ flex: 1, fontSize: 14 }}>{t.s12Form}</b><small style={{ color: 'var(--mute)' }}>PDF</small>
          </div>
          <div className="card" style={{ padding: '12px 14px', display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="ico" style={{ background: 'var(--sand)', color: '#8A5A12' }}><I n="card" /></span>
              <span style={{ flex: 1, display: 'grid', gap: 2 }}><b style={{ fontSize: 14 }}>{t.cni}</b><small style={{ color: 'var(--mute)' }}>{t.deletedAfter}</small></span>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, cursor: 'pointer', minHeight: 32 }}>
              <input type="checkbox" className="ck" style={{ width: 18, height: 18 }} />{t.keepWallet}
            </label>
          </div>
        </section>
        <div className="note"><I n="info" s={18} style={{ color: '#8A5A12', flex: 'none', marginTop: 2 }} /><p>{t.namesExact}</p></div>
        {!form ? <Loading t={t} /> : (
          <section style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h2 className="lbl">{t.filled}</h2><b style={{ fontSize: 13, color: 'var(--g)' }}>{t.progress(n, fields.length)}</b>
            </div>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {fields.map((f) => (
                <div className="field" key={f.key}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <small style={{ color: 'var(--mute)' }}>{L(f.label, lang)}</small>
                    <span className={'v' + (f.mono ? ' mono' : '')} style={{ alignSelf: 'flex-start' }}>{L(f.value, lang)}</span>
                    <span className={'prov ' + (f.source === 'id' ? 'id' : 'you')}><I n="arrow" s={12} w={2.4} />{f.source === 'id' ? t.fromId(L(f.label, lang)) : t.byYou}</span>
                  </div>
                  <label className="vcheck">
                    <input type="checkbox" className="ck" checked={!!checked[f.key]} onChange={() => { setChecked({ ...checked, [f.key]: !checked[f.key] }); setFormDone(false); }} />
                    {t.verified}
                  </label>
                </div>
              ))}
            </div>
          </section>
        )}
        <button type="button" className="btn" disabled={!all} onClick={() => setFormDone(true)}>
          {all && <I n={formDone ? 'check' : 'down'} s={18} />}{!all ? t.checkAll : formDone ? t.downloaded : t.download}
        </button>
        <p className="small center" style={{ marginTop: -8 }}>{t.cleanPdf}</p>
      </div></div>
    </>
  );
}

/* 5 · Lawyers and notaries */
export function Pros({ c }) {
  const { t, lang, go, kind, setKind, picked, setPicked, pros, user, answers, questions, ask } = c;
  const answered = questions && questions.every((_, i) => answers[i] !== undefined);
  const list = pros[kind];
  const sel = list?.find((p) => p.id === picked) || list?.[0];
  return (
    <>
      <header className="hdr" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="iconbtn" aria-label={t.back} onClick={c.back}><I n="back" s={22} className="flip" /></button>
          <div style={{ flex: 1 }}><h1>{t.prosTitle}</h1><p>{t.prosSub}</p></div>
          <LangBtn c={c} />
        </div>
        <div className="segm" role="group">
          <button type="button" aria-pressed={kind === 'lawyer'} onClick={() => setKind('lawyer')}>{t.lawyers}</button>
          <button type="button" aria-pressed={kind === 'notary'} onClick={() => setKind('notary')}>{t.notaries}</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {[L(user?.wilaya, lang), ...(kind === 'lawyer' ? t.critLawyer : t.critNotary)].filter(Boolean).map((x) => <span key={x} className="chip" style={{ fontSize: 12, padding: '5px 10px' }}>{x}</span>)}
        </div>
      </header>
      <div className="scroll"><div className="pad" style={{ gap: 12 }}>
        {!list ? <Loading t={t} /> : list.map((p) => (
          <button type="button" key={p.id} className="pro" aria-pressed={p.id === sel.id} onClick={() => setPicked(p.id)}>
            <span style={{ display: 'flex', gap: 12, alignItems: 'center', width: '100%' }}>
              <span className={'av' + (kind === 'notary' ? ' sand' : '')}>{L(p.initials, lang)}</span>
              <span style={{ flex: 1, display: 'grid', gap: 3 }}><b style={{ fontSize: 16 }}>{L(p.name, lang)}</b><span className="vf"><I n="shield" s={14} w={2.2} />{L(p.verified, lang)}</span></span>
              <span className="radio" aria-hidden="true" />
            </span>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{L(p.tags, lang).map((x) => <span key={x} className="chip" style={{ background: '#F3F6F4', color: 'var(--ink)', fontSize: 12, padding: '5px 10px' }}>{x}</span>)}</span>
            <span className="meta">
              <span><I n="brief" s={15} />{L(p.years, lang)}</span><span><I n="pin" s={15} />{L(p.place, lang)}</span>
              <span><I n="bubble" s={15} />{t.langs}</span><span><I n="clock" s={15} />{L(p.reply, lang)}</span>
            </span>
            <span className="why">{L(p.why, lang)}</span>
          </button>
        ))}
        <p className="small center">{t.fictive}</p>
        {sel && kind === 'notary' && <div className="note"><p>{t.notaryLater}</p></div>}
        {sel && kind === 'lawyer' && (answered
          ? <button type="button" className="btn" onClick={() => go('consent')}>{t.continueWith(L(sel.name, lang))}</button>
          : <button type="button" className="btn" onClick={() => ask(t.suggestions[1])}>{t.answerFirst}</button>)}
      </div></div>
    </>
  );
}

/* 6 · Brief and consent */
export function Consent({ c }) {
  const { t, lang, go, sel, brief, share, setShare, consent, setConsent, sendBrief, sending } = c;
  if (!sel) return <><Header c={c} title={t.briefTitle} onBack={c.back} /><Loading t={t} /></>;
  return (
    <>
      <Header c={c} title={t.briefTitle} sub={t.briefSub} onBack={c.back} />
      <div className="scroll"><div className="pad">
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
          <span className="ico" style={{ width: 44, height: 44, fontWeight: 700 }}>{L(sel.initials, lang)}</span>
          <span style={{ flex: 1, display: 'grid', gap: 2 }}><small style={{ color: 'var(--mute)' }}>{t.recipient(sel.gender)}</small><b style={{ fontSize: 15 }}>{L(sel.name, lang)}</b></span>
          <small style={{ fontWeight: 600, color: 'var(--ok)' }}>{t.verifiedF(sel.gender)}</small>
        </div>
        <section style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <h2 className="lbl">{brief?.title || t.briefTitle}</h2><small style={{ color: 'var(--mute)' }}>{t.byAssistant}</small>
          </div>
          {!brief ? <p className="small">{t.generating}</p> : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="sec"><h3 className="lbl">{t.secFacts}</h3><ul>{brief.facts.map((f) => <li key={f}>{f}</li>)}</ul></div>
              <div className="sec"><h3 className="lbl">{t.secParties}</h3><p>{brief.parties}</p></div>
              <div className="sec"><h3 className="lbl">{t.secWants}</h3><p>{brief.wants}</p></div>
              <div className="sec"><h3 className="lbl">{t.secArticles}</h3><p>{brief.articles}</p></div>
              <div className="sec"><h3 className="lbl">{t.secOpen}</h3><ul>{brief.open_questions.map((f) => <li key={f}>{f}</li>)}</ul></div>
            </div>
          )}
        </section>
        <section style={{ display: 'grid', gap: 4 }}>
          <h2 className="lbl" style={{ marginBottom: 6 }}>{t.youShare}</h2>
          <label className="row"><input type="checkbox" className="ck" checked={share.docs} onChange={() => setShare({ ...share, docs: !share.docs })} /><span style={{ flex: 1 }}>{t.shareDocs}</span></label>
          <label className="row"><input type="checkbox" className="ck" checked={share.phone} onChange={() => setShare({ ...share, phone: !share.phone })} /><span style={{ flex: 1 }}>{t.sharePhone}</span></label>
        </section>
        <label className={'consent' + (consent ? ' on' : '')}>
          <input type="checkbox" className="ck" checked={consent} onChange={() => setConsent(!consent)} style={{ marginTop: 3 }} />
          <span>{t.consentText[0]}<b>{L(sel.name, lang)}</b>{t.consentText[1]}</span>
        </label>
        <button type="button" className="btn" disabled={!consent || !brief || sending} onClick={sendBrief}>
          {consent && <I n="plane" s={18} />}{consent ? t.shareBtn : t.tickToShare}
        </button>
        <p className="small center" style={{ marginTop: -6 }}>{t.law1807}</p>
      </div></div>
    </>
  );
}

/* 7 · Case tracking */
export function Dossier({ c }) {
  const { t, lang, go, kase, pros, formDone, withdraw } = c;
  if (!kase) {
    return (
      <>
        <Header c={c} title={t.tabs[3]} />
        <div className="scroll"><div className="pad">
          <div className="card"><p style={{ margin: 0 }}>{t.noCase}</p></div>
          {formDone && <button type="button" className="card" onClick={() => go('form')} style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'start' }}><span style={{ flex: 1, display: 'grid', gap: 2 }}><b>{t.formTitle}</b><small style={{ color: 'var(--mute)' }}>{t.s12Done}</small></span><I n="chev" s={18} className="flip" /></button>}
          <button type="button" className="btn" onClick={() => go('assistant')}>{t.assistant}</button>
        </div></div>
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
    <div className="scroll">
      <div className="done-hero" style={{ position: 'relative' }}>
        <span className="ico"><I n={icon} s={24} w={2.2} /></span>
        <h1>{t.sentHead[st]}</h1>
        <p>{t.sentSub[st](name, g)}</p>
        <span style={{ position: 'absolute', top: 16, insetInlineEnd: 16 }}><LangBtn c={c} light /></span>
      </div>
      <div className="pad" style={{ gap: 24 }}>
        <section style={{ display: 'grid', gap: 12 }}>
          <h2 className="lbl">{t.follow}</h2>
          <div className="card" style={{ display: 'grid', gap: 16 }}>
            {steps.map(([on, label, sub], i) => (
              <div className={'step' + (on ? '' : ' off')} key={i}>
                <span className={'dot' + (on ? ' on' : '')}>{on && <I n="check" s={14} w={3} />}</span>
                <span><b>{label}</b><small>{sub}</small></span>
              </div>
            ))}
          </div>
        </section>
        {last && st !== 'withdrawn' && (
          <section style={{ display: 'grid', gap: 12 }}>
            <h2 className="lbl">{t.lastMsg}</h2>
            <div className="card" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="ico" style={{ width: 36, height: 36, fontSize: 13, fontWeight: 700 }}>{pro && L(pro.initials, lang)}</span>
                <b style={{ flex: 1, fontSize: 14 }}>{name}</b><small style={{ color: 'var(--mute)' }}>{hhmm(last.at)}</small>
              </div>
              <p dir="auto" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{L(last.text, lang)}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" style={{ minHeight: 48 }}>{t.reply}</button>
                <button type="button" className="btn line" style={{ minHeight: 48 }}>{t.bookRdv}</button>
              </div>
            </div>
          </section>
        )}
        {formDone && (
          <section style={{ display: 'grid', gap: 12 }}>
            <h2 className="lbl">{t.otherFiles}</h2>
            <button type="button" className="card" onClick={() => go('form')} style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'start' }}>
              <span style={{ flex: 1, display: 'grid', gap: 2 }}><b style={{ fontSize: 15 }}>{t.formTitle}</b><small style={{ color: 'var(--mute)' }}>{t.s12Done}</small></span>
              <I n="chev" s={18} className="flip" />
            </button>
          </section>
        )}
        {st !== 'withdrawn' && (
          <button type="button" onClick={withdraw} style={{ alignSelf: 'center', background: 'none', border: 0, minHeight: 44, fontSize: 14, fontWeight: 600, color: 'var(--red)' }}>{t.withdraw}</button>
        )}
      </div>
    </div>
  );
}
