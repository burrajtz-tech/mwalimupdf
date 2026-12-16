# MwalimuPDF

For production on Cloudflare, follow [DEPLOYMENT.md](DEPLOYMENT.md). This guide covers the local Node server and administrator workflows.

This recreation uses the supplied React, TanStack Start and Tailwind source. It includes the teaching document generators, bilingual homepage, teacher accounts, purchase recovery and administration pages. The website uses the bundled DM Sans typeface and an open-book logo. The document templates keep their original typography.

## Subjects by class

See the [Tanzania Mainland catalog guide](CURRICULUM.md) for the class assignments, source tables and transition options. Open **Admin → Subjects** to review the registrations. The class selector in each generator filters subjects automatically.

## Syllabus workbooks and programme dates

The separate subject workbook package includes a coverage index. Extract the package and open `Coverage.html` to see the classes and sources for each workbook. To load a subject into a fresh copy, choose **Admin → Content → Upload**, review the worksheets and select **Publish workbook**. Each filled worksheet replaces the content for that class. Check the class timetable on **Calendar & periods**.

The syllabus format uses one row per activity. Column G records the TIE period total for each group. Column H shares it across the group's activities. You can adjust that distribution if the total remains the same. The generator uses the same source for schemes, lesson plans and logbooks. Review the proposed lesson stages and timetable before teaching.

Form One teachers can turn **Orientation & Baseline** off or select one to eight teaching weeks. Standard IV, Standard VII, Form II and Form IV programmes stop by 14 October. Form VI follows the July–June calendar. When available teaching time is shorter than the planned periods, the generator reports the adjustment. If even one period per activity cannot fit, revise the timetable or the calendar.

### Teaching documents

The scheme and lesson plan follow the English and Kiswahili examples on slides 51–91 of the supplied 2025 teacher training presentation. The logbook uses the same scheduled activities. Choose the same class, subject, year, topic order, orientation setting and timetable in all three generators. Enter the textbook reference used at school if you know the edition.

The scheme lists assessment tools and methods. The lesson plan describes what the learner should demonstrate at each stage. A 40-minute lesson allocates 5 minutes to introduction, 20 to competence development, 10 to design and 5 to realisation. Other durations use the same proportions, rounded to whole minutes. Teacher-authored weekly plans retain their stage timings. Earlier automatically drafted weekly content is regrouped by activity when the document is created.

Review the suggested activities, equipment and examples against your lesson objectives and local resources. After teaching, complete attendance and note the evidence of learning, any gaps and your follow-up action. The generator leaves those observations for the teacher.

## Run on your computer

Use Node.js 24 LTS and npm. Open a terminal in the extracted project folder and run the following commands.

```sh
npm ci
npx playwright-core install chromium
npm run build
npm start
```

The server uses Chromium for the watermarked pages. If Chromium or Chrome is already installed, you can skip the browser installation step and set `CHROMIUM_PATH` to its executable. On Linux the server detects common system locations automatically.

