# Parker's Room · interactive portfolio

A pixel-art bedroom you explore with a TV remote. Live at **https://parkerdingle.github.io/Portfolio-Website/**.

- **TV**: projects. Click it to zoom in, flip channels with ▲ ▼ or the arrow keys.
- **VHS tapes** under the TV: work experience. The label shows role and dates; play a tape for the highlights.
- **Letterman jacket**: Georgia Southern education, plus club patches.
- **Trophies**: certifications.
- **Flip phone** on the floor: contact links and the resume.
- **Whiskey**: pet him.
- **Plant**: water it and it grows. The monstera grows with the *space colonization* algorithm (a tree-growing method used in games): new stalks grow toward scattered points of light in the corner, and each ends in a leaf that faces up and out. A flowering vine also spills over the side of the pot, trails across the floor to the wall, then climbs up the left side of the plant and on up beside the calendar, and a second vine spills over the front of the pot and only trails across the floor; it's grown with an *L-system* (string-rewriting rules, the other classic way games grow plants). Both are fully grown after 8 waterings (or sooner if the monstera runs out of room), then the monstera blooms and everything stops growing. Every visitor's plant grows a little differently, and it remembers its size on their browser. Add `?plant=reset` to the address to start yours over, or `?plant=8` to see it fully grown.
- **Posters**: hover for a movie-ticket card, click for both films with links to IMDb.
- **Door**: asks visitors to rate the site (1 to 5 stars, plus an optional comment). After someone has opened a few things, a small note also asks once.
- The window, sky and lighting follow the visitor's local time. The light switch turns the lights off.
- Phones and tablets get their own layout: upright phones show a name card on top and a remote along the bottom; sideways phones and tablets get the remote down the right side.
- Every sound is synthesized in the browser, so there are no audio files.

## Change the text

Everything you read in the room lives in **`js/content.js`**. Open it on GitHub, click the pencil, edit, and commit. The site updates in about a minute.

- New project: copy one block inside `channels`, give it the next `num`, and change the text.
- Links: put a full `https://` address in `links`. Leave the list empty to hide links.
- Tableau Public dashboards: set `embed: { type: "iframe", url: "<your Tableau Public link>" }` on a channel, and a **WATCH LIVE** button appears on the TV.
- New resume: replace `assets/Parker_Dingle_Resume.pdf` with a file of the same name.

## Collecting ratings

Out of the box, a rating opens the visitor's email app with the stars and comment filled in, addressed to you; they still have to press send. Two ways to get every rating automatically:

**Google Sheet + email (free, keeps every rating):**
1. Make a new Google Sheet called "Portfolio ratings".
2. In the sheet, open **Extensions → Apps Script**, delete what's there, paste in `tools/ratings-apps-script.gs`, and save.
3. Click **Deploy → New deployment**, pick **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone**, and deploy. Allow the permissions Google asks for.
4. Copy the web app URL (it ends in `/exec`) into `rating.formEndpoint` in `js/content.js`.

Each rating then adds a row to the sheet (time, stars, comment, name) and emails you.

**Formspree (quicker, 50 a month):** make a free form at formspree.io and paste its address (`https://formspree.io/f/...`) into `rating.formEndpoint`. Ratings are emailed to you and kept in Formspree for 30 days.

## Publishing

Every push to `main` deploys the site to GitHub Pages through `.github/workflows/static.yml`; it's live about a minute later. Edit a file on GitHub (pencil icon), commit, and that's it.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/style.css` | Styles |
| `js/content.js` | **All the words**: edit this one |
| `js/app.js` | How the room behaves |
| `js/layout.js` | Object positions and the click map, generated from the art |
| `assets/` | Room art (day, golden hour, night), the remote sprite, fonts, resume |
| `og.png` | The picture shown when the link is shared |
| `tools/` | Python scripts that draw the pixel art (needs numpy and Pillow) |

Fonts: VT323 and Silkscreen, both under the SIL Open Font License (see `assets/fonts`).
The two posters are original artwork inspired by *John Wick* and *Tron: Legacy*. They are not the films' posters.
