-- Replace with your actual email address and run in Supabase SQL Editor
insert into public.profiles (id, email, full_name, role)
select id, email, coalesce(raw_user_meta_data->>'full_name', email), 'admin'
from auth.users
where email = 'balaji71120072029@gmail.com'
on conflict (id) do update set role = 'admin';
