// Where content comes from.
//   - With SUPABASE_URL and SUPABASE_ANON_KEY set: the published snapshot and the
//     approved reviews, read through the public API (anon key, row-level security).
//   - Otherwise, or if that read fails: the JSON seed in ./content.
// Set REQUIRE_REMOTE=1 to make the build fail instead of falling back.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
// Display order of the categories (A to E).
const ORDER = ['montare', 'inlocuire', 'reparatii', 'lemn', 'finisaje'];

export async function loadSeed(root) {
  const c = path.join(root, 'content');
  const [site, ui, gallery, legal] = await Promise.all(['site', 'ui', 'gallery', 'legal'].map((n) => json(path.join(c, `${n}.json`))));
  const files = (await readdir(path.join(c, 'services'))).filter((f) => f.endsWith('.json'));
  const categories = await Promise.all(files.map((f) => json(path.join(c, 'services', f))));
  categories.sort((a, b) => ORDER.indexOf(a.category.id) - ORDER.indexOf(b.category.id));
  return { site, ui, gallery, legal, categories };
}

async function api(env, pathAndQuery) {
  const r = await fetch(`${env.supabaseUrl}/rest/v1/${pathAndQuery}`, {
    headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`${pathAndQuery.split('?')[0]}: HTTP ${r.status}`);
  return r.json();
}

async function loadRemote(env, root) {
  const rows = await api(env, 'published_site?id=eq.1&select=snapshot,published_at');
  if (!rows.length) throw new Error('nothing has been published yet');
  const { snapshot, published_at } = rows[0];
  for (const k of ['site', 'ui', 'legal', 'categories', 'gallery']) if (!snapshot[k]) throw new Error(`snapshot has no "${k}"`);
  const { gallery_categories = [], ...site } = snapshot.site;
  // Only approved reviews are readable with the anon key.
  const rev = await api(env, 'reviews?status=eq.approved&select=name,rating,body,created_at&order=created_at.desc&limit=200');
  // Strings added to the site after the last publication fall back to the repository's.
  const seedUi = (await loadSeed(root)).ui;
  const ui = Object.fromEntries(Object.keys(seedUi).map((l) => [l, { ...seedUi[l], ...(snapshot.ui[l] || {}) }]));
  return {
    site,
    ui,
    legal: snapshot.legal,
    gallery: { categories: gallery_categories, projects: snapshot.gallery },
    categories: snapshot.categories,
    reviews: rev.map((r) => ({ name: r.name, rating: r.rating, text: r.body, date: r.created_at })),
    source: `Supabase (published ${published_at})`,
  };
}

export async function loadContent(root, env, warn) {
  if (env.supabaseUrl && env.supabaseAnonKey) {
    try {
      return await loadRemote(env, root);
    } catch (err) {
      if (process.env.REQUIRE_REMOTE) throw err;
      warn(`Could not read published content from Supabase (${err.message}); built from ./content instead.`);
    }
  }
  // Reviews are never seeded: only approved reviews from the database are shown.
  return { ...(await loadSeed(root)), reviews: [], source: 'content/ (seed)' };
}
