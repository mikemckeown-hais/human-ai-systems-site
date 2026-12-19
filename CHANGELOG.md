# Changelog

All production releases are documented here.

Format: date-stamped entries on merge from `dev` → `main`.

---

## 2026-12-19

- SITE_RULES: refresh Alan's knowledge pack after any release that changes page text (Mike, 18 Dec 2026)
- Training library: restore the engagement script and Cloudflare beacon on all 37 /learn/ pages, dropped by the template rebuild; build_learn.py now writes both (R-002250)

## 2026-12-18

- Forms: Turnstile on the newsletter sign-up, field whitelist, formula guard and same-site check in /api/submit (security review R-002252)
- CSP report-only: allow HLS video fetches and blob media from media.human-ai-systems.com

## 2026-12-18

- Security: hide internal repo files, add HSTS and CSP, lock /api/analytics behind Cloudflare Access (security review R-002252)

## 2026-12-18

- Privacy: video play counting covers every video on the site, not only the training videos (R-002257)

## 2026-12-17

- Video counting on every page with a video: shared assets/analytics/video.js (self-hosted and YouTube players, cookieless), webinar embeds and the talk iframes get the YouTube API switch
- Nav: relabel Websites, Portals & Voice as Front Office on every page; Home: rewrite as one story (Advise, Build, Train) with section overview and sticky On this page bar, for review
- Home: fix section jump offset; compact overview cards on phones

## 2026-12-17

- Training library: cookieless video play counting (plays, watch time, reach, speed, captions, slides opened)
- Training library counting: slides opens use the video's name
- Training library player: step over stream gaps that stall playback near the end; counting reach by share played
- Privacy: training video play counting (for review)
- Privacy: restore the Websites, Portals & Voice nav links dropped by 9a428a34
- Training library: restore the Websites, Portals & Voice nav item on /learn/ pages (stale reference page)
- Analytics: cookieless engagement on every page (active time, scroll, clicks, CTAs, AI referrers) and the Cloudflare beacon on the 49 pages missing it; privacy wording for review (R-002250)

## 2026-12-17

- Training library pop-up: video and slide show scale to fit short screens

## 2026-12-17

