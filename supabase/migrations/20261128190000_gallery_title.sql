-- Owner's correction: the gallery project is titled "Fereastră de colț".
update public.gallery_projects
   set title_ro = 'Fereastră de colț', title_ru = 'Угловое окно'
 where image = 'fereastra-colt' and title_ro = 'Fereastră de colț verde';

-- The catalogue page now lists names only, so its introduction is shorter.
update public.site_documents
   set data = jsonb_set(jsonb_set(data,
         '{ro,catalog_intro}', to_jsonb('Toate serviciile, pe categorii. Alege unul ca să vezi ce presupune lucrarea.'::text)),
         '{ru,catalog_intro}', to_jsonb('Все услуги по категориям. Выберите услугу, чтобы узнать, что входит в работу.'::text))
 where key = 'ui';

-- Nothing has been edited in the admin panel yet, so the public snapshot can simply be rebuilt.
update public.published_site
   set snapshot = public.build_snapshot(), published_at = now()
 where id = 1 and version_id is null;
