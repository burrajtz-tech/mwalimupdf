
create type public.app_role as enum ('admin','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone_number text, school_name text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null, unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admins manage roles" on public.user_roles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.document_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name_en text not null, name_sw text not null,
  description_en text, description_sw text,
  layout text not null default 'generic', -- scheme_of_work | lesson_plan | logbook | generic
  orientation text not null default 'landscape',
  base_price_tzs integer not null default 2000,
  requires_calendar boolean not null default true,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table public.subjects (id uuid primary key default gen_random_uuid(), name text unique not null, code text);
create table public.classes (id uuid primary key default gen_random_uuid(), name text unique not null, level text not null default 'O-Level', rank integer not null);
create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  sequence_order integer not null default 0,
  main_competence text not null default '', specific_competence text not null default '',
  main_activity text not null default '', specific_activities text[] not null default '{}',
  periods integer not null default 4,
  reference text not null default '', methods text not null default '', resources text not null default '', assessment text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.content_items (subject_id, class_id, sequence_order);
create table public.calendar_terms (
  id uuid primary key default gen_random_uuid(),
  year integer not null, name text not null,
  period_type text not null default 'teaching', -- teaching | break | holiday | examination
  start_date date not null, end_date date not null
);
create table public.period_configs (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  periods_per_week integer not null default 4,
  period_minutes integer not null default 40,
  unique (subject_id, class_id)
);

do $$ declare t text; begin
  foreach t in array array['document_categories','subjects','classes','content_items','calendar_terms','period_configs'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admins write" on public.%I for all to authenticated using (public.has_role(auth.uid(),''admin'')) with check (public.has_role(auth.uid(),''admin''))', t);
  end loop;
end $$;
create policy "public read" on public.document_categories for select to anon, authenticated using (is_active or public.has_role(auth.uid(),'admin'));
create policy "public read" on public.subjects for select to anon, authenticated using (true);
create policy "public read" on public.classes for select to anon, authenticated using (true);
create policy "public read" on public.content_items for select to anon, authenticated using (is_published or public.has_role(auth.uid(),'admin'));
create policy "public read" on public.calendar_terms for select to anon, authenticated using (true);
create policy "public read" on public.period_configs for select to anon, authenticated using (true);

create table public.document_orders (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  recovery_token text not null,
  user_id uuid,
  category_id uuid not null references public.document_categories(id),
  subject_id uuid not null references public.subjects(id),
  class_id uuid not null references public.classes(id),
  year integer not null,
  teacher_name text not null, school_name text not null,
  phone_number text not null, email text,
  arrangement uuid[] not null default '{}',
  amount_tzs integer not null,
  provider text,
  status text not null default 'pending', -- pending | paid | exempt | failed
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
grant select on public.document_orders to authenticated;
grant update on public.document_orders to authenticated;
grant all on public.document_orders to service_role;
alter table public.document_orders enable row level security;
create policy "own or admin read" on public.document_orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin update" on public.document_orders for update to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid, action text not null, entity text, details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
grant select, insert on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "admin read" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin insert" on public.audit_logs for insert to authenticated with check (public.has_role(auth.uid(),'admin') and actor_id = auth.uid());

insert into public.document_categories (slug,name_en,name_sw,description_en,description_sw,layout,orientation,sort_order) values
('scheme-of-work','Scheme of Work','Andalio la Kazi','Full-year PO-RALG scheme with the 12-column table.','Andalio la mwaka mzima kwa mpangilio wa TAMISEMI.','scheme_of_work','landscape',1),
('lesson-plan','Lesson Plan','Andalio la Somo','Every lesson of the year with attendance and teaching stages.','Kila somo la mwaka pamoja na mahudhurio na hatua za ufundishaji.','lesson_plan','portrait',2),
('logbook','Logbook','Daftari la Somo','Subject logbook with teacher, H.O.D. and H.O.S. columns.','Daftari la somo lenye sahihi za mwalimu, Mkuu wa Idara na Mkuu wa Shule.','logbook','landscape',3);
insert into public.subjects (name,code) values ('Physics','PHY'),('Geography','GEO'),('Mathematics','B/MATH');
insert into public.classes (name,level,rank) values ('Form One','O-Level',1),('Form Two','O-Level',2),('Form Three','O-Level',3),('Form Four','O-Level',4),('Form Five','A-Level',5),('Form Six','A-Level',6);
insert into public.calendar_terms (year,name,period_type,start_date,end_date) values
(2026,'Term 1','teaching','2026-01-12','2026-03-27'),
(2026,'Mid-Term Break','break','2026-03-28','2026-04-12'),
(2026,'Term 1 (cont.)','teaching','2026-04-13','2026-06-05'),
(2026,'Long Vacation','holiday','2026-06-06','2026-07-05'),
(2026,'Term 2','teaching','2026-07-06','2026-09-11'),
(2026,'Mid-Term Break','break','2026-09-12','2026-09-27'),
(2026,'Term 2 (cont.)','teaching','2026-09-28','2026-12-04');
insert into public.period_configs (subject_id,class_id,periods_per_week)
select s.id, c.id, case when s.name='Physics' and c.rank>=5 then 7 else 4 end from public.subjects s, public.classes c;

insert into public.content_items (subject_id,class_id,sequence_order,main_competence,specific_competence,main_activity,specific_activities,periods,reference,methods,resources,assessment)
select s.id,c.id,v.o,v.mc,v.sc,v.ma,v.sa,v.p,v.r,'Brainstorming, group discussion, demonstration','Charts, models, textbooks, globe','Oral questions, written exercises, observation'
from public.subjects s, public.classes c, (values
 (1,'1.0 Demonstrate mastery of the structure of the Earth','1.1 Demonstrate an understanding of the origin and structure of the Earth and earth systems','(a) Describe the internal structure of the Earth (crust, mantle, core)',array['Brainstorm and discuss internal earth structure','Draw and label the layers of the Earth'],12,'T.I.E (2023) Geography Form Two Students Book'),
 (2,'1.0 Demonstrate mastery of the structure of the Earth','1.1 Demonstrate an understanding of the origin and structure of the Earth and earth systems','(b) Explain the formation of rocks',array['Classify igneous, sedimentary and metamorphic rocks','Collect local rock samples'],16,'T.I.E (2023) Geography Form Two Students Book'),
 (3,'2.0 Demonstrate mastery of physical processes','2.1 Analyse internal land-forming processes','(a) Explain earth movements and their effects',array['Discuss folding and faulting','Model fold mountains with clay'],20,'T.I.E (2023) Geography Form Two Students Book'),
 (4,'2.0 Demonstrate mastery of physical processes','2.2 Analyse external land-forming processes','(a) Explain weathering and mass wasting',array['Observe weathering around the school','Discuss types of mass wasting'],20,'T.I.E (2023) Geography Form Two Students Book'),
 (5,'3.0 Demonstrate mastery of map work','3.1 Interpret topographical maps','(a) Read and interpret relief on maps',array['Identify contours and spot heights','Draw cross-sections'],24,'T.I.E (2023) Geography Form Two Students Book')
) as v(o,mc,sc,ma,sa,p,r) where s.name='Geography' and c.name='Form Two';

insert into public.content_items (subject_id,class_id,sequence_order,main_competence,specific_competence,main_activity,specific_activities,periods,reference,methods,resources,assessment)
select s.id,c.id,v.o,'Demonstrate mastery of concepts, theories and principles in Physics','Demonstrate an advanced understanding of the concepts, theories and principles in Physics',v.ma,v.sa,v.p,'T.I.E (2025) Advanced Level Physics Book One','Demonstration, guided discovery, experiments','Laboratory apparatus, charts, simulations','Practical tasks, quizzes, written tests'
from public.subjects s, public.classes c, (values
 (1,'Explain the fundamental principles of measurement (dimensional analysis, precision, accuracy and uncertainties)',array['Dimensional analysis principles','Measurement precision concepts','Measurement accuracy concepts','Uncertainties in measurement'],28),
 (2,'Describe the basic tenets of mechanics and two dimensional motion',array['Projectile motion characteristics','Circular motion principles','Rotational motion basics','Gravitation laws and effects','Fluid mechanics fundamentals'],56),
 (3,'Describe the thermal properties of materials',array['Principles of heat transfer','Kinetic theory of solids, liquids and gases','Thermodynamics','Thermal radiation'],42),
 (4,'Explain principles of current electricity',array['Direct current circuits','Alternating current','Electrical networks'],42)
) as v(o,ma,sa,p) where s.name='Physics' and c.name='Form Five';
