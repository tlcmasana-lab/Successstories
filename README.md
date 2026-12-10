# AU TLC – Faculty Development Analytics (v2, built on your real data)

Static web app (HTML/CSS/vanilla JS) · ECharts · Supabase · jsPDF · PptxGenJS · SheetJS. No build step; libraries are vendored in `js/vendor/`.

## What it reads
1. **Moodle Course Report** (.xlsx/.csv): category, course short/full name, CPD points, presenter, provider type, delivery. Master/template (`MasterCourses`, `SP-Master Courses`) and test/duplicate courses are skipped. Presenter names are merged (e.g. "Dr Mahinour" = "Dr. Mahinour Amin"); FutureLearn / Digital Education Council are providers, not facilitators.
2. **Microsoft Forms satisfaction survey** (.xlsx recommended, .csv ok): every submission = one attendance + one feedback record. Likert answers map to 1–5. Comments become anonymous "Success Stories".

## Run
`python3 -m http.server 8000` → http://localhost:8000. It starts with your two uploaded files already imported (demo mode, browser storage).
To go live: create a Supabase project → run `supabase/schema.sql` → add a staff user → put URL + anon key in `js/config.js` → Settings → sign in. Remove `js/seed.js` before hosting publicly (it contains faculty emails).

## Updating over time
**Import / Update Data**: drop the new Course Report and/or survey exports. Courses match on short name (update/add); survey rows match on email + completion time (no duplicates). Pick the semester for new courses in the preview. In Supabase mode all open dashboards refresh live.

## Definitions (what the data supports)
- Participants = unique faculty with survey feedback · Sessions = live Moodle offerings · PD Opportunities = distinct course titles · PD Points = CPD points offered · Satisfaction = % satisfied/very satisfied · Learning Impact = % agree "I learned something useful".
- **Not in the files, so not reported:** PD hours, registrations/attendance rate, department comparison, session dates for Moodle courses. The Data Quality chart and Data Notes page show the gaps.
- Programme mapping uses editable rules in `js/config.js` (`PROGRAM_RULES`); change a course's programme under Course Offerings.
- Arabic text is lost as "???" in the CSV export – export the survey as .xlsx to keep it.

## Photo & video galleries

Open **Media Gallery** in the sidebar and choose **+ Add photos / video**.

- **Photos**: select several files at once (resized automatically) or paste an image link.
- **Videos**: paste a YouTube, Vimeo, Microsoft Stream / SharePoint, `.mp4` / `.webm` or HLS `.m3u8` link, or an `<iframe>` embed code. With Supabase you can also upload a video file.
- Tag each item to an event (course offering) or leave it as General; mark items **Featured** to show them first.
- Media appears automatically inside **Success Stories** (photo mosaic after the themes, video band between the voices and suggestions), and in the PDF (Event Gallery page + video links) and PowerPoint (gallery slide + video links).
- Demo mode keeps resized photos in the browser (limited space) and videos must be links. Run the updated `supabase/schema.sql` (adds the `media` table) to store files in Supabase Storage.
- Microsoft Stream/SharePoint videos must allow embedding for the viewer; staff outside the sharing group will be asked to sign in.
