# Phleng CD deck

A 3D CD player, equalizer and amplifier in your browser. It plays your own audio files and folders, or albums from YouTube, as CDs you take out of their cases and put in the tray.

## Open it (Windows)

1. Install Python 3 from https://www.python.org.
2. On this page choose **Code**, then **Download ZIP**, and unzip it.
3. Double-click `Phleng CD deck.pyw`. The deck opens by itself, with no command window.

Use Brave, Chrome or Edge, with an internet connection. Audio you add stays on your computer, and your CDs are remembered by your browser, not in this folder.

## Put it on a website

The same folder works as a website on [Vercel](https://vercel.com). Import this repository there and press **Deploy**; no settings are needed. `api/yt.js` takes the place of `server.py`, and `.vercelignore` keeps the Windows files off the public site.

## Use it

- **Insert CD**: choose audio files, a folder, or a YouTube link. The blank CD in the box does the same.
- **By hand**: click a CD in the box, click its case to open it, drag the disc onto the tray (or click it), then press the tray. Drag it back the same way after pressing the eject button.
- **Arrange the box**: drag a CD along the shelf, or to the other floor. In the Insert CD list, Alt and an arrow key does the same.
- **YouTube**: press **Share** once when the browser asks. That turns on the displays, the equalizer and the disc for the whole visit. Keep the small speaker window open; the sound comes out there. If you say no, YouTube simply plays on its own.
- **Equalizer in the side panel**: click it once to unlock it, then drag or scroll a band.
- **Covers and disc**: read live from each YouTube video. If the video shows a turning disc behind the covers, the deck films one turn while you add the CD (about 20 seconds, silent, after you press Share) and rebuilds the whole disc. Then the album plays. Add the same link again to retry. When there is no back cover, one is designed from the front. You can also use photos of your own front, back and disc.

## Files

- `index.html`: the page and its styling
- `deck.js`: discs, playback, equalizer and amplifier
- `test/`: small checks, run with `node test/cards.mjs` (covers) and `node test/shelf.mjs` (the order of the CDs)
- `scene.js`: the 3D hi-fi, CD box, disc and rooms
- `covers.js`: optional and not included; a picture for the disc logo. The deck draws its own without it
- `speaker.html`: the small window that plays YouTube's sound after the equalizer
- `server.py`: local server, YouTube video details
- `deck.ico`: the app icon

## Artwork

No album art is stored here: covers and discs are read from YouTube on each person's own computer and belong to their owners.
