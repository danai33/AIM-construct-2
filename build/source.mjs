// Where content comes from.
// Phase 3: the JSON seed in ./content. Phase 4 adds the published snapshot from Supabase.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
// Display order of the categories (A to E).
const ORDER = ['montare', 'inlocuire', 'reparatii', 'lemn', 'finisaje'];

export async function loadContent(root, env, warn) {
  const c = path.join(root, 'content');
  const [site, ui, gallery, legal] = await Promise.all(['site', 'ui', 'gallery', 'legal'].map((n) => json(path.join(c, `${n}.json`))));
  const files = (await readdir(path.join(c, 'services'))).filter((f) => f.endsWith('.json'));
  const categories = await Promise.all(files.map((f) => json(path.join(c, 'services', f))));
  categories.sort((a, b) => ORDER.indexOf(a.category.id) - ORDER.indexOf(b.category.id));
  // Reviews are never seeded: only approved reviews from the database are shown.
  return { site, ui, gallery, legal, categories, reviews: [], source: 'content/ (seed)' };
}
