import { en } from '../copy/en';
import type { Manifest, ManifestIssue, Metric } from './schema';
import { useManifest } from './store';
import { Tile } from './tile';
import { Gauge } from './gauge';
import { ElapsedClock } from '../ui/Timer';

// "Catch the Fake" (HANDOFF §5). CP1: static 3-column skeleton from the manifest. No animation, no keys.

const t = en.demo;

function fmtPct(v: number | undefined): string {
  return v === undefined ? '—' : `${(v * 100).toFixed(1)}%`;
}

function Chip({ label, active }: { label: string; active?: boolean }) {
  return <span className={`chip${active ? ' active' : ''}`}>{label}</span>;
}

interface Cell {
  key: string;
  label: string;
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
    { key: 'sc', label: 'seen · clean', metric: find(seen?.id, clean) },
    { key: 'sj', label: 'seen · jpeg', metric: find(seen?.id, jpeg) },
    { key: 'uc', label: 'unseen · clean', metric: find(unseen?.id, clean) },
    { key: 'uj', label: 'unseen · jpeg', metric: find(unseen?.id, jpeg) },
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
    <div className="demo">
      <header className="demo-header">
        <span className="demo-title">{t.header}</span>
        <span className="demo-sep">·</span>
        <span className="chip active mono">{t.replay}</span>
        <span className="demo-sep">·</span>
        <span className="mono demo-clock">
          ⏱ <ElapsedClock start={talkStart} />
        </span>
      </header>

      <section className="demo-col demo-left">
        <div className="panel">
          <h3 className="micro">{t.source}</h3>
          <ul className="radio-list">
            <li>
              <span className="radio" />
              {t.real}
            </li>
            {m.generators.map((g) => (
              <li key={g.id} className={g.id === seenGen?.id ? 'active' : ''}>
                <span className="radio" />
                {g.name}
                <span className={`tag ${g.seen ? 'seen' : 'unseen'}`}>{g.seen ? t.seen : t.unseen}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h3 className="micro">{t.condition}</h3>
          <div className="chips">
            {m.conditions.map((c) => (
              <Chip key={c} label={c} active={c === 'clean'} />
            ))}
          </div>
        </div>
      </section>

      <section className="demo-col demo-center">
        <div className="spotlight">{spotlight ? <Tile sample={spotlight} size={640} /> : null}</div>
        <div className="filmstrip">
          {strip.map((s) => (
            <Tile key={s.id} sample={s} size={148} />
          ))}
        </div>
      </section>

      <section className="demo-col demo-right">
        <div className="panel">
          <h3 className="micro">{t.detector}</h3>
          <div className="chips">
            {m.detectors.map((d, i) => (
              <Chip key={d.id} label={`${d.id} ${d.name}`} active={i === 0} />
            ))}
          </div>
        </div>
        <div className="panel gauge-panel">
          <h3 className="micro">{t.gauge}</h3>
          <Gauge />
        </div>
        <div className="panel">
          <h3 className="micro">{t.accuracy}</h3>
          {cells.map((c) => (
            <div className="bar" key={c.key}>
              <span className="bar-label">{c.label}</span>
              <span className="bar-track">
                <span className="bar-fill" style={{ transform: `scaleX(${c.metric?.acc ?? 0})` }} />
              </span>
              <span className="bar-value mono">{fmtPct(c.metric?.acc)}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <h3 className="micro">{t.humans}</h3>
          <div className="score mono">
            <span>
              {t.humansLabel} <b>—</b>
            </span>
            <span>
              {t.machineLabel} <b>—</b>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

export function DemoDashboard({ talkStart }: { talkStart: number | null }) {
  const st = useManifest();
  if (st.status !== 'ok') return <div className="demo demo-empty mono">{st.status === 'loading' ? '…' : '—'}</div>;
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
