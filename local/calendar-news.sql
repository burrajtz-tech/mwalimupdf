-- Only announce imported calendars when both years already exist in this preview.
INSERT INTO public.announcements(kind, title_en, body_en, title_sw, body_sw, destination, is_published)
SELECT 'news', 'The 2027 and 2028 school calendars are now available.',
       'Choose 2027 or 2028 as your academic year when preparing a document. School breaks and public holidays are included. Dates for July to December 2028 are provisional.',
       'Kalenda za shule za 2027 na 2028 zinapatikana sasa.',
       'Chagua mwaka wa masomo wa 2027 au 2028 unapoandaa nyaraka. Likizo za shule na sikukuu za kitaifa zimezingatiwa. Tarehe za Julai hadi Desemba 2028 ni za muda.',
       'tools', true
WHERE (SELECT count(DISTINCT year) FROM public.calendar_terms WHERE year IN (2027,2028)) = 2;
