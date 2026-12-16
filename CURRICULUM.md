# Tanzania Mainland subject catalog

Open **Admin → Subjects** and select a class. Use the group menu to see its core subjects, electives, occupations or earlier titles. To restore a subject after switching it off, choose **Include unregistered subjects**. Select **All classes** for the entire registration table.

Teachers can start with a class or with a subject. After selecting a class, **Ready** indicates that the site has some published material. Review its coverage in **Admin → Content** before using it for teaching. The starter workbooks contain examples, and a registration alone does not create a scheme of work or lesson plan.

## How to read the counts

The initial catalog has 151 distinct entries and 627 class assignments. Some entries are competencies, language variants, occupations or subjects taught under an earlier curriculum. A teacher selects the options that apply to the school, programme and cohort.

| Class | Available entries per class | How they are grouped |
| --- | ---: | --- |
| Standards I and II | 13 | 6 competencies for Kiswahili-medium schools and 7 for English-medium schools |
| Standards III, IV and V | 11 | 7 core subjects, religious education and 3 language choices |
| Standard VI | 15 | 11 revised entries and 4 earlier titles for transition classes |
| Standard VII | 7 | Earlier primary curriculum, with Maarifa ya Jamii and Stadi za Kazi available separately |
| Forms I and II | 114 | 6 core and 18 elective general subjects, 11 vocational subjects and 79 occupation options |
| Forms III and IV | 122 | 6 core and 21 elective general subjects, 11 vocational subjects, 79 occupations and 5 earlier titles |
| Forms V and VI | 37 | 27 combination subjects, 3 supporting subjects and 7 earlier or examination titles |

- **Primary.** The revised curriculum covers Standards I–VI. Self-study and library time are timetable activities. The three additional languages are alternatives. The app keeps the Kiswahili names for the main upper-primary subjects and supports searches using English equivalents.
- **Ordinary secondary.** Additional Mathematics, Literature in English and Fasihi ya Kiswahili begin in Form III in the general stream. The four compulsory vocational subjects are Mathematics, Business Studies, English Language and Historia ya Tanzania na Maadili. Choose the supporting subjects for the occupation being taught. The 79 occupations are programme choices across 15 fields. Schools determine which programmes and modules are offered in each year.
- **Advanced secondary.** Choose the school's approved combination. The Forms V–VI list uses published combination data and references to examination subjects. The full official TIE advanced curriculum could not be checked. These entries and the transition options need school confirmation, particularly where titles have changed.
- **Transition.** The earlier subjects in Standard VI and Forms III–VI are retained as options for overlapping cohorts. They do not set a national transition date or prescribe a particular examination year. Standard VII uses the older structure.
- **Timings.** The import supplies 172 class-specific settings from the primary and ordinary general education tables. A period lasts 30 minutes in Standards I–II and 40 minutes for the other mapped subjects. Verify all school-specific schedules, including advanced subjects and vocational modules, with your timetable. Where no period setting exists, the document form uses its existing fallback of 4 periods of 40 minutes. Enter actual weekly periods on the workbook's START.HERE sheet.
- **Codes.** Short codes are local catalog identifiers. Use the examination authority's current codes for exam registration.

## References and scope

The curriculum tables were read from public copies of the TIE publications. The additional data sources below are secondary references. Direct access to the official websites was unavailable during this review.

1. Tanzania Institute of Education, [Mtaala wa Elimu ya Msingi Darasa la I–VI](https://github.com/Bijengwa/Musabe/blob/c47b79eccde55fb167ad4449eaf4d553f72e03f6/docs/curriculum/01-Primary/00%20Mtaala%20wa%20Elimu%20ya%20Msingi%20Darasa%20I-VI%202023%20%28Kiswahili%29.pdf), 2023, ISBN 978-9987-09-736-4. Tables 1, 2, 5 and 6 cover the competencies, subjects and weekly periods.
2. Tanzania Institute of Education, [Curriculum for Primary Education, English-medium table transcription](https://github.com/dalaliapptz-learnTz/LearnTZ/blob/main/data/curriculum/tz_extracted/en-1724244732-Curriculum%20for%20Primary%20Education.json), Tables 5 and 6, printed page 18.
3. Tanzania Institute of Education, [Curriculum for Ordinary Secondary Education Form I–IV](https://github.com/Bijengwa/Musabe/blob/c47b79eccde55fb167ad4449eaf4d553f72e03f6/docs/curriculum/02-Secondary/00%20Curriculum%20for%20Secondary%20Education%20Form%20I-IV%20%28corrected%202026%29.pdf), 2023, ISBN 978-9987-09-856-9. Section 1.2 and Tables 1–3, 6–8 cover the streams, occupations, subject choice and period allocations.
4. [Public transcription of the 2025 PMO-RALG secondary school combinations](https://github.com/shabanihamidu19-cell/skonga-backend-v2/blob/575291c2b07b7ade898918d42dfe87847d2e8d20/data/tahasusi-combinations.json) and [additional school subject listings](https://github.com/galaonlinehub/gala_be/blob/03b605eefaf07fd9d4847ae478a1d4ad35d7eb9e/database/json/k12.json) for Forms V–VI.
5. [Secondary review of NECTA formats and exam timetables](https://github.com/dolese/examsgenerator/blob/a585b06a5e5605c4fc44bed17511cd3e333ad164/docs/revised-curriculum-2023-subjects.md) for earlier titles and transition classes. Where summaries disagreed with the TIE period tables, the tables were used.

## Installation

The local preview runs migration 0008 once after the original sample data. It keeps previous subject IDs and documents. The two Standard I numeracy examples are also made available under **Kuhesabu**. **Hisabati** starts in Standard III. Later changes made by the administrator survive restarts. A hosted deployment uses the SQL migrations without the local examples.

The class data and display groups live in `src/lib/curriculum.ts`. The SQL was generated by `local/generate-curriculum.mjs`. For changes after installation, use the administration page or a new numbered migration.
