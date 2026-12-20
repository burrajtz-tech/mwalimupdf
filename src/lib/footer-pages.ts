export const groups = [
  ["MwalimuPDF", "MwalimuPDF"],
  ["Legal", "Kisheria"],
  ["Your rights", "Haki zako"],
] as const;

type Pair = [string, string];
type Page = { slug: string; group: 0 | 1 | 2; title: Pair; sections: [Pair, Pair][] };
export const pages: Page[] = [
  {
    slug: "about",
    group: 0,
    title: ["About Us", "Kuhusu sisi"],
    sections: [
      [
        ["What we do", "Tunachofanya"],
        [
          "MwalimuPDF helps Tanzanian teachers prepare schemes of work, lesson plans and logbooks. Choose a subject and class, arrange the topics and preview the document before paying.",
          "MwalimuPDF huwasaidia walimu wa Tanzania kuandaa maazimio ya kazi, maandalio ya masomo na nukuu za kazi. Chagua somo na darasa, panga mada na uhakiki hati kabla ya kulipa.",
        ],
      ],
      [
        ["Who can use it", "Watumiaji wetu"],
        [
          "An individual teacher can prepare one document or several. Schools can select subjects by class and assign teachers in one bulk order.",
          "Mwalimu anaweza kuandaa hati moja au zaidi. Shule zinaweza kuchagua masomo kwa kila darasa na kuwagawa walimu katika agizo moja.",
        ],
      ],
    ],
  },
  {
    slug: "contact",
    group: 0,
    title: ["Contact Us", "Wasiliana nasi"],
    sections: [
      [
        ["Talk to support", "Wasiliana na huduma kwa wateja"],
        [
          "Call or email using the details below. For an existing order, include its reference and a short description of the issue.",
          "Piga simu au tuma barua pepe kupitia mawasiliano hapa chini. Kwa agizo lililopo, taja namba yake na ueleze tatizo kwa ufupi.",
        ],
      ],
      [
        ["Keep your details safe", "Linda taarifa zako"],
        [
          "Never send a password, mobile money PIN, verification code or private document link. Remove personal details from screenshots.",
          "Usitume nenosiri, PIN ya fedha za simu, msimbo wa uthibitisho au kiungo binafsi cha hati. Ficha taarifa binafsi kwenye picha za skrini.",
        ],
      ],
    ],
  },
  {
    slug: "help",
    group: 0,
    title: ["Help and Support", "Msaada na huduma kwa wateja"],
    sections: [
      [
        ["Create a document", "Tengeneza hati"],
        [
          "Choose a document on the homepage, select the class and subject, then review the topic order and contact details. Check the preview for spelling and timetable errors.",
          "Chagua aina ya hati kwenye ukurasa wa mwanzo, darasa na somo. Kagua mpangilio wa mada na mawasiliano. Hakiki tahajia na ratiba kwenye mfano wa hati.",
        ],
      ],
      [
        ["Find a payment or download", "Tafuta malipo au pakua hati"],
        [
          "Use Recover purchase with the mobile number and school name you entered. If you have already paid, check the payment status before trying again. Contact support if verification remains pending.",
          "Tumia Rejesha ununuzi kwa namba ya simu na jina la shule ulizoweka. Ikiwa umelipa, kagua hali ya malipo kabla ya kujaribu tena. Wasiliana nasi ikiwa uthibitisho bado unasubiriwa.",
        ],
      ],
    ],
  },
  {
    slug: "faq",
    group: 0,
    title: ["Frequently Asked Questions", "Maswali yanayoulizwa mara kwa mara"],
    sections: [
      [
        ["What can I preview?", "Ninaweza kuhakiki nini?"],
        [
          "You can preview up to two content pages without the cover. Check the class, subject and year before paying.",
          "Unaweza kuhakiki hadi kurasa mbili za maudhui bila jalada. Kagua darasa, somo na mwaka kabla ya kulipa.",
        ],
      ],
      [
        ["Can I order for several classes?", "Naweza kuagiza kwa madarasa kadhaa?"],
        [
          "Yes. Choose Create in bulk for one teacher or a whole school. Review the document count, any discount and the final total.",
          "Ndiyo. Chagua kutengeneza nyaraka kwa pamoja kwa mwalimu mmoja au shule nzima. Kagua idadi ya hati, punguzo lolote na jumla ya malipo.",
        ],
      ],
      [
        ["When can I download?", "Ninaweza kupakua lini?"],
        [
          "Downloads become available after payment verification. Reopen your order through Recover purchase if you closed the page.",
          "Unaweza kupakua baada ya malipo kuthibitishwa. Ukifunga ukurasa, fungua agizo lako tena kupitia Rejesha ununuzi.",
        ],
      ],
    ],
  },
  {
    slug: "terms",
    group: 1,
    title: ["Terms and Conditions", "Sheria na masharti"],
    sections: [
      [
        ["Using the service", "Matumizi ya huduma"],
        [
          "Use only information you have permission to provide, including teacher names in school orders. Keep your account and private document links secure. Do not bypass payment or access someone else’s documents.",
          "Tumia taarifa ulizoruhusiwa kutoa pekee, ikiwemo majina ya walimu katika maagizo ya shule. Linda akaunti yako na viungo binafsi vya hati. Usikwepe malipo au kufungua hati za mtu mwingine bila ruhusa.",
        ],
      ],
      [
        ["Orders and delivery", "Maagizo na upatikanaji wa hati"],
        [
          "Review the preview and total in TZS before paying by Lipa Namba. Confirm the merchant name on your phone. Submit the transaction reference for verification. Once verified, download your files from the order page.",
          "Kagua mfano wa hati na jumla kwa shilingi za Tanzania kabla ya kulipa kwa Lipa Namba. Hakiki jina la mfanyabiashara kwenye simu yako. Wasilisha namba ya muamala ili ithibitishwe. Baada ya uthibitisho, pakua faili kwenye ukurasa wa agizo.",
        ],
      ],
      [
        ["If something goes wrong", "Tatizo likitokea"],
        [
          "Report mistakes or missing files to support. See the Refund Policy for payment issues. These terms do not limit your rights under applicable law.",
          "Ripoti makosa au faili zinazokosekana kwa huduma kwa wateja. Kwa matatizo ya malipo soma sera ya kurejesha fedha. Masharti haya hayapunguzi haki zako kwa mujibu wa sheria husika.",
        ],
      ],
    ],
  },
  {
    slug: "privacy",
    group: 1,
    title: ["Privacy Policy", "Sera ya faragha"],
    sections: [
      [
        ["Information used", "Taarifa zinazotumika"],
        [
          "Your school, teacher details, class, subject, schedule and optional references help create your documents. Enter only class totals where requested. Leave out student names and personal records.",
          "Shule, taarifa za mwalimu, darasa, somo, ratiba na marejeo ya hiari hutumika kuandaa hati. Weka jumla ya wanafunzi tu inapohitajika. Usiweke majina au taarifa binafsi za wanafunzi.",
        ],
      ],
      [
        ["Orders and accounts", "Maagizo na akaunti"],
        [
          "The service stores order details, mobile number, preview activity, payment network, transaction reference and payment status for verification, recovery and support. Administrators can see these records. Account sign-in uses your email. Your mobile money provider processes the transfer.",
          "Huduma huhifadhi taarifa za agizo, simu, shughuli za uhakiki, mtandao wa malipo, namba ya muamala na hali ya malipo kwa uthibitisho, urejeshaji na msaada. Wasimamizi wanaweza kuona taarifa hizi. Barua pepe hutumika kuingia kwenye akaunti. Mtoa huduma wako wa fedha za simu huchakata malipo.",
        ],
      ],
      [
        ["Your choices", "Chaguo zako"],
        [
          "Use Request Personal Data to ask what is held about you, seek a correction or request deletion or restricted use. See the Cookie Policy for information stored on your device.",
          "Tumia Omba taarifa binafsi kuuliza taarifa zako zinazohifadhiwa, kuomba marekebisho, kufutwa au kuwekewa mipaka ya matumizi. Soma sera ya vidakuzi kuhusu taarifa zinazohifadhiwa kwenye kifaa chako.",
        ],
      ],
    ],
  },
  {
    slug: "refund",
    group: 1,
    title: ["Refund Policy", "Sera ya kurejesha fedha"],
    sections: [
      [
        ["Before payment", "Kabla ya kulipa"],
        [
          "Check your order and preview carefully. If a detail is wrong, return to the generator and prepare a corrected order before paying.",
          "Kagua agizo na mfano wa hati kwa makini. Ikiwa kuna kosa, rudi kwenye fomu na uandae agizo sahihi kabla ya kulipa.",
        ],
      ],
      [
        ["Request a review", "Omba uchunguzi"],
        [
          "If you paid twice, received a different document or cannot access a paid order, contact support with the order reference, transaction reference, date and amount. Explain what happened and whether you want a correction or a refund.",
          "Ikiwa umelipa mara mbili, umepata hati tofauti au huwezi kufungua agizo ulilolipia, tuma namba ya agizo, namba ya muamala, tarehe na kiasi kwa huduma kwa wateja. Eleza kilichotokea na kama unataka marekebisho au kurejeshewa fedha.",
        ],
      ],
      [
        ["After you report", "Baada ya kuripoti"],
        [
          "Support can compare the order and payment records with your report. A request does not itself confirm a refund. Your rights under applicable law remain unchanged.",
          "Huduma kwa wateja inaweza kulinganisha taarifa za agizo na malipo na maelezo yako. Ombi pekee halithibitishi kurejeshewa fedha. Haki zako kwa mujibu wa sheria husika zinabaki palepale.",
        ],
      ],
    ],
  },
  {
    slug: "copyright",
    group: 1,
    title: ["Copyright Policy", "Sera ya hakimiliki"],
    sections: [
      [
        ["Ownership", "Umiliki"],
        [
          "MwalimuPDF reserves rights in its original platform content. Rights in syllabuses, books, illustrations and other third-party works remain with their respective owners.",
          "MwalimuPDF inahifadhi haki za maudhui yake asilia. Haki za mihtasari, vitabu, vielelezo na kazi nyingine za watu wengine zinabaki kwa wamiliki wake.",
        ],
      ],
      [
        ["Using material", "Kutumia maudhui"],
        [
          "Check permissions before copying, republishing or selling protected material. Purchasing a document does not transfer copyright. Use Report Copyright Infringement to identify work you believe was used without permission.",
          "Kagua ruhusa kabla ya kunakili, kuchapisha tena au kuuza kazi yenye hakimiliki. Kununua hati hakuhamishi hakimiliki. Tumia Ripoti ukiukaji wa hakimiliki kubainisha kazi unayoamini imetumika bila ruhusa.",
        ],
      ],
    ],
  },
  {
    slug: "disclaimer",
    group: 1,
    title: ["Educational Disclaimer", "Angalizo la kielimu"],
    sections: [
      [
        ["Independent teaching tools", "Zana huru za kufundishia"],
        [
          "MwalimuPDF is an independent platform and is not affiliated with any government education authority. Generated documents are planning aids. They do not certify compliance or guarantee acceptance by a school or inspector.",
          "MwalimuPDF ni jukwaa huru lisilohusishwa na mamlaka yoyote ya elimu ya serikali. Hati husaidia kupanga ufundishaji. Hazithibitishi uzingatiaji wa masharti wala kuhakikisha kukubaliwa na shule au mkaguzi.",
        ],
      ],
      [
        ["Review before teaching", "Kagua kabla ya kufundisha"],
        [
          "Compare topics, dates, periods and references with the current syllabus, school calendar and timetable. Adjust activities to your learners’ needs and report errors to support.",
          "Linganisha mada, tarehe, vipindi na marejeo na muhtasari wa sasa, kalenda na ratiba ya shule. Rekebisha shughuli kulingana na mahitaji ya wanafunzi na uripoti makosa kwa huduma kwa wateja.",
        ],
      ],
    ],
  },
  {
    slug: "cookies",
    group: 1,
    title: ["Cookie Policy", "Sera ya vidakuzi"],
    sections: [
      [
        ["Browser storage", "Hifadhi ya kivinjari"],
        [
          "The site uses browser storage to remember your language, maintain sign-in and keep document access information. Temporary session storage helps with password recovery. This information may remain on a shared device.",
          "Tovuti hutumia hifadhi ya kivinjari kukumbuka lugha, kudumisha kipindi cha kuingia na kuhifadhi taarifa za kufungua hati. Hifadhi ya muda husaidia kurejesha nenosiri. Taarifa zinaweza kubaki kwenye kifaa kinachotumiwa na watu kadhaa.",
        ],
      ],
      [
        ["Your controls", "Udhibiti wako"],
        [
          "Sign out on shared devices. Your browser settings let you block cookies or clear site data. Save your order reference first. Clearing data may sign you out or remove saved preferences and access information.",
          "Toka kwenye akaunti ukitumia kifaa cha pamoja. Mipangilio ya kivinjari hukuwezesha kuzuia vidakuzi au kufuta data ya tovuti. Hifadhi namba ya agizo kwanza. Kufuta data kunaweza kukuondoa kwenye akaunti au kuondoa mapendeleo na taarifa za kufungua hati.",
        ],
      ],
    ],
  },
  {
    slug: "personal-data",
    group: 2,
    title: ["Request Personal Data", "Omba taarifa binafsi"],
    sections: [
      [
        ["Tell us what you need", "Eleza unachohitaji"],
        [
          "Email support to ask for access to your information, correct an error, request deletion or restrict use. Specify the information involved and the change you want. Include an order reference if relevant.",
          "Tuma barua pepe kuomba kuona taarifa zako, kusahihisha kosa, kufuta taarifa au kuweka mipaka ya matumizi. Bainisha taarifa husika na mabadiliko unayotaka. Taja namba ya agizo ikihitajika.",
        ],
      ],
      [
        ["Protect your identity", "Linda utambulisho wako"],
        [
          "Support may need to verify that the information belongs to you or that you have authority to act for someone else. Do not attach identity documents or passwords to your first message.",
          "Huenda ikahitajika kuthibitisha kuwa taarifa ni zako au una ruhusa ya kumwakilisha mwingine. Usiambatishe nyaraka za utambulisho au manenosiri katika ujumbe wa kwanza.",
        ],
      ],
    ],
  },
  {
    slug: "report",
    group: 2,
    title: ["Report a Problem", "Ripoti tatizo"],
    sections: [
      [
        ["Describe the problem", "Eleza tatizo"],
        [
          "Include the page or document type, what you tried, what happened and when. For a document error, add the subject, class and page number. For an order issue, add the order reference.",
          "Taja ukurasa au aina ya hati, ulichojaribu, kilichotokea na muda. Kwa kosa la hati, ongeza somo, darasa na namba ya ukurasa. Kwa tatizo la agizo, ongeza namba ya agizo.",
        ],
      ],
      [
        ["Share safely", "Tuma taarifa kwa usalama"],
        [
          "Hide personal details in screenshots. Never send your PIN or password. If a payment is pending, contact support before paying again.",
          "Ficha taarifa binafsi kwenye picha za skrini. Usitume PIN au nenosiri. Ikiwa malipo yanasubiri uthibitisho, wasiliana nasi kabla ya kulipa tena.",
        ],
      ],
    ],
  },
  {
    slug: "report-copyright",
    group: 2,
    title: ["Report Copyright Infringement", "Ripoti ukiukaji wa hakimiliki"],
    sections: [
      [
        ["Identify the work", "Bainisha kazi"],
        [
          "Email the title of the original work, its author or owner and a source link if available. Identify the material in dispute with a page link or the document type, subject, class and page number.",
          "Tuma kwa barua pepe jina la kazi asilia, mwandishi au mmiliki na kiungo cha chanzo kama kipo. Bainisha sehemu husika kwa kiungo cha ukurasa au aina ya hati, somo, darasa na namba ya ukurasa.",
        ],
      ],
      [
        ["Explain your concern", "Eleza sababu ya taarifa"],
        [
          "Explain why you believe the use is unauthorized, your relationship to the rights holder and how support can contact you. Avoid sending an entire protected book or private access link.",
          "Eleza kwa nini unaamini matumizi hayajaruhusiwa, uhusiano wako na mwenye haki na njia ya kuwasiliana nawe. Usitume kitabu kizima chenye hakimiliki au kiungo binafsi cha hati.",
        ],
      ],
    ],
  },
];
