import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import RefereeFlag from '../components/RefereeFlag';
import { AloneArt, FlagRaisedArt, TwoMomentsArt, UnfinishedArt } from '../components/ending/EndingArt';
import { playSfx } from '../audio/uiSounds';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useTimers } from '../hooks/useTimers';
import { ENDING_T, ending as content } from '../story/scenes/ending';
import type { ScreenProps } from './types';
import './NarrativeScreen.css';

const N = ENDING_T.narrative;
const R = ENDING_T.reflect;

type Art = (typeof content.passages)[number]['art'];
const PAGES = ['opening', ...content.passages.map((p) => p.id), 'reflect', 'followup', 'final'] as const;
type Page = string;
const REFLECT = PAGES.indexOf('reflect');
const FOLLOWUP = PAGES.indexOf('followup');
const FINAL = PAGES.indexOf('final');

const artOf = (page: Page): Art => content.passages.find((p) => p.id === page)?.art ?? null;

/**
 * My own perspective, in the first person: "I referee soccer games almost every weekend.",
 * five short passages with small drawings, then the audience's reflection and the final
 * question. Click / tap / → to go on; the arrow at the bottom left (or ←) goes back.
 */
export default function NarrativeScreen({ goTo, game, updateGame, start }: ScreenProps) {
  const reducedMotion = usePrefersReducedMotion();
  const schedule = useTimers();
  const startIndex = start === 'reflect' ? REFLECT : start === 'final' ? FINAL : start && PAGES.includes(start as never) ? PAGES.indexOf(start as never) : 0;
  const [index, setIndex] = useState(startIndex);
  const [judged, setJudged] = useState<'yes' | 'unsure' | null>(null);
  const [hint, setHint] = useState(false);
  const [leaving, setLeaving] = useState<{ art: Art; key: string; slow: boolean } | null>(null);
  const shownAt = useRef(performance.now());
  const navs = useRef(0);
  const page = PAGES[index];
  const firstTeam = game.confrontation?.team ?? (game.match1?.decision === 'down' ? 'blue' : 'red');

  const at = useRef(startIndex);
  const show = useCallback(
    (to: number) => {
      const from = at.current;
      if (to === from) return;
      const was = artOf(PAGES[from]);
      // quickly when another drawing takes its place; slowly when none does (the last passage)
      setLeaving(was ? { art: was, key: `${PAGES[from]}-${navs.current}`, slow: !artOf(PAGES[to]) } : null);
      at.current = to;
      setIndex(to);
      navs.current += 1;
      shownAt.current = performance.now();
      setHint(false);
      playSfx('paper');
    },
    [],
  );

  // the leaving drawing fades out, then goes
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setLeaving(null), 1700);
    return () => window.clearTimeout(id);
  }, [leaving]);

  // the follow-up stays a while, then the final question; the final question's quiet arrow appears later
  useEffect(() => {
    const token = navs.current;
    if (index === FOLLOWUP) schedule(() => token === navs.current && show(FINAL), R.thinkMs);
    if (index === FINAL) schedule(() => token === navs.current && setHint(true), R.finalHintAfter);
  }, [index, schedule, show]);

  const next = useCallback(() => {
    const since = performance.now() - shownAt.current;
    if (since < N.minGap) return;
    if (index === REFLECT) return; // answer first
    if ((index === FOLLOWUP || index === FINAL) && since < R.canSkipAfter) return;
    if (index === FINAL) {
      playSfx('paper');
      goTo('ending');
      return;
    }
    show(index + 1);
  }, [index, goTo, show]);

  const back = useCallback(() => {
    if (performance.now() - shownAt.current < N.minGap) return;
    if (index === 0) return;
    if (index === FOLLOWUP || index === FINAL) {
      setJudged(null);
      show(REFLECT);
      return;
    }
    show(index - 1);
  }, [index, show]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back]);

  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a, .admin')) return;
    next();
  };

  const answer = (j: 'yes' | 'unsure') => {
    if (index !== REFLECT) return;
    setJudged(j);
    updateGame({ epilogue: { remembered: game.epilogue?.remembered ?? null, judged: j } });
    show(FOLLOWUP);
  };

  const passage = content.passages.find((p) => p.id === page);
  const flag = page === 'opening' ? 'big' : passage ? 'small' : 'hidden';
  const art = artOf(page);
  const canBack = index > 0;
  const canNext = index !== REFLECT && (index !== FINAL || hint);
  const vars = { '--flag-in-ms': `${N.flagIn}ms`, '--text-in-ms': `${N.textIn}ms`, '--text-delay': `${page === 'opening' && index === startIndex ? N.openingTextAt : 0}ms` } as CSSProperties;

  let text: string;
  if (page === 'opening') text = content.opening;
  else if (passage) text = passage.text;
  else if (page === 'reflect') text = content.reflect.question;
  else if (page === 'followup') text = content.reflect.followUp[judged ?? 'yes'];
  else text = content.reflect.final;

  const drawing = (a: Art) =>
    a === 'flagRaised' ? <FlagRaisedArt /> : a === 'twoMoments' ? <TwoMomentsArt team={firstTeam} /> : a === 'alone' ? <AloneArt reducedMotion={reducedMotion} /> : a === 'unfinished' ? <UnfinishedArt /> : null;

  return (
    <main className="story" data-page={page} data-index={index} data-judged={judged ?? undefined} data-flag={flag} onClick={onClick} style={vars}>
      <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
        In my own words
      </h1>

      <div className="story__flag" aria-hidden="true">
        <RefereeFlag decorative />
      </div>

      <div className="story__words">
        <p key={`${page}-${judged ?? ''}`} className={`story__text story__text--${page}`} aria-live="polite">
          {text}
        </p>
        {page === 'reflect' && (
          <div className="story__choices" role="group" aria-label="Your answer" data-sfx="decision">
            {(['yes', 'unsure'] as const).map((j) => (
              <button key={j} type="button" className="hand-button story__choice" onClick={() => answer(j)}>
                {content.reflect.choices[j]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="story__art" role={art ? 'img' : undefined} aria-label={art ? content.art[art] : undefined}>
        {leaving && (
          <div key={leaving.key} className={`story__drawing story__drawing--leaving${leaving.slow ? ' story__drawing--slow' : ''}`} aria-hidden="true">
            {drawing(leaving.art)}
          </div>
        )}
        {art && (
          <div key={page} className="story__drawing" aria-hidden="true">
            {drawing(art)}
          </div>
        )}
      </div>

      <nav className="story__nav" aria-label="Pages" data-sfx="none">
        <button type="button" className="story__arrow story__arrow--back" aria-label={content.nav.back} data-hidden={!canBack || undefined} disabled={!canBack} onClick={back}>
          ←
        </button>
        <button type="button" className="story__arrow story__arrow--next" aria-label={content.nav.next} data-hidden={!canNext || undefined} disabled={!canNext} onClick={next}>
          →
        </button>
      </nav>
    </main>
  );
}
