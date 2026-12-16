ALTER TABLE public.subjects ADD COLUMN registered_class_ids uuid[] NOT NULL DEFAULT '{}', ADD COLUMN syllabus_metadata jsonb NOT NULL DEFAULT '{}';
ALTER TABLE public.content_items ADD COLUMN document_data jsonb NOT NULL DEFAULT '{}', ADD COLUMN language text NOT NULL DEFAULT 'en';
UPDATE public.subjects s SET registered_class_ids = ARRAY(SELECT c.id FROM public.classes c WHERE c.level = ANY(CASE WHEN lower(s.name) IN ('science and technology','social studies','civic and moral education','vocational skills','hisabati') THEN ARRAY['Primary'] WHEN lower(s.name) = 'mathematics' THEN ARRAY['Primary','O-Level'] WHEN lower(s.name) IN ('kiswahili','english language') THEN ARRAY['Primary','O-Level','A-Level'] WHEN lower(s.name) IN ('advanced mathematics','basic applied mathematics','economics','accountancy','general studies') THEN ARRAY['A-Level'] WHEN lower(s.name) IN ('basic mathematics','civics','book keeping') THEN ARRAY['O-Level'] ELSE ARRAY['O-Level','A-Level'] END) OR EXISTS (SELECT 1 FROM public.content_items i WHERE i.subject_id=s.id AND i.class_id=c.id) ORDER BY c.rank);
CREATE OR REPLACE FUNCTION public.publish_subject_workbook(p_subject uuid, p_payload jsonb) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE cl jsonb; r jsonb; cid uuid; ppw integer; pm integer; n integer := 0; registered uuid[];
BEGIN
IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Only administrators can publish workbooks'; END IF;
SELECT registered_class_ids INTO registered FROM public.subjects WHERE id=p_subject FOR UPDATE;
IF registered IS NULL THEN RAISE EXCEPTION 'Subject not found'; END IF;
IF jsonb_typeof(p_payload->'classes') <> 'array' OR jsonb_array_length(p_payload->'classes')=0 THEN RAISE EXCEPTION 'No filled classes'; END IF;
FOR cl IN SELECT value FROM jsonb_array_elements(p_payload->'classes') LOOP
cid := (cl->>'class_id')::uuid; ppw := (cl->>'periods_per_week')::integer; pm := (cl->>'period_minutes')::integer;
IF NOT cid=ANY(registered) THEN RAISE EXCEPTION 'Class is not registered for this subject'; END IF;
IF ppw < 1 OR ppw > 40 OR pm < 1 OR pm > 120 THEN RAISE EXCEPTION 'Invalid period configuration'; END IF;
IF cl->>'language' NOT IN ('en','sw') THEN RAISE EXCEPTION 'Invalid document language'; END IF;
IF jsonb_typeof(cl->'rows') <> 'array' OR jsonb_array_length(cl->'rows')=0 THEN RAISE EXCEPTION 'Empty class worksheet'; END IF;
DELETE FROM public.content_items WHERE subject_id=p_subject AND class_id=cid;
DELETE FROM public.period_configs WHERE subject_id=p_subject AND class_id=cid;
INSERT INTO public.period_configs(subject_id,class_id,periods_per_week,period_minutes) VALUES(p_subject,cid,ppw,pm);
FOR r IN SELECT value FROM jsonb_array_elements(cl->'rows') LOOP
IF coalesce(r->>'main_activity','')='' OR coalesce(r->>'main_competence','')='' OR (r->>'periods')::integer < 1 THEN RAISE EXCEPTION 'Invalid curriculum row'; END IF;
INSERT INTO public.content_items(subject_id,class_id,sequence_order,main_competence,specific_competence,main_activity,specific_activities,periods,reference,methods,resources,assessment,document_data,language)
VALUES(p_subject,cid,(r->>'sequence_order')::integer,r->>'main_competence',coalesce(r->>'specific_competence',''),r->>'main_activity',ARRAY(SELECT jsonb_array_elements_text(r->'specific_activities')),(r->>'periods')::integer,coalesce(r->>'reference',''),coalesce(r->>'methods',''),coalesce(r->>'resources',''),coalesce(r->>'assessment',''),coalesce(r->'document_data','{}'),cl->>'language');
n := n+1;
END LOOP;
END LOOP;
UPDATE public.subjects SET syllabus_metadata=coalesce(p_payload->'metadata','{}') WHERE id=p_subject;
INSERT INTO public.audit_logs(actor_id,action,entity,details) VALUES(auth.uid(),'content.workbook.publish','content_items',jsonb_build_object('subject',p_subject,'rows',n,'classes',jsonb_array_length(p_payload->'classes')));
RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.publish_subject_workbook(uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_subject_workbook(uuid,jsonb) TO authenticated;
