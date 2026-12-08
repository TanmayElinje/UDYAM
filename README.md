# UDYAM Site

This repo holds the web pages for UDYAM, the C-DAC Kharghar student project pitching event. The pages are hosted on GitHub Pages, and the data lives in a Google Sheet behind a small Apps Script backend.

| Page | URL | Who uses it |
|---|---|---|
| Project Showcase | `https://<user>.github.io/<repo>/` | Everyone; the stall QR codes open it |
| Exhibition Voting | `…/voting/` | C-DAC employees on Day 1: enter a 6-digit ID and rank their top 5 |
| Panel Feedback | `…/feedback/` | Panelists on Day 2 (needs the event PIN) |
| **Admin** | `…/admin/` | Organisers only: results, voting times, teams, votes, feedback, settings |
| Stall QR codes (print) | `…/qr.html` | Organisers, before Day 1 |

```
config.js           The Apps Script Web app URL: the ONLY thing to edit in this repo
index.html          Showcase
voting/             Day 1 ranked ballot (live countdown, opens and closes on schedule)
feedback/           Day 2 Panel Evaluation & Industry Engagement form
admin/              Admin dashboard
qr.html             Printable stall QR codes plus a "Vote here" poster
assets/             Shared design (site.css) and helpers (app.js)
apps-script/Code.gs Backend (runs in Google Apps Script, not on Pages)
```

Teams, event text, voting times and the panel PIN are all **edited on the admin page**. Changes go live immediately, with no commit or push needed.

## One-time setup

### 1. Backend (Google Sheet)
1. Create a Google Sheet named **UDYAM – Data**.
2. Open **Extensions → Apps Script** and replace the code there with `apps-script/Code.gs`. Save.
3. Choose `setup` in the function dropdown and click **Run**. Allow the permissions it asks for. This creates the tabs **Config**, **Votes** and **Panel Feedback**.
4. Go to **Project Settings → Script properties** and add two properties:
   - `ADMIN_USER`: the admin username
   - `ADMIN_PASSWORD`: a strong password. Share it only with the organisers.
5. Click **Deploy → New deployment**. Choose the type **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone**, then click **Deploy**.
6. Copy the Web app URL, which ends in `/exec`, into `config.js`. Commit and push.

### 2. GitHub Pages
In the repo, go to **Settings → Pages**, choose **Deploy from branch**, and select `main` / root.

### 3. First login
Open `…/admin/` and sign in. Then:
- **Teams:** add the 6–8 exhibition teams with title, course, members, problem, solution, tech stack, demo video link and code link.
- **Settings:** set the event text and the panel PIN.
- **Overview:** set the voting window (opens and closes).

## Event timeline

**Before Day 1**
- Check every team card and video on the showcase, using a phone.
- Print `…/qr.html` (one label per stall, plus the "Vote for your top 5" poster) and scan each label to check it.
- Test voting: on the admin page, press **Open now**, cast one vote with a test ID, check it under **Votes**, delete it, then set the real voting window.

**Day 1 – Exhibition**
- Employees open the voting page, enter their 6-digit ID, rank their top 5 teams and submit. Each ID can vote once.
- The voting page opens and closes on its own at the scheduled times and shows a live countdown.
- On the admin page you can:
  - press **+15 min**, **+30 min** or **+1 hour** to extend voting, or **Close now** to end it;
  - watch the live **Results**, which only the admin can see. Teams are ordered by most 1st-place votes, then 2nd-place, and so on, and ties are flagged. You can download the results as a CSV;
  - delete suspicious ballots under **Votes**.
- After voting closes, press **Make top 5 the Pitch Day finalists** on the admin page, then **Save**.

**Day 2 – Pitch**
- Share the `…/feedback/` link and the PIN with panelists. The form lists only the finalist teams.
- Read the responses under **Panel feedback** on the admin page. The raw data is in the Sheet's **Panel Feedback** tab.

## Notes
- **Admin security:** the admin password is checked by the server on every request. Wrong attempts are slowed down. The browser forgets the login when the tab is closed. Results and the panel PIN are never sent to the public pages.
- **Voting security:** IDs aren't checked against a list of employees. Anyone could type an unused 6-digit number, or a colleague's ID. Every ballot is logged with its time under **Votes**, so suspicious entries can be deleted before the finalists are set.
- Ballots store team link ids, so renaming a team on the admin page is safe. Deleting a team removes it from the results.
- A team's link id (`#…`) is fixed when it's first saved. It's what the printed QR codes point to.
- Everything in this repo is public. Secrets (the admin password and the PIN) live only in Apps Script and the Sheet.
- If you edit `Code.gs` later, go to **Deploy → Manage deployments → Edit → New version**. This keeps the URL the same.
