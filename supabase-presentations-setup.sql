-- CircleSpy public presentations library
-- Run this in Supabase Dashboard > SQL Editor.
-- Then create a PUBLIC Storage bucket named: presentations

create table if not exists public.presentations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text,
  file_path text not null,
  created_at timestamptz not null default now()
);

alter table public.presentations enable row level security;

drop policy if exists "Anyone can view published presentations" on public.presentations;
create policy "Anyone can view published presentations"
on public.presentations for select
to anon, authenticated
using (true);

-- Storage: allow anyone to read files in the presentations bucket.
-- No public upload, update or delete policy is created.
drop policy if exists "Anyone can view presentation files" on storage.objects;
create policy "Anyone can view presentation files"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'presentations');

-- Upload files from Supabase Dashboard > Storage > presentations.
-- Then add a row to public.presentations with the exact file_path.
-- Example:
-- insert into public.presentations (title, description, category, file_path)
-- values ('Company Overview', 'An introduction to CircleSpy.', 'Company', 'company-overview.pdf');
