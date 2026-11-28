import { useEffect, useRef, useState } from 'react';
import { player, games } from '../data/hobbies.js';
import { useRevealAll } from '../hooks/useRevealAll.js';
import { useScrollSpy } from '../hooks/useScroll.js';
import { useRoute } from '../shared/Router.jsx';
import { Boot } from './Boot.jsx';
import { Particles } from './Particles.jsx';
import { Journey } from './Journey.jsx';
import { KeepGoing } from './KeepGoing.jsx';
import { GameGlyph } from './Glyphs.jsx';
import './play.css';
import './run.css';

const SECTIONS = [
  { id: 'journey', label: 'The Run' },
  { id: 'keep-going', label: 'Keep Going' },
];
const SECTION_IDS = SECTIONS.map(s => s.id);

const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export default function PlaySite() {
  const [booted, setBooted] = useState(() => {
    try { return sessionStorage.getItem('kg-booted') === '1'; } catch { return false; }
  });
  useRevealAll(booted);
  useSectionCursor();

  const finishBoot = () => {
    try { sessionStorage.setItem('kg-booted', '1'); } catch { /* private mode */ }
    setBooted(true);
  };

  return (
    <div className={`play ${booted ? 'is-booted' : ''}`}>
      {!booted && <Boot onDone={finishBoot} />}
      <Hud />
      <main>
        <PlayHero />
        <Journey />
        <KeepGoing />
        <Credits />
      </main>
    </div>
  );
}

/** Each section can declare data-cursor="#hex" to recolour the custom cursor. */
function useSectionCursor() {
  useEffect(() => {
    const root = document.documentElement;
    const els = document.querySelectorAll('[data-cursor]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) root.style.setProperty('--cursor', e.target.dataset.cursor); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    els.forEach(el => io.observe(el));
    return () => { io.disconnect(); root.style.removeProperty('--cursor'); };
  }, []);
}

/* ───────── HUD: top bar with XP (scroll) bar and section nav ───────── */
function Hud() {
  const xp = useRef(null);
  const [lvl, setLvl] = useState(player.level);
  const { go } = useRoute();
  const active = useScrollSpy(SECTION_IDS, 0.45, xp, (p) => setLvl(player.level + Math.floor(p * 5)));

  return (
    <header className="hud">
      <button className="hud__player" onClick={() => go('work')} title="Back to Work mode">
        <span className="hud__lvl">{lvl}</span>
        <span className="hud__name">{player.tag}<small>{player.title}</small></span>
      </button>
      <nav className="hud__nav" aria-label="Play sections">
        {SECTIONS.map(s => (
          <button key={s.id} className={active === s.id ? 'on' : ''} onClick={() => jump(s.id)}>{s.label}</button>
        ))}
      </nav>
      <div className="hud__xp" aria-hidden="true"><i ref={xp} /></div>
    </header>
  );
}

/* ───────── HERO ───────── */
function PlayHero() {
  const title = 'PLAYER TWO';
  return (
    <section className="p-hero" id="play-hero" data-cursor="#ff2e63">
      <Particles />
      <div className="p-hero__vignette" aria-hidden="true" />
      <div className="p-hero__inner">
        <p className="p-hero__kicker">
          <span>▶ NEW GAME+</span><span className="sep" /><span>{player.tag} HAS JOINED THE LOBBY</span>
        </p>
        <h1 className="p-hero__title glitch" data-text={title}>
          {[...title].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? ' ' : c}</span>)}
        </h1>
        <p className="p-hero__tag">{player.tagline}</p>
        <div className="party" aria-label="Games">
          {Object.entries(games).map(([id, g], i) => (
            <span key={id} className={`party__slot party__slot--${id}`} style={{ '--i': i }}>
              <GameGlyph game={id} /><b>{g.name}</b>
            </span>
          ))}
        </div>
        <button className="p-btn" onClick={() => jump('journey')}>
          <span>Start the run</span><kbd>↓</kbd>
        </button>
      </div>
      <div className="p-hero__corners" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="p-hero__ticker" aria-hidden="true">
        <div>{Array.from({ length: 2 }).map((_, k) => (
          <span key={k}>
            RANKED QUEUE · TEAM-UP READY · FACILITY LOCKDOWN · ONE MORE GAME · GG WP · RESPAWNING IN 3… 2… 1… ·&nbsp;
          </span>
        ))}</div>
      </div>
    </section>
  );
}

/* ───────── CREDITS ───────── */
function Credits() {
  const { go } = useRoute();
  return (
    <section className="credits" data-cursor="#ffffff">
      <div className="credits__roll" aria-hidden="true">
        <p>DIRECTED BY <b>KELVIN</b></p>
        <p>FUELLED BY <b>CAFFEINE</b></p>
        <p>PLAYTESTED BY <b>RANDOM TEAMMATES</b></p>
        <p>NO WALLS WERE HARMED <b>(SOME WERE)</b></p>
      </div>
      <h2 className="credits__gg" data-reveal>GG WP</h2>
      <p className="credits__sub" data-reveal>Thanks for playing. Want the serious version?</p>
      <button className="p-btn p-btn--light" data-reveal onClick={() => go('work')}>
        <span>Return to Work mode</span><kbd>◆</kbd>
      </button>
    </section>
  );
}
