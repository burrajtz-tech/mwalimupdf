-- Only the local starter workbook used the label Hisabati for Standard I.
-- Keep original rows for existing documents and copy just those examples to Kuhesabu.
create temporary table numeracy_sample as
select h.id as old_id, k.id as new_id, c.id as grade_id
from public.subjects h, public.subjects k, public.classes c
where h.name='Hisabati' and k.name='Kuhesabu' and c.name='Darasa la Kwanza'
  and (select count(*) from public.content_items i where i.subject_id=h.id and i.class_id=c.id)=2
  and (select count(*) from public.content_items i where i.subject_id=h.id and i.class_id=c.id
    and i.reference='Mfano wa shughuli ya darasani' and i.main_activity in ('Kuhesabu vitu darasani','Kupanga vitu katika makundi'))=2
  and not exists (select from public.content_items i where i.subject_id=k.id and i.class_id=c.id);
insert into public.content_items(subject_id,class_id,sequence_order,main_competence,specific_competence,
  main_activity,specific_activities,periods,reference,methods,resources,assessment,language,document_data,is_published)
select n.new_id,i.class_id,i.sequence_order,i.main_competence,i.specific_competence,i.main_activity,
  i.specific_activities,i.periods,i.reference,i.methods,i.resources,i.assessment,i.language,i.document_data,i.is_published
from public.content_items i join numeracy_sample n on i.subject_id=n.old_id and i.class_id=n.grade_id;
update public.subjects s set registered_class_ids=array_remove(s.registered_class_ids,n.grade_id)
from numeracy_sample n where s.id=n.old_id;
drop table numeracy_sample;
