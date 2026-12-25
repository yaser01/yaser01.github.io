# yaser01.dev

Personal site of Yasser Milato, CTO & Software Engineer. English and Arabic, dark and light.

Live at **https://yaser01.dev**. Plain HTML, CSS and JavaScript on GitHub Pages, with no build step: pushing to `main` updates the site.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

```
index.html                  the page, with its English text
assets/i18n.js              all text, English and Arabic
assets/style.css            styles; colours are at the top
assets/main.js              language, theme, menu, dial, live GitHub numbers
assets/portrait.webp        cut-out portrait in the hero
assets/social-preview.png   image shown when the link is shared (1200 x 630)
assets/fonts/               Inter and Cairo (SIL Open Font License)
assets/Yasser-Milato-*.pdf  the CVs behind the download button
assets/avatar.png, logo.png, logo_circular.png   originals the smaller images were made from
```

## Change the text

Each key in `assets/i18n.js` matches a `data-i18n` attribute in `index.html`. Change the text in both languages there, and the English text in `index.html` too, because that is what search engines and visitors without JavaScript see.

## Update the career timeline

- **Events under the dial:** `events` in `assets/i18n.js`, one per year and language. A year with no event shows the latest one before it.
- **Rings:** the `data-from` and `data-to` attributes on each `.arc` in `index.html`, as decimal years. `2025.25` is April 2025, and `now` follows today's date. The rings appear twice, in the hero and beside the work.

## Live numbers

`main.js` reads downloads and stars of MKV Muxing Batch GUI from the GitHub API and keeps them for an hour. The numbers written in `index.html` and at the top of `main.js` are only shown if GitHub does not answer.

## Replace the CVs

Overwrite `assets/Yasser-Milato-en.pdf` and `assets/Yasser-Milato-ar.pdf`, keeping the names.
