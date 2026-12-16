# Pinky Promise

An illustrated notebook-page keepsake for writing small promises with someone special.

**Live demo:** https://astafofo.github.io/pinky-promise/

## Features

- Add up to eight promises from gentle suggestions or write your own; include optional dates.
- Add two names, personal notes, signatures, and a hand-drawn margin doodle.
- Animate the illustrated pinkies linking together.
- Share a personalized link, download a PNG certificate, or print the notebook page.
- Recipients can accept or decline locally; their response is not sent back or synchronized.
- Creator drafts save in browser storage. No account or service is used.

## Technology

HTML, CSS, vanilla JavaScript, and original SVG illustrations. Schoolbell and Patrick Hand are optional free Google Fonts. No build process or packages are required.

## Usage

Open `index.html` in a modern browser or serve this folder as static files. Add two names, choose a suggested promise or write one, and optionally set its date. Add a note, choose a doodle, and sign the page. Select **Send this promise** to share a link. The recipient can make a local choice on their copy of the page.

## GitHub Pages

Create a public repository and upload the contents of this folder to its `main` branch. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

## Limitations and privacy

Names, promises, notes, and signatures are encoded in a readable URL fragment, not encrypted. Anyone with the link can read them; avoid sensitive details. Promise acceptance or decline is only shown in the recipient's current browser and is not transmitted to the sender. Creator drafts use local storage and do not sync across devices. Printing uses the browser's print dialog; certificate export is rendered locally.

## License

MIT License. See [`LICENSE`](LICENSE). Original source and illustrations are copyright (c) 2026 Astafofo.
