# UDYAM Site

This repo holds the web pages for **UDYAM**, the C-DAC Kharghar student project pitching event. The pages are hosted on GitHub Pages and work on phones. The data lives in a Google Sheet behind a small Apps Script backend.

**Live site: https://tanmayelinje.github.io/UDYAM/**

| Page | Link | Who uses it |
|---|---|---|
| Project Showcase | [tanmayelinje.github.io/UDYAM/](https://tanmayelinje.github.io/UDYAM/) | Everyone; the stall QR codes open a team's card |
| Exhibition Voting (Day 1) | [/voting/](https://tanmayelinje.github.io/UDYAM/voting/) | C-DAC employees: enter a 6-digit ID and rank their top 5 |
| Panel Feedback (Day 2) | [/feedback/](https://tanmayelinje.github.io/UDYAM/feedback/) | Expert panel (needs the event PIN) |
| **Admin Dashboard** | [/admin/](https://tanmayelinje.github.io/UDYAM/admin/) | Organisers only (sign-in required) |
| Stall QR codes (print) | [/qr.html](https://tanmayelinje.github.io/UDYAM/qr.html) | Organisers, before Day 1 |

```
config.js           Apps Script Web app URL: the ONLY setting in this repo
index.html          Showcase
voting/             Day 1 ranked ballot
feedback/           Day 2 Panel Evaluation & Industry Engagement form
admin/              Admin dashboard
qr.html             Printable stall QR codes plus a "Vote for your top 5" poster
assets/site.css     Shared design (dark theme, mobile layouts)
assets/app.js       Shared helpers (backend calls, countdowns, live refresh)
apps-script/Code.gs Backend (runs in Google Apps Script, not on Pages)
```

Teams, event text, the voting window and the panel PIN are all **edited on the admin page**. Changes reach every open page automatically, with no commit or push needed.

## Features

### Showcase
- A card for each team: course, members, problem, solution, tech stack, demo video (YouTube or Google Drive link plays inline) and a code link.
- Course filter chips. A banner follows the voting window: opens in…, open with a countdown, or closed.
- A stall QR code opens the page scrolled to that team's card, highlighted with "You're at this stall".

### Voting (Day 1)
1. **Enter a 6-digit employee ID.** The ID is checked as soon as the 6th digit is typed:
   - "✓ ID accepted";
   - or "✕ This employee ID has already voted", with the box turning red and Submit blocked.
2. **Rank the top 5.** Tap teams in order of preference: the first tap is #1. Reorder with ↑ or remove with ✕.
3. **Submit.** After a confirmation, a thank-you screen with confetti shows the voter's ranking as cards (1st to 5th). That's the end; no further action.
- The ballot only appears while voting is open. Before that it shows a countdown to opening; afterwards, "Voting has closed". A live "closes in …" timer runs while it's open.
- **One vote per employee ID**, enforced by the server. IDs are not checked against an employee list. Any device can be used, including a shared one at the venue.

### Panel feedback (Day 2)
- The Panel Evaluation & Industry Engagement form (same fields as the printed Annexure B): observations, engagement interest, level of interest, contact, overall recommendation and comments.
- It lists only the teams marked as **finalists** and needs the event PIN.
- One response per panelist per project. Submitting again updates the earlier response.

### Admin dashboard
- **Sign-in** with the admin account (see setup). The login is forgotten when the tab is closed.
- **Overview:**
  - voting window state and countdown; opening and closing times; **Open now**, **+15 min**, **+30 min**, **+1 hour**, **Close now**;
  - counts of voters, teams, finalists and panel responses.
  - the **panel feedback PIN**, with whether the form is open, a **Copy** button and **Change**, which jumps to Settings.
- **Results** (only visible here): each team's 1st, 2nd, 3rd, 4th and 5th-place vote counts.
  - Ordered by most 1st-place votes, then 2nd-place, and so on. Ties are flagged, and a dashed line marks the top-5 cut-off.
  - Download as CSV.
  - **Make top 5 the Pitch Day finalists**, then **Save**.
- **Teams:** add, edit, reorder, delete or mark as finalist. Each team is a collapsible card.
- **Votes:** every ballot with time, ID and ranks. Search by ID, and delete suspicious ballots.
- **Panel feedback:**
  - **Download PDF** for each team: an A4 PDF with a summary of recommendations, interest levels and engagement offers, then every panelist's full response, with page numbers. Ready to send to the team. Non-Western characters (e.g. Hindi, emoji) show as `?` in the PDF; the CSV and the Sheet keep the full text.
  - **All feedback (CSV)** for the organisers.
  - All responses below, filterable by project.
- **Settings:** event title, subtitle, edition line and the panel PIN.

### Live updates (no reload needed)
| Page | Refreshes | What updates |
|---|---|---|
| Admin | every 5 s | Ballots, results, panel feedback. Unsaved edits are kept. |
| Voting | every 15 s | Extend, close or reopen, and team edits. The voter's picks are kept. |
| Showcase | every 30 s | Voting banner and team cards (repainted only when they change). |
| Panel feedback | every 30 s | Finalist list. |

Every page also refreshes immediately when its tab is shown again. Background refresh pauses while a tab is hidden.

## One-time setup

### 1. Backend (Google Sheet + Apps Script)
Use a **personal Gmail account**. Work Google accounts (Google Workspace) often block the "Anyone" access setting.

1. Create a Google Sheet named **UDYAM – Data**.
2. Open **Extensions → Apps Script** and replace the code there with `apps-script/Code.gs`. Save.
3. Choose `setup` in the function dropdown and click **▶ Run**. Allow the permissions: **Advanced → Go to (project) (unsafe) → Allow**. The "unverified app" warning is normal for your own script. This creates the tabs **Config**, **Votes** and **Panel Feedback**.
4. Go to **⚙ Project Settings → Script properties** and add two properties:
   - `ADMIN_USER`: the admin username
   - `ADMIN_PASSWORD`: a strong password. Share it only with the organisers.
5. Click **Deploy → New deployment**. Choose the type **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone** (not "Anyone with Google account"), then click **Deploy**.
6. Copy the Web app URL, which ends in `/exec`, into `config.js`. Commit and push.

To check it works, open the `/exec` URL in a browser. It should show JSON starting with `{"ok":true,…}`, not a Google sign-in page.

### 2. GitHub Pages
The repo must be **public**; a free account can't serve Pages from a private repo. In the repo, go to **Settings → Pages → Deploy from a branch**, and select `main` / root.

### 3. First login
Open `/admin/` and sign in. Then:
- **Teams:** add the 6–8 exhibition teams.
- **Settings:** set the event text and the panel PIN.
- **Overview:** set the voting window (opens and closes).

## Updating the backend later
After any change to `apps-script/Code.gs`:
1. Paste the new code into the Apps Script editor and save.
2. Go to **Deploy → Manage deployments**, click **✏ Edit**, set **Version: New version**, then click **Deploy**.

Don't use "New deployment": that creates a new URL, and `config.js` would need changing.

## Event checklist

**Before Day 1**
- [ ] Teams added and checked on the showcase, using a phone (cards, videos, links).
- [ ] Print `/qr.html` once the team list is final. You get one label per team plus the "Vote for your top 5" poster. Scan a few labels to check them. If no teams exist yet, the page says so and shows only the poster.
- [ ] Test vote: press **Open now** on the admin page, vote with a test ID, and check **Votes** and **Results**. Retype the same ID to see the "already voted" warning. Then delete the test ballot.
- [ ] Set the real voting window, or press **Close now** until the event.
- [ ] Test feedback: set the PIN, tick one team as finalist, submit one response, check **Panel feedback**, then delete that row in the Sheet's **Panel Feedback** tab.

**Day 1 – Exhibition**
- [ ] Display the voting poster or QR code at the venue. Voting opens and closes automatically at the scheduled times.
- [ ] Watch **Results** on the admin page. Extend or close voting if needed. Delete suspicious ballots under **Votes**.
- [ ] After closing, click **Make top 5 the Pitch Day finalists**, then **Save**. If there's a tie at 5th place, the organisers decide.

**Day 2 – Pitch**
- [ ] Share `/feedback/` and the PIN with panelists only.
- [ ] Read the responses under **Panel feedback**, then download each team's PDF and send it to them. The raw data is in the Sheet's **Panel Feedback** tab. Keep printed Annexure B forms as a backup.

## Notes
- **Admin security:** the password is checked by the server on every request, and wrong attempts are slowed down. Results and the panel PIN are never sent to public pages.
- **Voting security:** without an employee list, anyone could type an unused 6-digit number or a colleague's ID. Every ballot is logged with its time under **Votes**, so suspicious entries can be deleted before setting finalists.
- **Already-voted check:** this check can tell anyone whether a given ID has voted. It reveals nothing else: no rankings and no results.
- **Team ids:** ballots store each team's link id, so renaming a team is safe. Deleting a team removes it from the results.
- **QR codes:** a team's link id (`#…`) is fixed when the team is first saved, and the printed QR codes point to it.
- **What's public:** everything in this repo. Secrets (the admin password and the PIN) live only in Apps Script and the Sheet.
- **After a code push:** GitHub Pages may let browsers keep the old version for up to about 10 minutes. Admin changes (teams, times, votes) are always live.
