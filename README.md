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

- **First visit**: a welcome and a short tour in fifteen steps (it also shows moving and choosing decks and the side panel), only for somebody who was never here before; each step waits until you have done it in the room. The **?** button shows it again.
- **Insert CD**: choose audio files, a folder, or a YouTube link. A playlist link becomes one CD, each video a song (up to 100; public or unlisted). The blank CD in the box does the same.
- **Save songs you love**: ♡ Save under the hi-fi, or the heart beside a song in the list (or F). They go onto your own CD, **My favourites**, which is made with the first one; out of a long album video only that song is played. Press the heart again to take a song off. Songs from your own files can't be saved there yet.
- **Mixtape**: in Insert CD, paste YouTube songs one after another, put them in order and burn them onto one CD. **Add songs to this CD** in the panel does the same for a CD with one song or a playlist. The songs keep playing from YouTube; nothing is downloaded.
- **Look through your albums while one plays**: click any other CD in the box. The music goes on while you read its songs, turn it and open it. **Play this instead** changes the CD; the eject button brings back the one in the player.
- **By hand**: click a CD in the box, press **Open the case**, drag the disc onto the tray (or click it), then press the tray. Drag it back the same way after pressing the eject button.
- **Look at a CD**: click its case to pick it up. Drag to turn it, scroll or pinch to zoom, right-drag (or two fingers) to move it, click it to open or close it, R to straighten it, Esc to put it down. In the open case, click the disc to play it. **Read the back** (or B) starts with the back.
- **Arrange the box**: drag a CD along the shelf, or to the other floor. In the Insert CD list, Alt and an arrow key does the same.
- **The CD cabinet**: your CDs stand in the cabinet under the hi-fi, 120 places besides the 24 in the glass box. Drag a CD to any place, gaps included; every place is remembered.
- **Two rooms**: Modern, a warm living room, and Vintage, after the 1960s architecture of Vann Molyvann. Click a frame on the wall to hang a picture of your own. It stays in your browser and is not uploaded.
- **Three cameras**: Close-up, Normal and Wide, with the camera button at the top left or V. On a computer, moving the mouse over the empty room steers the camera smoothly around the hi-fi (it stands still over every deck, button, knob, CD, frame, and panel, and uses at most 12° each way in Close-up); resting at the left or right edge keeps turning slowly until the limit. Dragging, right-drag sliding, W A S D (when zoomed in close), and scrolling all work and take over at once; on a tablet, one finger turns and two fingers zoom. While the tray or disc moves, or when you add, remove, swap, or reorder a deck with the arrows, the camera glides in smoothly, waits half a second after the movement ends, and glides back to your exact view—any drag, zoom, camera button, or arrow cancels it right away. Both steering and following stay off with `prefers-reduced-motion`. The last camera preset is remembered.
- **Outside**: the Modern room looks out on a town at dusk, the Vintage room on rice fields, sugar palms and hills.
- **Search**: hold ◀◀ or ▶▶ (on the player, in the panel, or the arrow keys) and the player searches through the music, 8 times as fast and after three seconds 24 times; you hear it in short, softer snippets, as on a real CD player. Let go and it plays on. YouTube has to load after each jump, so there you hear fewer of them.
- **Phones**: too small for the hi-fi, so they get a page that says so (`phone.js`, `phone.html`). Tablets and computers get everything.
- **Picture quality**: a computer gets the finest picture (large shadows, reflections in the floor, smoothed edges). Tablets, and computers that fall below 24 pictures a second, get a plainer one by themselves.
- **Sound processor** (third deck, laid out after the Sony TA-E1000ESD): ten sound fields, from Hall 1 to Surround (press a lit one again to switch it off), with room size, wall, seat, center and rear level (MAIN PARAM) and, as on the machine, effect level, reverb time, time and level of the first echoes, density and spread (SUB PARAM); dynamics, tone and width come up when you change them; a parametric equalizer of three bands with four slopes; dynamics, loudness, limiter and mono. MAIN PARAM, SUB PARAM and EQ BAND choose what its two knobs turn. PRESET/USER changes between a field as it comes and your own version. Its display follows the bigger TA-E2000ESD, with the name of the sound field behind the graph: the graph shows the parametric equalizer at 31 frequencies, worked out with the same formulas as the sound, and the text line names what is being turned. The display only shows: everything is done with the buttons and knobs, as on the machine. Double-click a knob to put it back. SAMPLING chooses 32, 44.1 or 48 kHz and lights its lamp; at first the lamp shows what the disc has. Each really filters the sound where such a converter ends: at 32 kHz above 14.5 kHz.
- **Spectrum analyzer** (under the CD player, after the Kenwood SA-90): ten bars from 32 Hz to 16 kHz and the power of both sides in watts. LINE shows the CD itself, TAPE the music after all machines, SP OUT what the loudspeakers get. LEFT, L+R and RIGHT choose the side, the attenuator holds the bars down, and PINK NOISE plays a hiss that is equally loud in every band, so that you can see what the equalizer does. It changes nothing in the sound. `node test/spectrum.mjs` checks its scale.
- **Reverberation amplifier** (at the foot of the stack, after the Pioneer SR-303): ROOM changes between hall, room, plate, vocal and temple; REVERB TIME and DEPTH are its knobs. In its window light spreads over the rings with the echo itself, measured from film of the real one, and dies away after the music stops. Delay and tone are in the side panel.
- **One room**: with the sound processor and a reverberation deck both on there is only one echo, never two on top of each other. The machine whose key you pressed last chooses the room; the other shows it, and REVERB TIME, DEPTH and the processor's knobs all turn the same room (`share`, `roomNow` in `app/amplifier.js`; `shape`, `solve` in `app/soundfield.js`).
- **One curve**: with a graphic equalizer and the sound processor both on there is one tone curve. The sliders and the processor's graph show the two together: move a slider and the graph follows, turn EQ BAND and the sliders move. Presets, FLAT, the memories and curve reverse mean the whole curve (`bandsShown`, `toneLinked` in `app/amplifier.js`).
- **Gallery**: the button at the top left shows every machine by its kind, with a picture. Add it to your stack or take it out; the rest moves together, the Close-up camera follows, and a machine that is out does nothing to the sound. There are two CD players, two equalizers and two reverberation amplifiers to choose from, and one of each kind stands in the stack; two models share their settings. The stack has weight: take one out and those above it drop, put it back and they are lifted first. Your choice is remembered.
- **Any order**: drag a deck up or down by its front, a display or its side, by mouse or finger (from very near hold it a moment first; sideways a drag still turns the view). The others make room, and the order is remembered (`grab`, `letGo` in `scene/stack.js`). ▲ and ▼ in the gallery do the same. The order changes only how it looks: the music always takes the same way.
- **Second models**, laid out after the user's references: CD player CD-939 (Akai CD-M939), equalizer EQ-7 (Akai EA-A7: seven blue rockers, memory for three curves), stereo amplifier AM-58 (Pioneer SA-5800: bass, treble, balance, loudness, subsonic filter, mode, watts), reverb RV-80 (Kenwood RA-80: a tunnel of coloured light). Their displays are in `app/model-displays.js`.
- **Number keys** (CD-939): 0 to 9, as on a real player. Press 1 and then 2 for song 12; the number flashes while it waits 2.5 seconds for a second digit (`keyIn` in `app/names.js`, `press` in `app/controls.js`).
- **Keys, not sliders** (EQ-7): the blue rockers are V-shaped and only pressed, and CURVE / SPECTRUM is one switch that rocks, its chosen half staying in.
- **News of your stack**: a short line says where a deck moved to, or that one was added or taken out. Take out while looking closer puts the view away, so that you see it leave.
- **Keys**: the button beside Gallery lists what the keyboard and mouse do; on a touch screen it says Touch and shows the finger moves.
- **The side panel is your stack**: the same decks in the same order, each with its own display and every control it has; a row of names at the top jumps to each (`panelFollows` in `app/gallery.js`).
- **Messages of the EQ-7**: a title, and under it the explanation, which runs past when it is long.
- **A quiet drive**: the disc being read is only a whisper behind the clicks of the keys (`SOFT` in `app/machine-sounds.js`).
- **Black or silver**: in the gallery, for the whole stack or for each machine by itself. Each machine has its own materials (`suit` in `scene/machine-parts.js`), its silver colours stand at the top of its file.
- **Look closer**: click the front of a machine, or choose it in the gallery, and it comes to you. Drag to turn it, right-drag or two fingers to move it, scroll or pinch to come nearer, click any button to read what it does, Esc to put it back. Beside it stands what it is and how it works, in simple words. The texts are in `app/catalog.js`; a new machine is one more entry there and a file in `scene/`.
- **Every machine has its own power**: with the equalizer, the processor or the reverberation amplifier off, the music passes it by unchanged. Source direct passes by all three. The volume always works. All of them work on your own files, and on YouTube once live sound is on.
- **The wooden stand**: the CD that is out stands on a walnut stand on top of the glass box. With two out it turns, and the case of the playing CD goes up to the back step.
- **The loudspeakers**: a pair after the Spendor Classic 200. Each cone moves with its own part of the sound (woofers below 550 Hz, mid-range, tweeter above 3.8 kHz), after the volume, balance and equalizer. With YouTube they move once live sound is on.
- **YouTube**: press **Share** once when the browser asks. That turns on the displays, the equalizer and the disc for the whole visit. In the desktop version the sound then comes straight out of your PC. On the website it comes out of a small sound window; keep that open. If you say no, YouTube simply plays on its own.
- **Equalizer in the side panel**: click it once to unlock it, then drag or scroll a band.
- **Covers and disc**: read live from each YouTube video. A cover that stands alone in the picture is cut out along its own edges; a wide photo stays whole under the album's name. If the video shows a turning disc behind the covers, the deck films one turn while you add the CD (about 20 seconds, silent, after you press Share) and rebuilds the whole disc. Then the album plays. Add the same link again to retry. When there is no back cover, one is designed from the front. You can also use photos of your own front, back and disc.

