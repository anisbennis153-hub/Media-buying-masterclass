/**
 * Splits the single 3.7 MB content payload into:
 *   public/content/index.json            — parts, chapters and lesson metadata (no bodies), front matter
 *   public/content/lessons/<lesson>.json — one file per lesson, both editions side by side
 * The reader only downloads the lesson it is showing; the curriculum, dashboard,
 * search and home page all work from the light index.
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'public/content/content.json';
const OUT_INDEX = 'public/content/index.json';
const LESSON_DIR = 'public/content/lessons';

const content = JSON.parse(fs.readFileSync(SRC, 'utf8'));

fs.rmSync(LESSON_DIR, { recursive: true, force: true });
fs.mkdirSync(LESSON_DIR, { recursive: true });

const index = {};
const search = {};
let files = 0;
let bytes = 0;

for (const lang of Object.keys(content)) {
  const ed = content[lang];
  const chapters = ed.chapters.map(ch => ({
    ...ch,
    // a figure that spans two lessons is stored twice: count it once
    figureCount: new Set(ch.lessons.flatMap(l => l.figures.map(f => f.id))).size,
    figures: ch.figureIds ?? [...new Set(ch.lessons.flatMap(l => l.figures.map(f => f.id)))],
    lessons: ch.lessons.map(({ blocks, figures, orphanFigures, ...meta }) => {
      void blocks; void figures; void orphanFigures;
      return meta;
    }),
  }));

  // full-text index, fetched only when the search overlay is opened
  search[lang] = ed.chapters.flatMap(ch => ch.lessons.map(l => [
    l.id, ch.id, l.title,
    l.blocks.map(b => (b.type === 'table'
      ? `${(b.header ?? []).join(' ')} ${b.rows.flat().join(' ')}`
      : b.text)).join(' \n '),
  ]));

  index[lang] = {
    parts: ed.parts,
    chapters,
    front: ed.front,
    n_pages: ed.n_pages,
    levels: ed.levels ?? null,
  };

  for (const ch of ed.chapters) {
    for (const lesson of ch.lessons) {
      const file = path.join(LESSON_DIR, `${lesson.id}.json`);
      const existing = fs.existsSync(file)
        ? JSON.parse(fs.readFileSync(file, 'utf8'))
        : {};
      existing[lang] = {
        chapterId: ch.id,
        blocks: lesson.blocks,
        figures: lesson.figures,
        orphanFigures: lesson.orphanFigures ?? [],
      };
      const body = JSON.stringify(existing);
      fs.writeFileSync(file, body);
      bytes += body.length;
      files++;
    }
  }
}

fs.writeFileSync(OUT_INDEX, JSON.stringify(index));
fs.writeFileSync('public/content/search.json', JSON.stringify(search));
const sz = fs.statSync(OUT_INDEX).size;
const ssz = fs.statSync('public/content/search.json').size;
console.log(`index.json ${(sz / 1024).toFixed(0)} KB · search.json ${(ssz / 1024 / 1024).toFixed(1)} MB · ${files} lesson files (${(bytes / 1024 / 1024).toFixed(1)} MB total)`);
