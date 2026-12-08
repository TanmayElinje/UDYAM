# UDYAM Site

This repo holds the web pages for UDYAM, the C-DAC Kharghar student project pitching event. It is hosted on GitHub Pages.

| Page | URL | Who uses it |
|---|---|---|
| Project Showcase | `https://<user>.github.io/<repo>/` | Everyone; the stall QR codes open it |
| Stall QR codes (print) | `…/qr.html` | Organisers, before Day 1 |
| Panel Feedback | `…/feedback/` | Panelists on Day 2 (needs the event PIN) |

```
index.html          Showcase page
qr.html             Printable stall QR codes
projects.js         Project data: the ONLY file to edit for content
feedback/index.html Panel Evaluation & Industry Engagement form
apps-script/Code.gs Backend for the feedback form (runs in Google Apps Script, not on Pages)
```

## One-time setup

### 1. GitHub Pages
In the repo, go to **Settings → Pages**, choose **Deploy from branch**, and select `main` / root. The site address appears there after about a minute.

### 2. Feedback backend (Google Sheet)
1. Create a Google Sheet named **UDYAM – Panel Responses**.
2. Open **Extensions → Apps Script** and replace the code there with `apps-script/Code.gs`.
3. Go to **Project Settings → Script properties** and add the key `PIN` with your event PIN as the value. The PIN is kept here, not in the code, because this repo is public.
4. Click **Deploy → New deployment**. Choose the type **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone**, then click **Deploy**. Allow the permissions it asks for.
5. Copy the Web app URL, which ends in `/exec`, into `CONFIG.endpoint` in `feedback/index.html`. Commit and push.

## Event timeline

**After finalist selection (6–8 teams)**
1. Collect each team's demo video link (YouTube unlisted, or Google Drive shared as "Anyone with the link") and an optional GitHub link.
2. Fill in `projects.js` with one block per team and delete the sample blocks. Commit and push.
3. Check every card and video on a phone.
4. Open `…/qr.html` on the live site, print it, and put one label at each stall. Scan each label to confirm it opens the right card.

**After Day 1 voting**
5. In `projects.js`, set `finalist: true` for the 5 Pitch Day teams. Commit and push. The feedback form's project list updates automatically.
6. Submit one test response, check that it appears in the Sheet, then delete that row.
7. Share the `…/feedback/` link and the PIN with panelists only.

**Day 2**
- Responses land in the Sheet, one row per panelist per project. If a panelist submits again for the same project, the new answers replace the old row.
- Keep printed Panel Evaluation Forms (Annexure B) as a backup in case of network problems.

## Notes
- Everything in this repo is public. Leave `members: []` or `code: ''` empty for any team that shouldn't have those shown publicly.
- Don't change a project's `id` after printing its QR code, or that code will stop pointing to its card.
- `qr.html` loads its QR library from a CDN, so open it online.
- If you edit `Code.gs` later, go to **Deploy → Manage deployments → Edit → New version**. This keeps the Web app URL the same.
