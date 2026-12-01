import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { en } from '../copy/en';
import { flags } from '../fx/fx.config';
import { generatorPair, type Manifest, type ManifestIssue, type Sample } from './schema';
import { DEMO_BASE, useManifest } from './store';
import { classify, Tile } from './tile';
import { Gauge } from './gauge';
import { ElapsedClock } from '../ui/Timer';

const t = en.demo;
const condName = (id: string) => t.conditions[id] ?? id;
const pct = (v?: number) => v === undefined ? '—' : (v * 100).toFixed(1) + '%';
const scanTime = 700;
const scanGap = 150;
const voteTime = 8000;
const scanStride = scanTime + scanGap;

function Option({ label, note, active, forger, disabled, choose }: {
  label: string; note?: string; active: boolean; forger?: boolean; disabled?: boolean; choose: () => void;
}) {
  return <li><button type="button" className={'ev-opt' + (active ? ' active' : '')} aria-pressed={active} disabled={disabled} onClick={choose}>
    <span className="ev-opt-label">{label}</span>
    {note && <span className={'ev-opt-note' + (forger ? ' forger' : '')}>{note}</span>}
  </button></li>;
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return <div className="ev-group"><h3 className="ev-label">{label}</h3><ul className="ev-opts">{children}</ul></div>;
}

function alternate(a: Sample[], b: Sample[], limit: number): Sample[] {
  const samples: Sample[] = [];
  for (let index = 0; samples.length < limit && index < Math.max(a.length,b.length); index++) {
    for (const sample of [a[index], b[index]]) if (sample && samples.length < limit) samples.push(sample);
  }
  return samples;
}

