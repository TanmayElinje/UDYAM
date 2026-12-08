# UDYAM Site

This repo holds the web pages for UDYAM, the C-DAC Kharghar student project pitching event. It is hosted on GitHub Pages.

| Page | URL | Who uses it |
|---|---|---|
| Project Showcase | `https://<user>.github.io/<repo>/` | Everyone; the stall QR codes open it |
| Stall QR codes (print) | `…/qr.html` | Organisers, before Day 1 |
| Exhibition Voting | `…/voting/` | C-DAC employees on Day 1: rank their top 5 (employee ID, one vote each) |
| Panel Feedback | `…/feedback/` | Panelists on Day 2 (needs the event PIN) |

```
index.html          Showcase page
qr.html             Printable stall QR codes
projects.js         Settings + project data: the ONLY file to edit for content
voting/index.html   Day 1 vote: rank exactly 5 projects, 1st to 5th
assets/site.css     Shared design (dark theme)
feedback/index.html Day 2 Panel Evaluation & Industry Engagement form
apps-script/Code.gs Backend for voting + feedback (runs in Google Apps Script, not on Pages)
```

## One-time setup

### 1. GitHub Pages
In the repo, go to **Settings → Pages**, choose **Deploy from branch**, and select `main` / root. The site address appears there after about a minute.

### 2. Backend (one Google Sheet for both voting and feedback)
1. Create a Google Sheet named **UDYAM – Responses**.
2. Open **Extensions → Apps Script** and replace the code there with `apps-script/Code.gs`. Save.
3. Choose `setup` in the function dropdown and click **Run**. Allow the permissions it asks for. This creates the tabs **Employees**, **Votes**, **Results** and **Panel Feedback**.
4. Go to **Project Settings → Script properties** and add the key `PIN` with your event PIN for panelists as the value.
5. Click **Deploy → New deployment**. Choose the type **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone**, then click **Deploy**.
6. Copy the Web app URL, which ends in `/exec`, into `EVENT.endpoint` in `projects.js`. Commit and push.

### 3. Voter list
Paste all eligible employee IDs into the **Employees** tab, with IDs in column A and names in column B (names are optional and are shown in the thank-you message). Format column A as **Plain text** first, so IDs with leading zeros keep them.
- Only IDs on this list can vote. If the tab is left empty, any ID is accepted, which isn't recommended.

## Event timeline

**After finalist selection (6–8 teams)**
1. Collect each team's demo video link (YouTube unlisted, or Google Drive shared as "Anyone with the link") and an optional GitHub link.
2. Fill in `projects.js` with one block per team and delete the sample blocks. Commit and push. The showcase and the voting page both read from this list.
3. Check every card and video on a phone.
4. Open `…/qr.html` on the live site, print it, and put one label at each stall. Scan each label to confirm it opens the right card.
5. Cast one test vote with your own ID and check that it appears in **Votes** (as Rank 1–5) and in **Results**. Then delete that row from **Votes**.

**Day 1 – Exhibition (12 PM – 4 PM)**
- Share the `…/voting/` link, or a QR code for it, at the venue.
- At 4 PM, add the script property `VOTING_CLOSED` = `true`. Any vote sent after that is rejected.
- The **Results** tab shows, for each project, how many employees ranked it 1st, 2nd, 3rd, 4th and 5th. Projects are ordered by the most 1st-place votes; a tie on that is decided by 2nd-place votes, then 3rd, and so on. It also shows the total number of voters. The top 5 go to Pitch Day.
- The QR sheet also prints a large **"Vote for your top 5"** poster that links to the voting page. Put it up at the venue.

**After Day 1 voting**
- In `projects.js`, set `finalist: true` for the 5 Pitch Day teams. Commit and push. The feedback form's project list updates automatically.
- Submit one test feedback response, check it, and delete that row.
- Share the `…/feedback/` link and the PIN with panelists only.

**Day 2 – Pitch**
- Feedback lands in **Panel Feedback**, one row per panelist per project. If a panelist submits again for the same project, the new answers replace the old row.
- Keep printed Panel Evaluation Forms (Annexure B) as a backup in case of network problems.

## Notes
- Everything in this repo is public. Leave `members: []` or `code: ''` empty for any team that shouldn't have those shown publicly.
- **Voting security:** employee IDs aren't secret, so someone who knows a colleague's ID could vote as that colleague. The Votes tab records every vote with its time, so anything unusual can be checked. If this matters, ask voters to vote in person at a desk where IDs are checked.
- Votes store project titles. Don't rename a project in `projects.js` after voting starts.
- Don't change a project's `id` after printing its QR code, or that code will stop pointing to its card.
- `qr.html` loads its QR library from a CDN, so open it online.
- If you edit `Code.gs` later, go to **Deploy → Manage deployments → Edit → New version**. This keeps the Web app URL the same.
