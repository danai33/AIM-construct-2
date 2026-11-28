# Brief: service page content for AIM Construct

AIM Construct is a small company in the Republic of Moldova that installs, replaces
and repairs windows and doors, and does related carpentry and finishing work.
You write the initial, owner-editable content for the individual service pages of
ONE category, in Romanian and Russian, as a single JSON file.

## Output

Write exactly one file: `/home/user/aim-construct/content/services/<category id>.json`
Do not create or modify any other file. Validate it at the end with
`node -e "JSON.parse(require('fs').readFileSync('<path>','utf8'))"`.

## Shape

```json
{
  "category": {
    "id": "<category id given to you>",
    "slug": { "ro": "montare-si-instalare", "ru": "montazh-i-ustanovka" },
    "name": { "ro": "Montare și instalare", "ru": "Монтаж и установка" },
    "intro": { "ro": "One or two sentences.", "ru": "..." }
  },
  "services": [
    {
      "id": "montare-ferestre-pvc",
      "slug": { "ro": "montare-ferestre-pvc", "ru": "montazh-okon-pvh" },
      "name": { "ro": "Montare ferestre PVC", "ru": "Монтаж окон ПВХ" },
      "keywords": { "ro": ["termopan", "geam pvc", "..."], "ru": ["пластиковые окна", "..."] },
      "summary": { "ro": "One sentence, max 150 characters.", "ru": "..." },
      "intro": { "ro": "2-3 sentences.", "ru": "..." },
      "what": { "ro": "One paragraph, 3-5 sentences: what the job involves.", "ru": "..." },
      "included": { "ro": ["4-6 short items"], "ru": ["..."] },
      "materials": { "ro": ["3-5 short items"], "ru": ["..."] },
      "steps": {
        "ro": [ { "title": "Short title", "text": "One or two sentences." } ],
        "ru": [ { "title": "...", "text": "..." } ]
      },
      "benefits": { "ro": ["3-4 items, one sentence each"], "ru": ["..."] }
    }
  ]
}
```

- Keep the services in the order given, one object per service, none merged or dropped.
- `id` = the Romanian slug. Slugs: lowercase ASCII, hyphens, no diacritics. Russian
  slugs are Latin transliterations of the Russian name (e.g. `zamena-uplotniteley`).
  Slugs must be unique within the file and specific enough to be unique site-wide
  (always include the object: `reglare-ferestre`, not `reglare`).
- `name.ro` must be exactly the name given to you. `name.ru` is the natural Russian
  trade term a customer in Moldova would type.
- `keywords`: 5-8 per language, words and synonyms a customer would search for
  (include colloquial ones like "termopan", "стеклопакет"), no repetition of the name itself.
- `steps`: 4-6 steps, in the real order the work is done.

## Rules that matter most

1. Invent nothing about the company: no years of experience, client counts, prices,
   durations, warranties, guarantees, certifications, brands, "certified team", "best".
2. Invent no technical specifications: no U-values, profile chamber counts, glass
   thicknesses, brand names, standards numbers, exact dimensions or drying times.
   Describe the work generically and truthfully, the way a competent tradesperson
   would explain it to a homeowner. "Materials and elements" lists the kinds of
   things used (e.g. "spumă poliuretanică de montaj", "bandă de etanșare",
   "dibluri și șuruburi de fixare"), never products.
3. Benefits must be plain consequences of the work being done properly
   ("fereastra se închide ușor și etanș"), not marketing promises or numbers.
4. Romanian: correct diacritics (ă â î ș ț), natural Moldovan/Romanian trade usage.
   Russian: natural, idiomatic trade Russian written directly, not a word-for-word
   translation of the Romanian; same facts in both languages.
5. Style: plain, concrete, second person or impersonal, sentence case, short sentences.
   No exclamation marks, no rhetorical questions, no em dashes, no filler such as
   "soluții de calitate", "echipa noastră de profesioniști", "la cele mai înalte standarde".
   Do not repeat the same sentences across services; each page must read as written
   for that job.
6. Each service must differ in substance from its neighbours (e.g. "Montare ferestre
   PVC" vs "Montare ferestre din aluminiu" should reflect real differences in how
   the work is done, stated generically).

Reply with only: the file path, the number of services written, and any service
where you were unsure about a trade term in Russian.