function AccuracyValue({ value }: { value: number | undefined }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (value === undefined || flags.calm) return;
    const start = performance.now();
    let frame = 0;
    const update = (time: number) => {
      const progress = Math.min(1, (time - start) / 900);
      setProgress(progress);
      if (progress < 1) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <strong>{pct(value === undefined ? undefined : value * (flags.calm ? 1 : progress))}</strong>;
}

interface Selection { source: string | null; condition: string; detector: string }
interface Scan extends Selection { start: number; previous: Selection | null }
interface VoteRound { images: Sample[]; votes: Record<string, Sample['label']>; start: number; detector: string }

function Dashboard({ m, talkStart, inactive }: { m: Manifest; talkStart: number | null; inactive: boolean }) {
  const [seen, unseen] = generatorPair(m);
  const evaluation = m.evaluation;
  const clean = m.conditions.find(c => c === 'clean') ?? m.conditions[0]!;
  const jpeg = m.conditions.find(c => c.startsWith('jpeg'));
  const blur = m.conditions.find(c => c.startsWith('blur'));
  const base = m.detectors[0]!.id;
  const robust = m.detectors[1]?.id;
  const [scan, setScan] = useState<Scan>({ source: seen?.id ?? unseen?.id ?? null, condition: clean, detector: base, start: 0, previous: null });
  const [round, setRound] = useState<VoteRound | null>(null);
  const [lastScore, setLastScore] = useState({room: 0, detector: 0});
  const [now, setNow] = useState(0);
  const [selected, setSelected] = useState<string>();
  const pool = m.samples.filter(s => s.condition === scan.condition);
  const strip = alternate(pool.filter(s => s.label === 'real'), pool.filter(s => s.generator === scan.source && s.label === 'fake'), 8);
  const elapsed = scan.start ? (flags.calm ? Infinity : Math.max(0, now - scan.start)) : 0;
  const done = Boolean(scan.start) && elapsed >= Math.max(0, strip.length * scanStride - scanGap);
  const current = scan.start ? Math.min(strip.length - 1, Math.floor(elapsed / scanStride)) : 0;
  const spotlight = strip.find(s => s.id === selected) ?? strip[current];
  const roundLeft = round ? Math.max(0, voteTime - Math.max(0, now - round.start)) : 0;
  const revealed = round !== null && !roundLeft;
  const scored = round !== null && now - round.start >= voteTime + 1300;
  const running = scan.start > 0 && !done || round !== null && !scored;

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(performance.now()), 40);
    return () => window.clearInterval(interval);
  }, [running]);

  const select = useCallback((change: Partial<Selection>) => {
    const start = performance.now();
    setNow(start);
    setRound(null);
    setSelected(undefined);
    setScan(prev => ({ ...prev, ...change, start, previous: { source: prev.source, condition: prev.condition, detector: prev.detector } }));
  }, []);

  const vote = useCallback(() => {
    const cleanSamples = m.samples.filter(s => s.condition === clean);
    const images = alternate(cleanSamples.filter(s => s.label === 'real'), cleanSamples.filter(s => s.label === 'fake'), 6);
    // Fixed order for rehearsal without exposing the class through alternating tile positions.
    const order = [3, 0, 2, 5, 1, 4];
    const start = performance.now();
    setNow(start);
    setRound({ images: order.flatMap(i => images[i] ? [images[i]] : []), votes: {}, start, detector: scan.detector });
  }, [clean, m.samples, scan.detector]);

  useEffect(() => {
    if (inactive) return;
    const listener = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      const key = event.key.toLowerCase();
      if (key === '1') select({ source: seen?.id ?? null, condition: clean, detector: base });
      else if (key === '2' && unseen) select({ source: unseen.id, condition: clean, detector: base });
      else if (key === '3' && (jpeg || blur)) select({ condition: scan.condition === jpeg && blur ? blur : jpeg ?? blur! });
      else if (key === '4' && robust) select({ detector: robust });
      else if (key === 'h') vote();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [base, blur, clean, inactive, jpeg, robust, scan.condition, seen?.id, unseen, select, vote]);

  const metric = (detector: string, gen?: string | null, condition = clean) =>
    m.metrics.find(row => row.detector === detector && row.generator === gen && row.condition === condition)?.acc;
  const baselineSeen = metric(base, seen?.id);
  const activeValue = metric(scan.detector, scan.source, scan.condition);
  const comparison = scan.detector !== base ? metric(base, scan.source, scan.condition) :
    scan.condition !== clean ? metric(scan.detector, scan.source) : baselineSeen;
  const narration = !done ? scan.start ? 'Scanning the exhibit…' : t.idle :
    activeValue === undefined ? 'Accuracy unavailable for this selection.' :
    comparison === undefined || scan.detector === base && scan.source === seen?.id && scan.condition === clean ?
      'Accuracy is ' + pct(activeValue) + ' on this test set.' :
      activeValue === comparison ? 'Accuracy holds at ' + pct(activeValue) + '.' :
        'Accuracy ' + (activeValue < comparison ? 'drops' : 'rises') + ' from ' + pct(comparison) + ' to ' + pct(activeValue) + '.';
  const points = scored && round ? round.images.reduce((a, s) => ({
    room: a.room + Number(round.votes[s.id] === s.label),
    detector: a.detector + Number(classify(s.scores[round.detector] ?? 0.5) === s.label),
  }), {room: 0, detector: 0}) : lastScore;
  function closeRound() {
    if (scored) setLastScore(points);
    setRound(null);
  }

  function tile(sample: Sample, size: number) {
    const index = strip.indexOf(sample);
    const t0 = index * scanStride;
    const scanning = scan.start > 0 && elapsed >= t0 && elapsed < t0 + scanTime;
    const score = scan.start > 0 && elapsed >= t0 + scanTime ? sample.scores[scan.detector] : undefined;
    return <Tile key={scan.start + sample.id} sample={sample} size={size} scanning={scanning} score={score} reveal />;
  }
  const cursor = spotlight ? strip.indexOf(spotlight) : -1;
  const gaugeScanning = cursor >= 0 && Boolean(scan.start) && elapsed >= cursor * scanStride && elapsed < cursor * scanStride + scanTime;
  const gaugeScore = scan.start && elapsed >= cursor * scanStride + scanTime ? spotlight?.scores[scan.detector] : undefined;
  const degraded = scan.condition !== clean ? scan.condition : jpeg;
  const conditions = degraded && degraded !== clean ? [clean, degraded] : [clean];
  return <div className="demo ev">
    <header className="ev-top">
      <h1 className="ev-title">{t.header}</h1><span className="ev-mode">{m.mock ? 'Mock replay' : evaluation ? 'Measured replay' : t.replay}</span>
      <span className="ev-clock"><ElapsedClock start={talkStart} /></span>
    </header>
    <aside className="ev-controls">
      <Group label={t.source}>
        <Option label={t.real} active={scan.source === null} choose={() => select({source:null})} />
        {m.generators.map(g => <Option key={g.id} label={g.name} note={evaluation ? g.id === seen?.id ? 'reference' : 'comparison' : g.seen ? t.seen : t.unseen} forger={g.id === unseen?.id}
          active={g.id === scan.source} disabled={!pool.some(s => s.generator === g.id)} choose={() => select({source:g.id})} />)}
      </Group>
      <Group label={t.condition}>
        {m.conditions.map(c => <Option key={c} label={condName(c)} active={c === scan.condition} choose={() => select({condition:c})} />)}
      </Group>
      <Group label={evaluation ? 'Pretrained detector' : t.detector}>
        {m.detectors.map(d => <Option key={d.id} label={d.name} active={d.id === scan.detector} choose={() => select({detector:d.id})} />)}
      </Group>
      {evaluation && <p className="ev-eval-note">Trained on {evaluation.trainingGenerator}.
        Measured on {evaluation.rows} source images.{' '}
        <a href={DEMO_BASE + 'data-sources.html'} target="_blank" rel="noreferrer">Data sources</a>
      </p>}
    </aside>
    <section className="ev-exhibit">
      <div className="ev-slab"><p className="ev-idle" aria-live="polite">{narration}</p></div>
      <div className="ev-photo">{spotlight && tile(spotlight, 600)}</div>
    </section>
    <section className="ev-readout">
      <div><h3 className="ev-label">{evaluation ? 'Detector’s fake score' : t.gauge}</h3><Gauge value={gaugeScore} scanning={gaugeScanning} /></div>
      <div><h3 className="ev-label">{t.accuracy}</h3>
        <div className="ev-bars">{[seen, unseen].map((g, row) => conditions.map(c => {
          const value = done ? metric(scan.detector,g?.id,c) : undefined;
          const prev = scan.previous && scan.previous.detector !== scan.detector ? metric(scan.previous.detector,g?.id,c) : undefined;
          const delta = value !== undefined && prev !== undefined ? (value - prev) * 100 : undefined;
          return <div key={row + c} className="ev-bar">
            <span>{evaluation ? g?.name ?? '—' : row === 0 ? t.seenRow : t.unseenRow} · {condName(c)}</span>
            <AccuracyValue key={scan.start + ':' + (value ?? 'empty')} value={value} />
            <div className="ev-track"><span key={scan.start} style={{width: pct(value ?? 0)}} /></div>
            {delta !== undefined && <small className={delta < 0 ? 'forger' : ''}>{delta > 0 ? '+' : ''}{delta.toFixed(1)} pts</small>}
          </div>;
        }))}</div>
      </div>
      <div><h3 className="ev-label">{t.humans}</h3>
        <div className="ev-score"><span>{t.humansLabel}</span><b>{points.room}</b><span>{t.machineLabel}</span><b>{points.detector}</b></div>
        <button type="button" className="ev-action" onClick={vote}>H · Start audience vote</button>
      </div>
    </section>
    <ol className="ev-strip">{strip.map((s,i) => <li key={s.id} className={s.id === spotlight?.id ? 'selected' : ''}>
      <button type="button" aria-label={'Inspect sample ' + (i+1)} onClick={() => setSelected(s.id)}>{tile(s,150)}<span className="ev-tag">{i+1}</span></button>
    </li>)}</ol>
    {round && <section className="vote-round" aria-label="Room vs detector">
      <header>
        <div><h2>{t.humans}</h2><p>{scored ? 'Detector verdicts' : revealed ? 'Ground truth' : 'Vote by hand. Record the room majority below each image.'}</p></div>
        {!revealed && <div className="vote-ring" style={{background: 'conic-gradient(var(--fake) ' + roundLeft / voteTime * 360 + 'deg, var(--panel) 0)'}}><b>{Math.ceil(roundLeft/1000)}</b></div>}
        <button type="button" className="ev-action" onClick={closeRound}>Close round</button>
      </header>
      <div className="vote-images">{round.images.map((s,i) => <div key={s.id}><Tile sample={s} size={225} reveal={scored} score={scored ? s.scores[round.detector] : undefined} />
        <p>{revealed ? s.label.toUpperCase() : 'Sample ' + (i + 1)}</p>
        {!revealed && <div className="vote-buttons">{(['real','fake'] as const).map(label =>
          <button key={label} type="button" aria-pressed={round.votes[s.id] === label} onClick={() => {
            if (performance.now() - round.start >= voteTime) return;
            setRound(prev => prev && {...prev, votes: {...prev.votes,[s.id]:label}});
          }}>{label}</button>)}</div>}
      </div>)}</div>
      {scored && <p className="vote-result" role="status">Room {points.room} · Detector {points.detector}</p>}
    </section>}
  </div>;
}

export function DemoDashboard({ talkStart, inactive }: { talkStart: number | null; inactive: boolean }) {
  const st = useManifest();
  if (st.status !== 'ok') return <div className="demo ev ev-empty">{st.status === 'loading' ? '…' : '—'}</div>;
  return <Dashboard m={st.manifest} talkStart={talkStart} inactive={inactive} />;
}

export function ManifestErrorOverlay({ issues }: { issues: ManifestIssue[] }) {
  return <div className="manifest-error" role="alert">
    <h2>manifest.json is invalid</h2>
    <p>public/demo/manifest.json failed validation ({issues.length} issue{issues.length === 1 ? '' : 's'}).</p>
    <ul>{issues.slice(0, 200).map((i,k) => <li key={k}><span className="path">{i.path}</span> — {i.message}</li>)}</ul>
  </div>;
}
