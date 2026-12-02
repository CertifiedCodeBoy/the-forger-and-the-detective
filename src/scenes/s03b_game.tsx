import type { ReactNode } from 'react';
import type { SceneViewProps } from '../engine/sceneManager';
import { talkScene } from './talkScene';

// G3 The minimax game (part of the GAN primer after the title). Built one click at a time:
// D is a real-or-fake classifier → its usual loss → the two cases (real, fake) → the GAN value
// function → what the best possible generator means. Standard maths from the 2014 GAN paper.

const I = ({ children }: { children: ReactNode }) => <i>{children}</i>;
const E = ({ sub }: { sub: ReactNode }) => (
  <span className="mm-e">
    𝔼<sub>{sub}</sub>
  </span>
);
const Dx = () => (
  <>
    <I>D</I>(<I>x</I>)
  </>
);
const DGz = () => (
  <>
    <I>D</I>(<I>G</I>(<I>z</I>))
  </>
);
const on = (step: number, n: number) => (step >= n ? ' on' : '');

function Game({ nav }: SceneViewProps) {
  const s = nav.step;
  return (
    <section className="talk mm">
      <h2>The minimax game</h2>

      <div className="mm-block gd-part on">
        <p className="mm-note">D is a real-or-fake classifier, so it is trained with the usual classifier loss:</p>
        <p className="mm-eq">
          loss = − [ <I>y</I> log <I>ŷ</I> + (1 − <I>y</I>) log(1 − <I>ŷ</I>) ]
        </p>
        <p className="mm-legend">
          <span>
            <I>y</I> = the right answer (1 real, 0 fake)
          </span>
          <span>
            <I>ŷ</I> = D’s guess
          </span>
        </p>
      </div>

      <div className="mm-cases">
        <div className={'mm-case real gd-part' + on(s, 1)}>
          <p className="mm-note">Real image: <I>y</I> = 1, <I>ŷ</I> = <Dx /></p>
          <p className="mm-eq">
            ⇒ − log <Dx />
          </p>
          <p className="mm-hint">small when D says “real”</p>
        </div>
        <div className={'mm-case fake gd-part' + on(s, 2)}>
          <p className="mm-note">Fake image: <I>y</I> = 0, <I>ŷ</I> = <DGz /></p>
          <p className="mm-eq">
            ⇒ − log(1 − <DGz />)
          </p>
          <p className="mm-hint">small when D says “fake”</p>
        </div>
      </div>

      <div className={'mm-block mm-value gd-part' + on(s, 3)}>
        <p className="mm-note">Drop the minus signs and average over many images: the value function.</p>
        <p className="mm-eq mm-big">
          <span className="mm-minmax">
            min<sub>G</sub> max<sub>D</sub>
          </span>{' '}
          <I>V</I>(<I>D</I>, <I>G</I>) = <E sub={<><I>x</I>∼<I>p</I><sub>data</sub></>} />
          <span className="mm-real">[ log <Dx /> ]</span> + <E sub={<><I>z</I>∼<I>p</I><sub><I>z</I></sub></>} />
          <span className="mm-fake">[ log(1 − <DGz />) ]</span>
        </p>
        <p className="mm-legend">
          <span>D pushes <I>V</I> up: right on real images, right on fakes.</span>
          <span>G pushes <I>V</I> down: it only touches the second term, by fooling D.</span>
        </p>
      </div>

      <p className={'mm-end gd-part' + on(s, 4)}>
        Best possible G: its fakes look exactly like the real data, so <Dx /> = ½ for every image. D can only guess.
      </p>
    </section>
  );
}

export const s03b = talkScene('G3', 'The minimax game', Game, 4);
