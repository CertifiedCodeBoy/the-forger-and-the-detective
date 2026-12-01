import type { ReactNode } from 'react';
import { en } from '../copy/en';
import type { Manifest, ManifestIssue, Metric } from './schema';
import { useManifest } from './store';
import { Tile } from './tile';
import { Gauge } from './gauge';
import { ElapsedClock } from '../ui/Timer';

// "Catch the Fake" (HANDOFF §5). CP1: static 3-column skeleton from the manifest. No animation, no keys.
// Look: the robotics-talk "three colours" system — cobalt field, white cards, ink, red as the sparing accent.
// Real = cobalt (the detective), fake = red (the forger).

const t = en.demo;

function fmtPct(v: number | undefined): string {
  return v === undefined ? '—' : `${(v * 100).toFixed(1)}%`;
}

function Chip({ label, active }: { label: string; active?: boolean }) {
  return <span className={`ds-chip${active ? ' active' : ''}`}>{label}</span>;
}

function Card({ tag, children, className = '' }: { tag: string; children: ReactNode; className?: string }) {
  return (
    <div className={`ds-card ${className}`}>
      <h3 className="ds-tag">{tag}</h3>
      {children}
    </div>
  );
}

interface Cell {
  key: string;
  gen: 'seen' | 'unseen';
  cond: string;
  metric: Metric | undefined;
}

function accuracyCells(m: Manifest, detector: string): Cell[] {
  const seen = m.generators.find((g) => g.seen);
  const unseen = m.generators.find((g) => !g.seen);
  const clean = m.conditions.find((c) => c === 'clean');
  const jpeg = m.conditions.find((c) => c.startsWith('jpeg'));
  const find = (gen: string | undefined, cond: string | undefined) =>
    m.metrics.find((r) => r.detector === detector && r.generator === gen && r.condition === cond);
  return [
    { key: 'sc', gen: 'seen', cond: 'clean', metric: find(seen?.id, clean) },
    { key: 'sj', gen: 'seen', cond: 'jpeg', metric: find(seen?.id, jpeg) },
    { key: 'uc', gen: 'unseen', cond: 'clean', metric: find(unseen?.id, clean) },
    { key: 'uj', gen: 'unseen', cond: 'jpeg', metric: find(unseen?.id, jpeg) },
  ];
}

function Dashboard({ m, talkStart }: { m: Manifest; talkStart: number | null }) {
  const detector = m.detectors[0];
  const seenGen = m.generators.find((g) => g.seen);
  const strip = m.samples
    .filter((s) => s.condition === 'clean' && (s.label === 'real' || s.generator === seenGen?.id))
    .slice(0, 8);
  const spotlight = strip[0];
  const cells = detector ? accuracyCells(m, detector.id) : [];

  return (
    <div className="demo ds">
      <header className="ds-header">
        <span className="ds-title">{t.header}</span>
        <span className="ds-chip ink">{t.replay}</span>
        <span className="ds-clock">
          <ElapsedClock start={talkStart} />
        </span>
      </header>

      <section className="demo-col demo-left">
        <Card tag={t.source}>
          <ul className="ds-sources">
            <li>
              <span className="ds-radio" />
              <span className="ds-src-name">{t.real}</span>
            </li>
            {m.generators.map((g) => (
              <li key={g.id} className={g.id === seenGen?.id ? 'active' : ''}>
                <span className="ds-radio" />
                <span className="ds-src-name">{g.name}</span>
                <span className={`ds-pill ${g.seen ? 'cobalt' : 'red'}`}>{g.seen ? t.seen : t.unseen}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card tag={t.condition}>
          <div className="ds-chips">
            {m.conditions.map((c) => (
              <Chip key={c} label={c} active={c === 'clean'} />
            ))}
          </div>
        </Card>
      </section>

      <section className="demo-col demo-center">
        <div className="ds-spotlight">{spotlight ? <Tile sample={spotlight} size={556} /> : null}</div>
        <div className="ds-filmstrip">
          {strip.map((s) => (
            <Tile key={s.id} sample={s} size={142} />
          ))}
        </div>
      </section>

      <section className="demo-col demo-right">
        <div className="ds-chips ds-tabs">
          {m.detectors.map((d, i) => (
            <Chip key={d.id} label={`${d.id} · ${d.name}`} active={i === 0} />
          ))}
        </div>
        <Card tag={t.gauge} className="ds-gauge-card">
          <Gauge />
        </Card>
        <Card tag={t.accuracy}>
          {cells.map((c) => (
            <div className="ds-bar" key={c.key}>
              <span className="ds-bar-label">
                <span className={`ds-dot ${c.gen === 'seen' ? 'cobalt' : 'red'}`} />
                {c.gen} · {c.cond}
              </span>
              <span className="ds-track">
                <span className="ds-fill" style={{ transform: `scaleX(${c.metric?.acc ?? 0})` }} />
              </span>
              <span className="ds-num">{fmtPct(c.metric?.acc)}</span>
            </div>
          ))}
        </Card>
        <Card tag={t.humans}>
          <div className="ds-scores">
            <div>
              <b>{t.humansLabel}</b>
              <span className="ds-big">—</span>
            </div>
            <span className="ds-vs">VS</span>
            <div>
              <b>{t.machineLabel}</b>
              <span className="ds-big">—</span>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}

export function DemoDashboard({ talkStart }: { talkStart: number | null }) {
  const st = useManifest();
  if (st.status !== 'ok') return <div className="demo ds demo-empty">{st.status === 'loading' ? '…' : '—'}</div>;
  return <Dashboard m={st.manifest} talkStart={talkStart} />;
}

/** Invalid manifest → full-screen overlay listing the failing paths (HANDOFF §5.4). */
export function ManifestErrorOverlay({ issues }: { issues: ManifestIssue[] }) {
  return (
    <div className="manifest-error" role="alert">
      <h2>manifest.json is invalid</h2>
      <p>public/demo/manifest.json failed validation ({issues.length} issue{issues.length === 1 ? '' : 's'}).</p>
      <ul>
        {issues.slice(0, 200).map((i, k) => (
          <li key={k}>
            <span className="path">{i.path}</span> — {i.message}
          </li>
        ))}
      </ul>
    </div>
  );
}
