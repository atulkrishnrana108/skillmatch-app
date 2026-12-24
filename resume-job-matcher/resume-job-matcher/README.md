# SkillMatch

Resume analysis, job search, report downloads, reviews and an optional AI chat assistant.

## Run on Windows

Install Node.js 22 or newer. Extract the ZIP and open PowerShell in the extracted app folder.

    npm.cmd ci
    npm.cmd run build
    $env:USE_LOCAL_DB="1"
    npm.cmd start

Open http://localhost:3000. Keep the terminal open while using the app. Local data is stored in .local-db. Use the same USE_LOCAL_DB setting for development.

## Career Tools

Open Career Tools from the navigation. Find Jobs works without a resume and supports multiple opportunity types, sector, location, workplace and experience filters. Search coverage depends on the available feeds. Temporary and apprenticeship types are identified from explicit listing titles where available.

Expand Show more details on any card for the available description, requirements and listing warnings. Report cards also compare detected resume evidence against required and preferred skills and show the score components. Resume quality is a separate general estimate. Missing evidence does not establish that a person lacks a skill. Some feeds provide only a partial description.

Career Tools includes an application tracker with status, notes, deadlines and interview dates, in-app reminders, saved-search alerts, named resume versions, interview practice with rule-based feedback, editable cover letters, resume improvement suggestions, learning checklists, listing-based salary insights and an exportable HTML portfolio. Job warnings flag limited descriptions and certain payment or promise wording. They cannot establish whether an employer is genuine.

Career workspace data is stored in the current browser and does not sync across devices. Alerts check while the app is visible, approximately every 15 minutes, and the first check establishes a baseline. They do not send email or run when the app is closed. Salary insights use available listing ranges grouped by currency and link to source postings. Small samples may be unrepresentative.

## Resume Builder

Open Resume Builder from the navigation or visit /resume-builder. Enter your details, preview the result and download a selectable-text PDF. Education marks are optional and can be hidden. Add or remove projects, experience and certificates as needed.

Import a text-based PDF, DOCX or TXT up to 5 MB, then review and merge or replace the draft. Scanned PDFs require manual entry. Certificate import creates an editable entry from the filename. Add the issuer, date and credential link manually. The original certificate is not embedded or stored.

Save on this device stores the draft in the current browser. Download an editable JSON draft to transfer it to another device and import it there. PDF export uses embedded Noto Sans fonts. For other scripts, use Print / Save PDF with your device fonts. Analyze this resume sends the draft text to the app and saves the resulting report in its database.

## Live jobs

The app searches Himalayas, Youth4work and Remotive. Himalayas and Remotive cover remote roles. Youth4work covers India jobs and internships. Results are limited by each feed and its available fields. Results depend on current listings and provider coverage. The app shows no matches when the requested filters cannot be satisfied. Find Jobs shows the status of each queried source and distinguishes unavailable sources from zero matches. Free-text searches include titles, employers, descriptions and skills. Searches send the role and location filters to providers. Resume text stays in the app database.

For additional local, hybrid and on-site listings, optionally register for Adzuna API credentials at https://developer.adzuna.com/overview and set ADZUNA_APP_ID and ADZUNA_APP_KEY in the server environment. Select a country for Adzuna searches. Its country coverage and job fields vary. Workplace is marked unspecified when the description does not establish it. The Adzuna integration requires your own credentials and has not been verified with a live key.

Himalayas and Youth4work do not require a key for basic access and have rate limits. Remotive data is cached for six hours. Remotive requires attribution and a link to each listing. Its public feed cannot be used to collect signups or email addresses to reveal listings. Review its terms before deploying. Internshala, Naukri, LinkedIn and NCS are external browse links only. No listings are imported from those sites. Links on job cards open the provider's application page. Skills and match scores are estimates inferred from listing descriptions. Search checks up to three Himalayas pages, two Youth4work pages and one Adzuna page per request. Remotive returns up to 30 matching cached listings. Youth4work workplace is unspecified when its search response does not establish it, so a strict workplace filter may exclude those listings. A country-wide remote listing may have eligibility restrictions. Check the original posting before applying.

## Reports and chat

The chat button is available throughout the app. Without an API key it offers local guided help. With an OpenAI API key configured it answers open-ended questions and follows recent conversation turns.

For local AI chat, create `.env.local` in the app folder and set `OPENAI_API_KEY` to your own API key. Optionally set `OPENAI_MODEL` to a model available to your API project. The default is `gpt-6.1-terra`. Restart the app after changing environment variables. On Vercel, add these variables to the project environment and redeploy.

AI requests incur API usage charges. Messages are sent to OpenAI when submitted. A report summary is included only if the user checks the option in the chat. The full resume is not automatically sent. The chat has no web search enabled and may be wrong or out of date.

The static demo has no server and uses guided help only. The full app is required for AI chat. Before public launch, configure an appropriate shared usage quota and monitor API spending. The built-in request cap applies per running instance.

The report download is a PDF. A report link on localhost works only on the same computer. A hosted app and database are needed for friends to access shared reports and submit reviews. Shared reports contain personal resume information. Review what you intend to share before publishing.

## PostgreSQL and hosting

Apply db/init.sql to your PostgreSQL database, including when upgrading an existing installation. Set DATABASE_URL in the hosting environment and leave USE_LOCAL_DB unset. Run npm.cmd ci, npm.cmd run build and npm.cmd start. The local database mode is intended for local use.

## Tests

    npm.cmd run test:career
    npm.cmd run test:builder
    npm.cmd run test:analysis
    npm.cmd run test:guide
    npm.cmd run test:ai-chat
    npm.cmd run test:jobs
    npm.cmd run test:feeds
    npm.cmd run build
    npm.cmd run test:smoke

The smoke test starts an isolated local database and uses explicitly marked sample jobs. Live provider availability is separate from those tests. To check live results, open Find Jobs, search for a role and select the desired type and workplace.

## Devices and browsers

The app is a responsive web application. Use current Chrome or Edge on Windows, Safari, Chrome or Edge on macOS, and Chrome on Android. The layout adapts to phone, tablet and desktop widths. The chat panel and navigation support touch screens.

On macOS, use the same commands with npm in place of npm.cmd. For local use set USE_LOCAL_DB=1 in your shell before starting. For example in Terminal

    npm ci
    npm run build
    USE_LOCAL_DB=1 npm start

Android can open a hosted instance in its browser. A localhost address on a phone points to the phone itself. A hosted deployment and database are needed for a reliable shared experience. Native Android and desktop installers are not included.

Browser and device behavior can vary. Test the main upload, report download and chat flows on your target devices before release.


To check live feeds after building, run npm.cmd run test:live. Results depend on current provider availability and listings.
