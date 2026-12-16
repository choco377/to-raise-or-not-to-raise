import { useLayoutEffect, useRef } from 'react';
import { Marked } from 'marked';
import reflection from '../../reflection.md?raw';
import { leftOut as content } from '../story/scenes/leftOut';
import type { ScreenProps } from './types';
import './LeftOutScreen.css';

/** Shows any raw HTML typed into the Markdown as plain text, so the writing can't break the page. */
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const markdown = new Marked({ gfm: true, breaks: false, async: false });
markdown.use({ renderer: { html: ({ text }) => escapeHtml(text) } });

/** reflection.md, as HTML: built into the site, so every visitor sees the same published writing. */
const HTML = markdown.parse(reflection) as string;
const HAS_HEADING = /<h[1-6][\s>]/.test(HTML);

/**
 * "What I Left Out": a separate page after the ending, styled as a plain written document
 * (none of the game's look). Unlike the game's screens (each fixed to the window), it's an
 * ordinary page, so it scrolls up and down as normal however long the writing is. Everything
 * on it below the "Back to the game" link comes from reflection.md. The link returns to the
 * finished ending screen, with every choice kept (or, if you came by "Skip to End" on the
 * title screen, back to the title screen).
 */
export default function LeftOutScreen({ goTo, start }: ScreenProps) {
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    // the first heading is the page's heading (focused after navigating here, for screen readers)
    const first = el.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6');
    if (first) {
      first.setAttribute('data-screen-heading', '');
      first.tabIndex = -1;
    }
    // links to other sites open in a new tab, so the game stays where it was
    for (const a of el.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      if (a.host && a.host !== location.host) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    }
  }, []);

  return (
    <main className="left-out">
      <div className="left-out__doc">
        <a
          className="left-out__back"
          href={import.meta.env.BASE_URL}
          onClick={(e) => {
            e.preventDefault();
            // back where you came from: the title screen if you skipped here, otherwise the finished ending
            if (start === 'from-title') goTo('title');
            else goTo('ending', 'done');
          }}
        >
          {content.back}
        </a>
        {!HAS_HEADING && (
          <h1 className="visually-hidden" data-screen-heading tabIndex={-1}>
            {content.heading}
          </h1>
        )}
        <div className="left-out__body" ref={body} dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </main>
  );
}
