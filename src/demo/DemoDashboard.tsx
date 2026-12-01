import type { ReactNode } from 'react';
import { en } from '../copy/en';
import type { Manifest, ManifestIssue, Metric } from './schema';
import { useManifest } from './store';
import { Tile } from './tile';
import { Gauge } from './gauge';
import { ElapsedClock } from '../ui/Timer';

// "Catch the Fake" (HANDOFF §5). CP1: static skeleton from the manifest. No animation, no keys.
// Three colours: evidence-yellow field, ink, paper; violet marks only the forger
// (fake verdicts, the never-seen generator, misses). The photo under test breaks out of its ink slab.

const t = en.demo;
const condName = (id: string) => t.conditions[id] ?? id;

function fmtPct(v: number | undefined): string {
  return v === undefined ? '—' : `${(v * 100).toFixed(1)}%`;
}

function Option({ label, note, active, forger }: { label: string; note?: string; active?: boolean; forger?: boolean }) {
  return (
    <li className={`ev-opt${active ? ' active' : ''}`}>
      <span className="ev-opt-label">{label}</span>
      {note ? <span className={`ev-opt-note${forger ? ' forger' : ''}`}>{note}</span> : null}
    </li>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ev-group">
      <h3 className="ev-label">{label}</h3>
      <ul className="ev-opts">{children}</ul>
    </div>
  );
}

function matrix(m: Manifest, detector: string) {
  const seen = m.generators.find((g) => g.seen);
  const unseen = m.generators.find((g) => !g.seen);
  const clean = m.conditions.find((c) => c === 'clean');
  const jpeg = m.conditions.find((c) => c.startsWith('jpeg'));
  const find = (gen: string | undefined, cond: string | undefined): Metric | undefined =>
    m.metrics.find((r) => r.detector === detector && r.generator === gen && r.condition === cond);
  return {
    cols: [clean, jpeg].map((c) => (c ? condName(c) : '—')),
    rows: [
      { key: 'seen', label: t.seenRow, forger: false, cells: [find(seen?.id, clean), find(seen?.id, jpeg)] },
      { key: 'unseen', label: t.unseenRow, forger: true, cells: [find(unseen?.id, clean), find(unseen?.id, jpeg)] },
    ],
  };
}

function Dashboard({ m, talkStart }: { m: Manifest; talkStart: number | null }) {
  const detector = m.detectors[0];
  const seenGen = m.generators.find((g) => g.seen);
  const strip = m.samples
    .filter((s) => s.condition === 'clean' && (s.label === 'real' || s.generator === seenGen?.id))
    .slice(0, 8);
  const spotlight = strip[0];
  const mx = detector ? matrix(m, detector.id) : null;

  return (
    <div className="demo ev">
      <header className="ev-top">
        <h1 className="ev-title">{t.header}</h1>
        <span className="ev-mode">{t.replay}</span>
        <span className="ev-clock">
          <ElapsedClock start={talkStart} />
        </span>
      </header>

      <aside className="ev-controls">
        <Group label={t.source}>
          <Option label={t.real} />
          {m.generators.map((g) => (
            <Option
              key={g.id}
              label={g.name}
              note={g.seen ? t.seen : t.unseen}
              forger={!g.seen}
              active={g.id === seenGen?.id}
            />
          ))}
        </Group>
        <Group label={t.condition}>
          {m.conditions.map((c) => (
            <Option key={c} label={condName(c)} active={c === 'clean'} />
          ))}
        </Group>
        <Group label={t.detector}>
          {m.detectors.map((d, i) => (
            <Option key={d.id} label={d.name} active={i === 0} />
          ))}
        </Group>
      </aside>

      <section className="ev-exhibit">
        <div className="ev-slab">
          <p className="ev-idle">{t.idle}</p>
        </div>
        <div className="ev-photo">{spotlight ? <Tile sample={spotlight} size={600} /> : null}</div>
      </section>

      <section className="ev-readout">
        <div className="ev-block">
          <h3 className="ev-label">{t.gauge}</h3>
          <Gauge />
        </div>
        {mx ? (
          <div className="ev-block">
            <h3 className="ev-label">{t.accuracy}</h3>
            <table className="ev-matrix">
              <thead>
                <tr>
                  <th />
                  {mx.cols.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mx.rows.map((r) => (
                  <tr key={r.key} className={r.forger ? 'forger' : ''}>
                    <th scope="row">{r.label}</th>
                    {r.cells.map((c, i) => (
                      <td key={i}>{fmtPct(c?.acc)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <div className="ev-block">
          <h3 className="ev-label">{t.humans}</h3>
          <div className="ev-score">
            <span>{t.humansLabel}</span>
            <b>0</b>
            <span>{t.machineLabel}</span>
            <b>0</b>
          </div>
        </div>
      </section>

      <ol className="ev-strip">
        {strip.map((s, i) => (
          <li key={s.id} className={s.id === spotlight?.id ? 'selected' : ''}>
            <Tile sample={s} size={150} />
            <span className="ev-tag">{i + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function DemoDashboard({ talkStart }: { talkStart: number | null }) {
  const st = useManifest();
  if (st.status !== 'ok') return <div className="demo ev ev-empty">{st.status === 'loading' ? '…' : '—'}</div>;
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