Visit [MwalimuPDF](http://localhost:3000/). For development, use `npm run dev` instead of the build and start commands. The first startup creates a local PostgreSQL database through Tinbase and PGlite. Leave the terminal open while using the site. Stop the server with Ctrl+C. Only run one server per data directory.

### Try a document

1. Select **Scheme of Work** and choose **Geography**, **Form Two**, and **2026**. Use a fictional teacher and school.
2. Keep the default order or arrange topics yourself. Use a test number such as `0712 345 678`.
3. Select **Generate preview** to see up to two watermarked content pages. To test full downloads without sending money, use a separate test database and choose **Exempt** as an administrator on the test order.
4. Use **Recover a purchase** with the same number and school. Signing in before creating a document also saves it in **My documents**.

For a lesson plan with a timetable, try **Physics**, **Form One**, with three periods per week. For a Swahili logbook, choose **Primary**, **Kuhesabu**, **Darasa la Kwanza**.

### Local data and admin access

The preview is for private testing with fictional information. The local database, test mailbox and keys stay under `.data/`. Keep this directory private and out of version control. To try a fresh database without losing earlier test records, set `PREVIEW_DATA_DIR` to a different empty directory.

* The archive contains starter data for Geography and Physics and a small Physics workbook fixture. Extra classroom examples for Hisabati, Mathematics and Geography, plus sample dates through June 2027, are in `local/examples.sql`. The material illustrates formatting and does not constitute a verified full-year curriculum.
* Create a local account with a test email and a unique password. No email leaves the application. For teacher password recovery, the server stores a test link in `.data/mailbox.txt`. Use the same origin as the server, by default `http://localhost:3000`.
* To manage this local copy, create the account first. Stop the server, copy `.env.example` to `.env`, and set `PREVIEW_ADMIN_EMAIL` to that account's address. Restart, sign in, and open **Admin**. The local role persists in the database.
* Use **Admin → Content** to download an Excel template and publish your own workbooks. Check the preview before publishing. Filled worksheets replace existing class content. Use **Calendar & periods** for school dates and subject period settings.
* Google sign-in, outgoing email and automated syllabus drafting are disabled locally. Lipa Namba instructions come from Admin → Categories. Do not transfer money while testing. The administrator can preview the SMS text. The archive excludes live accounts, orders, merchant settings and service credentials.

## Optional hosted Node configuration

The local preview is intended for testing. For a separately managed hosted copy, use your own Supabase project and a Node server.

1. In a fresh Supabase project apply the SQL files in `drizzle/migrations` in numerical order, 0000 through 0010. For an existing schema, check its migration history before applying changes. Local-only examples stay out of this setup.
2. In your private environment set `VITE_BACKEND=supabase`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY`. Keep service keys out of client variables and source control. Use the same configuration for build and runtime. Rebuild when the backend changes.
3. Configure the site's URL, allowed auth redirects and email delivery in Supabase. Enable Google OAuth if required. Assign the admin role in `public.user_roles` only to your chosen verified account. The optional syllabus drafting feature requires server-side Lovable AI Gateway access and a supported model.
4. Load verified subject workbooks, classes, calendars, prices and merchant settings. The original checkout offers Lipa Namba instructions and manual approval in **Admin → Orders**. Automatic provider verification would require a separate integration.
5. Review site URLs and contact details before publishing. Test your hosted access controls, account recovery and payments with your own provider. Run `npm run build` and `npm start`. For a container, set `HOST=0.0.0.0` and the required `PORT`.

## Checks

```sh
npm run check
npm test
npm run build
```

Accounts and orders require the server functions supplied by the Node server or the Cloudflare Worker.

## News and promotions

Open **Admin → News & Promos**, also linked from Categories. Add a news story or promotion, enter the English copy and optional Kiswahili translation, and select an optional destination. Save a draft or publish. Start and end dates are inclusive in Tanzania, and blank dates leave that side open. The latest edited live item appears first on the home page. Use the arrows to read other live posts. Unpublish to take a post down while retaining its text. A promotion announces an offer. Change actual prices separately in Categories. Existing Supabase installations with migration 0008 need `0009_announcements.sql` before using the editor.

## Preview and payment access

Apply `0010_document_access.sql` to a hosted database already at migration 0009. The local server migrates on startup. Existing demo payments return to pending status, retaining their test metadata. Confirmed payments and administrator exemptions keep their access.

* The planning steps use topic summaries and period counts. Only the server and admins can read the complete workbook content. A separate browser context with networking disabled renders up to two watermarked pages for each unpaid preview.
* In **Admin → Categories**, verify the merchant name, Lipa Namba, network instructions and prices. A teacher can use **Proceed to pay** from the document or return via **Recover a purchase**. The website displays payment instructions. The transfer itself is made through the mobile network.
* In **Admin → Orders**, review the teacher, school, phone number, document, preview activity and transaction ID. The list shows the 1,000 most recently active orders. Match the receipt to your merchant statement and verify the amount before selecting **Mark paid** and **Confirm payment**. The transaction ID alone does not grant access. A confirmed transaction ID can only be used on one paid document.
* **Exempt** is a separate, logged administrator decision to grant access without requiring payment. Only verified payments and exemptions unlock the full PDF and Word downloads. Downloads are manual so teachers can choose their format.