- Your Claude AIOS modules 8 to 11 live (Meeting Assistant 7:55, When something isn't working 4:24, Your Claude organisation 6:11, Owning your AIOS 4:49): course complete

## 2026-12-17

- Websites, Portals & Voice: feedback round 1 (preview, noindex)
- Websites, Portals & Voice overview: packages from a few thousand pounds, and the business benefits
- Release Websites, Portals & Voice: index the pages, add to sitemap.xml and llms.txt, assistant loader, SITE_RULES

## 2026-12-17

- Add Websites, Portals & Voice section (preview, noindex)
- Your Claude AIOS modules 5 to 7 live (Dashboards 3:48, Connectors 4:09, Autopilot 4:01): video, captions, chapters

## 2026-12-17

- Your Claude AIOS modules 5 to 11: slides renumbered to match the course

## 2026-12-17

- Your Claude AIOS module 4 (Skills, 4:14) live: video, captions, chapters, renumbered slides

## 2026-12-17

- Your Claude AIOS module 3 (Your knowledge base, 5:15) live: video, captions, chapters, renumbered slides; sitemap

## 2026-12-15

- Nav: Training menu in the primary nav (Workshops, From Prompt to Autopilot, Free video courses) replacing Approach (R-002193); Approach linked from About; Business AIOS links to the AIOS course; learn pages rebuilt

## 2026-12-15

- Learn: Your Claude AIOS module 2 How your AIOS fits together video, captions, chapters; slides re-captured with course numbering

## 2026-12-15

- Your Claude AI Operating System: module 1 video (The first-time setup, 7:04, captions and chapters) and new Before you start text (core AIOS foundation, client-specific training)

## 2026-12-15

- Training library at /learn/: Claude foundations course page, modules coming soon until the videos are published (R-002159)
- Training library: second course, Your Claude AI Operating System (11 modules, first-time setup moved from Claude foundations); both courses featured on /learn/
- Training library: Your Claude AI Operating System marked as for HAS AIOS clients, open to anyone curious, with a link to the Business AIOS page
- Training library: module video and slides in a pop-up on the course page (Meet Claude slides first); Before you start at the top, live session band at the bottom
- Training library: slides pop-up is now a slide show with Previous and Next, arrow keys and swipe
- Training library: Claude foundations videos M1 to M5 (captions, chapters) and slides for all 17 modules
- Training library: Claude foundations module 6 video (Scheduled tasks), with captions and chapters
- Training library: Set up your AIOS slides relabelled as Your Claude AI Operating System, module 1
- Training library release prep: Learn in the footer nav on every page, training library band on Training, /learn/ pages in sitemap.xml and llms.txt, assistant loader on the library pages, SITE_RULES inventory (R-002175)

## 2026-12-11

- SITE_RULES: author card is the article standard

## 2026-12-11

- SITE_RULES: author card styles stay inline; rollout paused for Mike's check
- Insights: author byline photo and author card on every article, styles inline

## 2026-12-11

- Insights: author card styles back inline on running-a-business-on-ai (site.css was cached in browsers); other articles back to their previous state until Mike checks

## 2026-12-11

- Insights: Mike's photo and name in the byline and an author box at the end of every article; shared styles in site.css; SITE_RULES makes it the article standard
- Author box links: same style on every article

## 2026-12-11

- Running a business on AI: embed the AI Week talk, add Mike's photo to the byline and an author box

## 2026-12-09

- Release Field Notes issue 1: three insight articles indexed, new Insights home with a Latest field notes row, sitemap and llms.txt entries, footer wording now every two weeks; remove the preview page
- Remove the Insights home preview page (now the Insights home)

## 2026-12-09

- Field Notes issue 1: three insight articles with interactive pieces and a new Insights home preview (all noindex, unlisted); newsletter email images

## 2026-12-04

- Add Accountancy Practice AI Operating System page and explorer (noindex, unlisted); new photo and social image; link from Business AIOS sector picker

## 2026-12-04

- Dental AIOS: hero photo in place of video placeholders, remove videos section, add Neel's headshot

## 2026-12-04

- AIOS sector pages: own social sharing images (law firm, dental, care home, sales)

## 2026-12-04

- Estate agent AIOS: own social sharing image

## 2026-12-04

- SITE_RULES: AI Assessment page live
- AI Assessment: Alan asks the questions in conversation, with clickable suggested answers or typed replies
- Assistant widget: reset the input hint after the assessment
- AI Assessment: guided conversation with suggested replies and a snapshot button
- AI Assessment: snapshot button always available once there is enough
- Add Estate and Lettings Agent AI Operating System page and explorer (noindex, unlisted); link it from Business AIOS sector picker

## 2026-11-24

- Website assistant: send utm_campaign so tagged LinkedIn posts can be tracked
- Add AI Assessment page (noindex, unlinked) and basic assessment in the assistant widget
- Assistant widget: render a list that follows a lead-in line
- SITE_RULES: the AI Assessment page embeds Alan; how it goes public at G5
- Make the AI Assessment page public: index, sitemap, llms.txt, Start page card (gate G5)

## 2026-11-24

- SITE_RULES: website assistant live since 23 Nov 2026
- SITE_RULES: move the live note under Website assistant
- Website: Ask Alan on the home page and Start page; cookieless page counting for site analytics; privacy page covers it

## 2026-11-23

- Privacy: website assistant section, processors and transfers, profiling wording, complaints route to us, cookie and storage rows

## 2026-11-23

- Business AIOS page: sector chooser under the hero (law firms, dental, care homes, sales)
- Add noindex media test page for R2 video hosting
- Add website assistant (Alan) widget and loader on indexable pages; kill switch keeps it off until the Worker enables it
- Media test page: remove captions track (video has burned-in captions)
- Website assistant: booking flow in the widget (slots, email code, confirm)
- Remove media test page
- Law Firm AIOS: hero video self-hosted on R2
- Website assistant: contact form (consent box unticked by default)
- Law Firm AIOS: title thumbnail as video poster
- Law Firm AIOS: drop extra play icon (thumbnail has its own)
- Website assistant R1.9a: rich outputs (lazy-loaded visuals, framework diagrams), booking link control, end of conversation, GMT labels
- Website assistant: accurate notice on the verification form (verify-v2)
- Website assistant visuals: accessible names for play buttons and blank table headers
- Law Firm AIOS: remove hero video, shorter hero, explorer straight after with play and full-screen bar
- Law Firm AIOS: law firm photograph beside the hero text

## 2026-11-19

- Add Care Home AI Operating System page and explorer (noindex, unlisted)
- Law Firm AIOS explorer: add narration in Mike's AI voice, with disclosure
- Dental AIOS explorer: add narration in Mike's AI voice, with disclosure
- Care Home AIOS explorer: add narration in Mike's AI voice, with disclosure

## 2026-11-13

- Dental AIOS explorer: platform-neutral wording

## 2026-11-13

- Add Law Firm AIOS page and explorer (noindex preview)
- Add Dental AI Operating System page (noindex preview) and explorer
- Law Firm AIOS: platform-neutral wording

## 2026-11-13

- Add Dental AI Operating System page (noindex, preview for review) with its own explorer variant and three video placeholders

## 2026-11-13

- Approach: fix the crop on the one-to-one photo so the face is in frame; load the larger file for the full-width slot

## 2026-11-13

- Legal: publish AIOS End User Licence Terms v1.1; privacy policy covers licence acceptance records

## 2026-11-12

- Site foundations: shared stylesheet, accessibility fixes, shorter titles and descriptions, breadcrumb and FAQ markup
- Add photographic set, part 1 (people, places and details, responsive WebP)
- Add photographic set, part 2
- New imagery across the site: unique heroes, responsive WebP with sizes, per-page social images
- Framework diagrams, engagement pathway strip on Services, concept illustrations for Insights, scroll-driven draw-in
- Shorter pages: expandable sections on Services, sector pages, Approach and Start; filler adverbs trimmed; site rules and sitemap updated
- Home: photo tiles for sectors and illustrated insight cards; smaller headshot files on Team, Home and How HAS runs
- Self-host Source Sans 3 with a metric-matched fallback, fix layout shift, load the brand font on five pages that had no font link
- About: fold the three repeated stories behind an expandable
- Trim two titles to 60 characters; site rules point to the illustration script
- Legal: add /legal/ index, publish DPA Annex v1.0, add eult-latest redirect
- Privacy: name Human-AI Systems Limited as data controller

## 2026-11-09

- Analytics function: read the Cloudflare token from the CF_ANALYTICS_TOKEN secret, never from code

## 2026-11-09

- Site rules: GitHub token location and local history sync

## 2026-11-09

- Legal: publish MSA v1.2 and AIOS End User Licence Terms v1.0, with short addresses /legal/msa-v1.2 and /legal/eult-v1.0

## 2026-11-08

- Business AIOS: Going further section, with voice and messaging (Conversations) as an optional further connection
- Services, SME and professional services pages: voice and messaging described as an optional addition
- Sitemap: add Partners page

## 2026-11-05

- Sales AIOS page: How you get one aligned to the six Business AIOS stages, kickoff made optional

## 2026-11-05

- Add missing og-default.png so pages using it show a link preview image
- Compress og-default.png for WhatsApp preview size limit

## 2026-11-05

- Sales AIOS page v3: three-level structure, connections section, new FAQs, proposal mock with presenter and solution explorer

## 2026-11-05

- Add AI Week talk video to How HAS Runs page

## 2026-11-05

- Sales AIOS page v2: clickable detail, examples, platform advantage, explorer, founder photo

## 2026-11-05

- Sales AIOS page v2: clickable detail, examples, platform advantage, explorer, founder photo

## 2026-11-05

- Add Sales AIOS page (noindex, preview for review)

## 2026-11-04

- Add time-saved range to Hours back benefit (home, Business AIOS)

## 2026-11-04

- Time-saved range added to the "Hours back every week" benefit on the home and Business AIOS pages (hours a week, up to a full day; Verimatrix hour a day on the AIOS page). Approved by Mike.
- Services: show full Business AIOS diagram
- Home: compact card labels, left-align video eyebrow
- Home: left-align video heading
- Business AIOS page: allow indexing (approved by Mike)

## 2026-11-04

- Business AIOS page approved by Mike: switched from noindex to index (already in sitemap and nav). Explorer embed stays noindex.

## 2026-11-03

- Make Business AI Operating System the lead offer: nav, banner, home, services, approach, cross-links, new insight
- Rework Business AIOS page: lead with the concept and benefits, sales example as framing

## 2026-11-03

- Make the Business AI Operating System the lead offer across the site (proposal: `06 Marketing/Website/business-aios-site-integration-proposal-v1-2026-11-03.md`)
- Navigation: add Business AIOS as first item, order Services before Approach, move Training out of the top nav (still in footer and on Services)
- Banner now points to `/business-aios/`; Business AIOS and From Prompt to Autopilot added to every footer
- Home page rebuilt: new hero, video 1, what changes, two ways to get yours, merged frameworks section, "we run on ours"
- Services: new Business AI Operating System service first, Radar repositioned, training anchor
- Approach: new "Where the Business AI Operating System fits" section
- Cross-links from How HAS runs, P2A, Training, About and all sector pages
- New insight: What is a Business AI Operating System?
- Sitemap and llms.txt updated

## 2026-11-03

- Business AIOS page: add video 3

## 2026-11-03

- Business AIOS page: own video thumbnails, two per row, captions off
- Business AIOS page: use the thumbnail's own play button

## 2026-11-03

- Business AIOS page: add video 2

## 2026-11-03

- Business AIOS page: add video 1

## 2026-11-03

- Business AIOS page: videos first, any-team context, two-route CTA
- Business AIOS page: left-align route cards

## 2026-11-02

- Business AIOS page: captions hint and made-by-our-AIOS note

## 2026-11-02

- Add Business AIOS explorer page (unlinked, noindex, for review)
- Business AIOS page: fit explorer below header, phone card, embed mode
- Business AIOS page: one button on phones

## 2026-10-29

- Partners page: add Integrate as fourth model

## 2026-10-29

- Partners page: founder section, fuller offer, commercial terms line

## 2026-10-29

- Add partners page (unlinked, for review)

## 2026-10-27

- SITE_RULES: drop the retired /dashboard/ page from the page map

## 2026-10-27

- Remove the internal operations dashboard page (superseded by the private Command Centre)

## 2026-10-14

- Board page renamed Board and Advisory profile; board CV v3 with profile link; new unlisted operating partner page and CV

## 2026-10-13

- NED profile: broader role interests, Stepping Up dates, education, CV link cache-busting

## 2026-10-13

- Board CV: Stepping Up mentoring dated from January 2023

## 2026-10-07

- Board profile: AI Oversight Board and Climate Change Board details; CV refresh

## 2026-10-07

- Add unlisted NED profile page (noindex)
- Rebalance NED profile page: broader board positioning, roles split, planning AI result, colleague quotes
- NED profile: add M&A, carve-out and venture capital experience; two more colleague quotes
- NED profile: tighten people and culture line
- NED profile: critical pass fixes (Kaltura date, Verimatrix wording, roles, CTA interests and time commitment)
- NED profile: add technology boards; minimal header and footer
- NED profile: acquisitions in pounds
- NED profile: name in header instead of HAS logo
- NED profile: board CV download
- NED profile: align CV button
- NED profile: add Somerford Tech, roles in date order, updated CV
- NED profile: remove years-of-experience figure; CV updated
- Board profile: digital, AI and cyber positioning; international and investor sections; board CV v2

## 2026-09-18

- Rework From Prompt to Autopilot for the launch
- Inline the BAIOS panels so they use the site webfont
- Move the Lumen daily-brief mock into the HAS palette
- Stop the footer logo overflowing on narrow screens
- Let the delivery team grid collapse on mobile
- Let the BAIOS diagrams pan on narrow screens
- Settle on Business AI Operating System, and rebuild the explainer carousel
- Align Meet Lumen page with HAS header, footer and palette
- Offset Meet Lumen scroll targets for sticky HAS header
- Remove doubled scroll offset on Meet Lumen persona panel
- Add How HAS runs page with HAS BAIOS carousel
- How HAS runs: team-building framing and dashboard mock-ups
- Pair How HAS runs with Lumen as the two worked examples
- Finish the naming pass on the How HAS runs page
- Reword the worked-examples section

## 2026-07-16

- Add FPA persona-section preview page (dev staging, for John review)
- Add FPA persona-section preview page (dev staging, for John review)
- Update FPA preview: add expanded FAQ section
- Complete all persona cards (CEO, Finance, Operations, Customer, People, IT) with images
- Rework card visuals to on-brand system previews; rewrite Customer (implementation+support) and IT (two clear parts)
- Add hidden WAC partner enablement page at /wac/ with WAC logo

## 2026-07-07

- Add hidden Meet Lumen preview page under from-prompt-to-autopilot

## 2026-07-07

- Add From Prompt to Autopilot page, webinar hub, platform files and site-wide improvements
- Accept newsletter submissions in forms function
- Fix register button contrast, lead training with FPA, add imagery to programme page

## 2026-03-19

- Initial repository setup
- Folder structure, documentation files, and .gitignore created
- No HTML pages yet — build phase commencing