## Files

- `index.html`: the page; `style.css`: how it looks
- `app/`: the player. Start reading at `main.js`; the first line of every file says what it does
  - `library.js`, `names.js`, `order.js`, `files.js`: your CDs, their names, their places, and reading audio files
  - `player.js`, `controls.js`, `shelf.js`, `machine-sounds.js`: taking out, loading and playing a CD
  - `amplifier.js`, `soundfield.js`, `reverb.js`, `spectrum.js`, `sources.js`, `youtube.js`, `study.js`: the sound, and where it comes from
  - `displays.js`, `processor-display.js`, `dot-letters.js`, `panel.js`, `insert.js`, `mixtape.js`, `own-photo.js`, `room.js`, `search.js`, `gallery.js`, `catalog.js`, `tour.js`: everything on the screen
  - `artwork/`: finding, designing and printing covers
- `scene/`: the 3D. `config.js` has the sizes, rooms and cameras; each machine and each room has its own file; `index.js` puts them together
- `assets/mech.mp3`: the sounds of the tray, the disc and the buttons
- `test/`: small checks, each run with `node test/<name>.mjs`; `structure.mjs` needs `node --experimental-vm-modules test/structure.mjs` and tells when a file is missing or not listed in `index.html`
- `covers.js`: optional and not included; a picture for the disc logo. The deck draws its own without it
- `speaker.html`: the small window that plays YouTube's sound on the website, where there is no desktop program to do it
- `api/yt.js`: the website's helper for YouTube video and playlist details. Song lists of one-video albums need a free YouTube Data API v3 key, kept only in Vercel as the environment variable `YOUTUBE_API_KEY`
- `vercel.json`: the website's safety rules (which places the page may load from). After changing a script written inside a page, or adding an outside service, update them; `node test/rules.mjs` tells what is missing. The request limit is a firewall rule in Vercel itself
- Files are loaded in a fixed order: each one first imports the one before it. Keep that first line when you change a file. `.prettierrc` holds the layout of the code
- `server.py`: local server, YouTube video details, and the desktop version's own sound output
- `deck.ico`: the app icon

## Sounds

`assets/mech.mp3` is cut from recordings of real machines, all released as [CC0](https://creativecommons.org/publicdomain/zero/1.0/) on Freesound: [505386](https://freesound.org/people/lartti/sounds/505386) and [505387](https://freesound.org/people/lartti/sounds/505387) by lartti, [109306](https://freesound.org/people/Ryding/sounds/109306) by Ryding, [203108](https://freesound.org/people/thefirecrowd/sounds/203108) by thefirecrowd, [403247](https://freesound.org/people/Nekkowe/sounds/403247) by Nekkowe (the buttons of a Sony CFD-9) and [477510](https://freesound.org/people/Joao_Janz/sounds/477510) by Joao_Janz (a TEAC amplifier).

## Artwork

No album art is stored here: covers and discs are read from YouTube on each person's own computer and belong to their owners.
