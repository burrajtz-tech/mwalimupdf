-- Local examples only. The original project ships Geography II and Physics V.
-- Also read its workbook fixture, which has one teaching week each for Forms I-IV.
create temporary table sample_workbook as
select * from jsonb_to_recordset(__PHYSICS__::jsonb) as x(
  class_id text, periods_per_week integer, period_minutes integer, language text, rows jsonb
);

update public.period_configs p set periods_per_week = w.periods_per_week, period_minutes = w.period_minutes
from public.subjects s, public.classes c, sample_workbook w
where p.subject_id=s.id and s.name='Physics' and p.class_id=c.id and c.name=w.class_id;

insert into public.content_items (subject_id, class_id, sequence_order, main_competence, specific_competence,
  main_activity, specific_activities, periods, reference, methods, resources, assessment, document_data, language)
select s.id,c.id,r.sequence_order,r.main_competence,r.specific_competence,r.main_activity,r.specific_activities,
  r.periods,r.reference,r.methods,r.resources,r.assessment,r.document_data,w.language
from public.subjects s, public.classes c, sample_workbook w, lateral jsonb_to_recordset(w.rows) as r(
  sequence_order integer,main_competence text,specific_competence text,main_activity text,specific_activities text[],
  periods integer,reference text,methods text,resources text,assessment text,document_data jsonb)
where s.name='Physics' and c.name=w.class_id;
drop table sample_workbook;

-- A short, illustrative set of classroom activities for otherwise empty selections.
insert into public.classes(name,level,rank)
select 'Darasa la ' || label, 'Primary', ord - 7
from unnest(array['Kwanza','Pili','Tatu','Nne','Tano','Sita','Saba']) with ordinality as t(label,ord);

insert into public.subjects (name,code) values ('Hisabati','HIS');
insert into public.content_items(subject_id,class_id,sequence_order,main_competence,specific_competence,main_activity,
specific_activities,periods,reference,methods,resources,assessment,language)
select s.id,c.id,v.n,v.mc,v.sc,v.ma,v.sa,4,v.ref,v.methods,v.tools,v.assess,v.lang
from public.subjects s, public.classes c, (values
('Hisabati','Darasa la Kwanza',1,'Kutumia namba','Kuhesabu vitu hadi kumi','Kuhesabu vitu darasani',
  array['Kuhesabu vijiti kimoja hadi kumi','Kulinganisha idadi ya vijiti na tarakimu'],'Mfano wa shughuli ya darasani','Onesho na mazoezi','Vijiti na kadi za namba','Kuhesabu vitu kwa usahihi','sw'),
('Hisabati','Darasa la Kwanza',2,'Kutumia namba','Kulinganisha idadi','Kupanga vitu katika makundi',
  array['Kutengeneza makundi mawili ya mawe','Kutaja kundi lenye mawe mengi zaidi'],'Mfano wa shughuli ya darasani','Kazi za vikundi','Mawe madogo','Kulinganisha makundi mawili','sw'),
('Mathematics','Form One',1,'Apply number concepts','Interpret whole numbers','Explore place value',
  array['Read numbers from a market price list','Write prices in expanded form'],'Sample class exercise','Pair work','Price cards, place value chart','Explain the value of a selected digit','en'),
('Mathematics','Form One',2,'Apply number concepts','Use factors and multiples','Identify common factors',
  array['Arrange counters into equal groups','List common factors of two numbers'],'Sample class exercise','Guided practice','Counters, squared paper','Compare factor lists in pairs','en'),
('Geography','Form One',1,'Interpret the local environment','Identify features of a landscape','Observe the area around the school',
  array['Distinguish natural and human features','Draw a labelled sketch of the school grounds'],'Sample field exercise','Field observation','Pencils, sketch pads','Identify three features on a sketch','en'),
('Geography','Form One',2,'Interpret the local environment','Use cardinal directions','Locate features on a sketch map',
  array['Mark north on the sketch','Describe the location of the school gate relative to the classroom'],'Sample field exercise','Paired map reading','Compass, sketch map','Give directions to a partner','en')
) as v(subject,klass,n,mc,sc,ma,sa,ref,methods,tools,assess,lang)
where s.name=v.subject and c.name=v.klass;

-- Expose only examples with usable content in the initial preview.
update public.subjects s set registered_class_ids=array(
  select distinct i.class_id from public.content_items i where i.subject_id=s.id and i.is_published);

-- Extend the sample school year through June for the A-Level example.
insert into public.calendar_terms(year,name,period_type,start_date,end_date)
select 2027,name,period_type,start_date+364,end_date+364 from public.calendar_terms
where year=2026 and end_date < '2026-07-01';
