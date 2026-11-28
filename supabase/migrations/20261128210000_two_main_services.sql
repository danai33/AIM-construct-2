-- Owner's change: the home page shows two service panels, without "Instalare geamuri și uși".
update public.site_documents
   set data = jsonb_set(data, '{main_services}',
         (select coalesce(jsonb_agg(x), '[]'::jsonb)
            from jsonb_array_elements(data -> 'main_services') x
           where x ->> 'category' <> 'montare'))
 where key = 'site';

update public.site_documents
   set data = jsonb_set(jsonb_set(data,
         '{ro,services_intro}', to_jsonb('Alege ce ai nevoie sau caută direct după denumire.'::text)),
         '{ru,services_intro}', to_jsonb('Выберите нужное или найдите услугу по названию.'::text))
 where key = 'ui';

-- Nothing has been edited in the admin panel yet, so the public snapshot can simply be rebuilt.
update public.published_site
   set snapshot = public.build_snapshot(), published_at = now()
 where id = 1 and version_id is null;
