import { DustField } from './components/DustField';
import { GooButton } from './components/GooButton';
import { RiseText } from './components/RiseText';
import { SnapRail } from './components/SnapRail';
import { TiltCard } from './components/TiltCard';

const SLIDES = [
  { title: 'Harbour light', body: 'A ferry timetable that redraws its route as the tide turns.' },
  { title: 'Night market', body: 'Ninety-one stalls, mapped by what is still open at 1 a.m.' },
  { title: 'Field notes', body: 'A botanist’s sketchbook, scanned page by page in 2026.' },
  { title: 'Quiet hours', body: 'A library’s busiest seats, measured every fifteen minutes.' },
  { title: 'Last orders', body: 'Thirty-seven pubs, one map, and the walk between them.' },
];

export function App() {
  return (
    <main className="demo">
      <header className="demo__head">
        <p className="demo__eyebrow">Scrolltide Components · pattern demo</p>
        <div data-component="rise-text">
          <RiseText as="h1" text="Components that answer when you touch them" />
        </div>
      </header>

      <section className="demo__grid">
        <div className="demo__cell" data-component="tilt-card">
          <TiltCard>
            <p className="demo__label">Tilt card</p>
            <h2 className="demo__title">Springs, not transitions</h2>
            <p className="demo__copy">Follows the pointer on a mouse, presses on touch, sleeps when it settles.</p>
            <button type="button" className="demo__link">
              Read the notes
            </button>
          </TiltCard>
        </div>

        <div className="demo__cell demo__cell--center" data-component="goo-button">
          <GooButton type="button">Start a project</GooButton>
        </div>

        <div className="demo__cell demo__cell--wide" data-component="snap-rail">
          <SnapRail label="Case studies" slides={SLIDES} />
        </div>

        <div className="demo__cell demo__cell--wide demo__cell--field" data-component="dust-field">
          <DustField />
        </div>
      </section>
    </main>
  );
}
