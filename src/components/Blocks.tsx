import type { Block, Figure, Lang } from '../lib/types';
import { assetUrl } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import './blocks.css';

const HEADINGS: Block['type'][] = [
  'exercise-heading', 'summary-heading', 'takeaway-heading', 'label', 'sources-label',
];

/** Renders one verbatim block from the edition. Nothing is rewritten or trimmed. */
export default function Blocks({ blocks, lang, idPrefix = 'b', figures = [] }: {
  blocks: Block[]; lang: Lang; idPrefix?: string; figures?: Figure[];
}) {
  return (
    <>
      {blocks.map((b, i) => {
        const key = `${idPrefix}-${i}`;
        const t = b.type as string;
        const text = 'text' in b ? b.text : '';

        // chaque bloc porte son ancre : `#b12` mène directement au 12e bloc de la leçon
        if (t === 'p') return <p key={key} className="prose__p" data-i={i} id={`${idPrefix}${i}`}>{text}</p>;

        if (t === 'h3') return <h3 key={key} className="prose__h3" data-i={i} id={`${idPrefix}${i}`}>{text}</h3>;

        if (t === 'label' || HEADINGS.includes(b.type))
          return <p key={key} className="prose__label" data-i={i} id={`${idPrefix}${i}`}>{text}</p>;

        if (t === 'bullet') return (
          <p key={key} className="prose__bullet" data-i={i} id={`${idPrefix}${i}`}>
            <span className="prose__dot" aria-hidden="true" />{text}
          </p>
        );

        if (t === 'numbered') {
          const m = text.match(/^\s*[(\[]?(\d{1,2})[)\].:\-–]\s*/);
          return (
            <p key={key} className="prose__numbered" data-i={i} id={`${idPrefix}${i}`}>
              {m && <span className="prose__num num" aria-hidden="true">{m[1]}</span>}
              <span>{m ? text.slice(m[0].length) : text}</span>
            </p>
          );
        }

        if (t === 'option') {
          const m = text.match(/^\s*[(\[]?([A-Ea-eأ-ي])[)\].:\-–]\s*/);
          return (
            <p key={key} className="prose__option" data-i={i}>
              {m && <span className="prose__optLabel" aria-hidden="true">{m[1]}</span>}
              <span>{m ? text.slice(m[0].length) : text}</span>
            </p>
          );
        }

        if (t === 'question') return (
          <p key={key} className="prose__question" data-i={i}>
            <span className="prose__qMark" aria-hidden="true">?</span>{text}
          </p>
        );

        if (t === 'answer-key') return (
          <p key={key} className="prose__key" data-i={i}>{text}</p>
        );

        if (t === 'callout') return (
          <aside key={key} className="prose__callout" data-i={i}>
            <p>{text}</p>
          </aside>
        );

        if (t === 'scenario') return (
          <aside key={key} className="prose__scenario" data-i={i}>
            <p>{text}</p>
          </aside>
        );

        if (t === 'sources') return (
          <p key={key} className="prose__sources" data-i={i}>{text}</p>
        );

        if (t === 'figure') {
          const fig = figures.find(f => f.id === b.figureId);
          if (fig) return <FigureBlock key={key} fig={fig} lang={lang} />;
          // no extracted file for this caption: show the book's wording, never drop it
          return (
            <figure key={key} className="fig fig--captionOnly">
              <figcaption className="fig__captionOnly">
                <span className="num">{lang === 'ar' ? 'شكل' : 'Fig.'} {b.page != null ? `· ${lang === 'ar' ? 'صفحة' : 'p.'} ${b.page}` : ''}</span>
                <p>{text}</p>
              </figcaption>
            </figure>
          );
        }

        if (t === 'table-caption') return (
          <p key={key} className="prose__caption" data-i={i}>{text}</p>
        );

        if (t === 'divider') return <hr key={key} className="prose__divider" />;

        if (b.type === 'table') {
          const rows: string[][] = b.rows ?? [];
          if (!rows.length) return null;
          const ncols = b.ncols || Math.max(...rows.map((r: string[]) => r.length));
          const capped: string[][] = rows.slice(0, 120);
          return (
            <figure key={key} className="tbl" data-i={i}>
              {Boolean(b.header) && (
                <figcaption className="tbl__cap">{(b.header as string[]).filter(Boolean).join(' · ')}</figcaption>
              )}
              <div className="tbl__scroll" tabIndex={0} role="region" aria-label={text || 'table'}>
                <table>
                  {b.header != null && b.header.some(Boolean) && (
                    <thead>
                      <tr>{b.header!.map((h: string, j: number) => <th key={j} scope="col">{h}</th>)}</tr>
                    </thead>
                  )}
                  <tbody>
                    {capped.map((r: string[], ri: number) => (
                      <tr key={ri}>
                        {Array.from({ length: ncols }, (_: unknown, ci: number) => (
                          <td key={ci}>{r[ci] ?? ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > capped.length && (
                <p className="tbl__more num">
                  {lang === 'ar'
                    ? `عرضنا ${formatNumber(capped.length, lang)} صفًا من ${formatNumber(rows.length, lang)}`
                    : `${capped.length} lignes affichées sur ${rows.length}`}
                </p>
              )}
            </figure>
          );
        }

        // unknown block type: still print the text so nothing is lost
        return text ? <p key={key} className="prose__p">{text}</p> : null;
      })}
    </>
  );
}

export function FigureBlock({ fig, lang }: { fig: Figure; lang: Lang }) {
  return (
    <figure className="fig">
      <div className="fig__frame">
        <img src={assetUrl(`figures/${fig.file}`)} alt="" loading="lazy" width={fig.w} height={fig.h}
          decoding="async" />
      </div>
      <figcaption className="fig__cap">
        <span className="num">{lang === 'ar' ? 'صفحة' : 'p.'} {fig.page}</span>
        <span className="fig__dpi num">{fig.w}×{fig.h} · 300 DPI</span>
      </figcaption>
    </figure>
  );
}
