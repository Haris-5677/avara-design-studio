# Avara Design Studio

[Visit the live website](https://avara-design-studio.pages.dev/) · [Browse the projects](https://avara-design-studio.pages.dev/projects)

![Palm Court House, an architectural concept for Avara Design Studio](public/images/villa-small.webp)

An original five-page site for an architecture and civil engineering consultancy in Shivamogga. The pages are plain HTML, CSS and JavaScript. Cloudflare Pages serves them as files. Two small Pages Functions handle the contact form and sitemap.

## Start here

1. Clone this repository or use **Code → Download ZIP** and unzip it. Open the folder containing `package.json` in VS Code.
2. Install Node.js 24 LTS or newer if necessary. Open Terminal → New Terminal.
3. For a fresh download, copy `wrangler.example.jsonc` and name the copy `wrangler.jsonc`. Keep any existing `wrangler.jsonc` file. The example uses a placeholder database ID so you can try the site locally without a Cloudflare account.
4. Run the following on Windows. On macOS or Linux use npm in place of npm.cmd.

```powershell
npm.cmd ci
npm.cmd run dev
```

5. Visit [the homepage](http://127.0.0.1:8788/) while the terminal stays open. Press Ctrl+C in that terminal to stop the server. If a preview on this port is already open, use that one.
6. Edit the HTML, CSS or JavaScript, save, then refresh. Use the server for clean URLs and form submissions. Double-clicking an HTML file bypasses the local server.

The first command installs Wrangler, Cloudflare’s preview tool. The second starts a local copy of Pages with its own D1 test database. It does not publish the site. No build step or frontend libraries are needed.

## File guide

HTML describes what appears. CSS describes how it looks. JavaScript handles actions. Paths beginning with / refer to the root of the website, which is the public folder.

| File | What you can change there |
| --- | --- |
| public/index.html | The homepage, three hero slides, introduction, featured concepts, services and five expandable questions. |
| public/about.html | The studio approach and courtyard study. |
| public/services.html | The six disciplines, deliverables and FAQs. Each service links to the enquiry form with the correct selection. |
| public/projects.html | Six concept cards, filters and the project viewer. Each article includes its own image, location, type, area and story. |
| public/contact.html | Public phone, WhatsApp, email, area map and form fields. |
| public/404.html | The fallback when a visitor requests a missing page. |
| public/style.css | Shared colours, fonts, spacing, animations and screen-size rules. Edit the variables near :root first. |
| public/site.js | Menu, keyboard and touch controls, slide changes, gallery, service selection and form submission. The FAQs use the browser’s built-in details and summary elements. |
| public/mark.svg | The small A icon in the browser tab. The matching header and footer logo is inline in each HTML page. |
| public/images/villa.webp | Palm Court House and first hero image. |
| public/images/brick.webp | Brickfold Office and second hero image. |
| public/images/hill.webp | Cloudline Retreat and third hero image. |
| public/images/studio.webp | The scale model on the Home and About pages. |
| public/images/court.webp | The Frangipani Court concept. |
| public/images/library.webp | Riverbend Library and the Services banner. |
| public/images/interior.webp | The Copper Table café concept. |
| public/images/*-small.webp | A lighter 800-pixel-wide version of each corresponding image. The browser uses srcset and sizes to pick the right one. |
| public/fonts/display.woff2 and italic.woff2 | Cormorant Garamond in upright and italic styles for headings. |
| public/fonts/body.woff2 | Manrope for navigation, forms and reading text. |
| public/fonts/cormorant-LICENSE.txt and manrope-LICENSE.txt | The font licences. Keep them with the site. |
| public/_headers | Tells Cloudflare how to cache images and fonts and sets browser protection headers. Rename cached files and update their references when replacing them. |
| public/_routes.json | Limits server functions to /api/enquiry and /sitemap.xml. All other pages use static hosting. |
| public/robots.txt | Gives search crawlers access to the pages and asks them to skip the form endpoint. It is not an access control. |
| functions/api/enquiry.js | Runs on Cloudflare. Checks the submission, creates the enquiries table on first use, and inserts data into the private D1 database with parameterised SQL. There is no public list of messages. |
| functions/sitemap.xml.js | Produces /sitemap.xml with all five URLs using the current domain. |
| tests/site.test.js | Checks page links, assets, metadata, the sitemap, validation and duplicate protection using an in-memory SQLite database. |
| package.json | Lists commands and the development dependency Wrangler. |
| package-lock.json | Records exact dependency versions so npm ci installs the same tools. |
| wrangler.example.jsonc | Template for your local Cloudflare configuration. Keep the real wrangler.jsonc file on your computer. |
| Start Avara.cmd | Windows shortcut that prepares the local configuration if missing and starts the preview after installation. |
| .gitignore | Keeps dependencies, local settings and test submissions out of source control. |
| README.md | This guide. |

The node_modules and .wrangler folders are generated locally. Do not share them or push them to GitHub.

## Live site and future updates

[Open Avara](https://avara-design-studio.pages.dev/). The site uses Wrangler Direct Upload to the Cloudflare Pages project avara-design-studio. It stays online when your PC is off. Pushing a commit to GitHub saves the source. To update the live site, deploy separately.

Before deploying from a fresh clone, open Cloudflare’s D1 dashboard, select your database and copy its ID into `database_id` in your local `wrangler.jsonc`. Keep the binding named `DB`. For a separate copy of the site, use your own Pages project name and D1 database name in the configuration and your own project name in the deploy command.

- wrangler.jsonc connects the public folder, the two Pages Functions and the avara-enquiries D1 database under the binding name DB. The database ID identifies the database, and administrative access requires Cloudflare sign-in. Keep credentials outside this folder.
- Start Avara.cmd is a Windows shortcut to launch the local preview after npm ci. Keep its terminal open while testing locally.
- Use the [Pages dashboard](https://dash.cloudflare.com/) for deployment history. This project uses direct uploads. You do not need to create another project or connect GitHub.
- The public address appears in canonical and social links on each page and in robots.txt. Update these when changing domains.
- The six concepts and AI-generated images illustrate possible designs. Use authorised examples of real commissions for completed work.

To publish an update, edit the files, test locally, and open a terminal in the folder containing wrangler.jsonc. Run the following on Windows.

~~~powershell
npm.cmd test
npx.cmd wrangler whoami
~~~

If you are signed out, run the following and approve the connection in your browser.

~~~powershell
npx.cmd wrangler login --use-keyring --scopes account:read user:read pages:write d1:write
~~~

Only run the next command when ready to replace the live version. It publishes the files in public and the server functions.

~~~powershell
npx.cmd wrangler pages deploy public --project-name avara-design-studio --branch main
~~~

After Cloudflare confirms the update, check the public homepage, /sitemap.xml and /contact.

## Read and answer enquiries

Open the Cloudflare dashboard → D1 → avara-enquiries → Console. Run this read-only query after the first successful submission.

```sql
SELECT created_at, name, email, phone, service, message
FROM enquiries
ORDER BY created_at DESC
LIMIT 50;
```

The form stores enquiries in D1. It does not send automated email, WhatsApp messages or notifications. Check the database regularly and reply manually. The email and WhatsApp links open the visitor’s own apps. Google Maps shows the Ilyas Nagar neighbourhood, not an exact premises. The local preview uses its own database under .wrangler and never submits to the production database.

Restrict dashboard access to staff handling enquiries, decide how long to keep them and publish your privacy notice before collecting public submissions. The form includes consent, a hidden spam field, input checks, an origin check and a retry ID. For high traffic add rate limiting or a server-verified anti-spam challenge. Do not put private credentials in public files.

## Common edits

- Update the header, footer and structured contact data on each page together. WhatsApp links use 918867540959 with no plus sign or spaces. The public address is haris.digitlyz@gmail.com.
- To add a gallery entry, duplicate an article in projects.html. Give it a unique id and matching href, keep data-type equal to a filter label and replace the image and story. Update the page description and initial project count.
- Each service has an id shared by services.html, the form options and the server’s allowed services. Keep these values consistent.
- Accessibility features include labelled fields, Escape to close the viewer, arrow-key navigation, visible focus and reduced-motion support.

## Checks

Run npm.cmd run check and npm.cmd test. The tests use the Node.js SQLite module and make no external submissions. For manual testing try each navigation link, the carousel, project filters, gallery controls, FAQ, service links and validation errors. Check the map, phone, email and WhatsApp destinations on a real device before launch.
