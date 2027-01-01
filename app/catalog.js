// Short machine descriptions for the gallery inspection panel.
export const KINDS = {
  play: 'CD players',
  eq: 'Equalizers',
  sa: 'Analyzers',
  sp: 'Sound processors',
  am: 'Amplifiers',
  rv: 'Reverb',
  out: 'Loudspeakers'
};
export const CATALOG = [
  {
    id: 'cd',
    kind: 'play',
    name: 'CD-257',
    title: 'CD player',
    lead: 'Reads the disc and plays your music.',
    what: 'Turns digital data on a CD into sound. Every system starts here.',
    how: [
      'A laser reads tiny pits on the spinning disc as zeros and ones (44,100 times/sec).',
      'Spin speed slows toward the edge so data passes the laser evenly.'
    ],
    know: 'The first shop CD player was the Sony CDP-101 (Japan, Oct 1, 1982).',
    parts: [
      [['open'], 'Tray', 'Opens and closes the disc tray.'],
      [['play', 'pause', 'stop', 'prev', 'next'], 'Transport', 'Play, pause, stop, previous, and next.'],
      [['time'], 'Display', 'Song, time, and L/R meters. Press for time left.'],
      [['t1', /^t\d+$/], 'Buttons 1 to 20', 'Jump straight to a track number.'],
      [['rep', 'rand', 'info'], 'Repeat, shuffle, info', 'Loop, mix order, or open the panel.'],
      [['power'], 'Power', 'Master power for playback.'],
      [['back'], 'Back', 'White (L) and red (R) output jacks.']
    ]
  },
  {
    id: 'cd2',
    kind: 'play',
    finish: 'silver',
    name: 'CD-939',
    title: 'CD player',
    lead: 'Silver player with one clean key row and big numbers.',
    what: 'Same job as CD-257 with a simpler display: track number and time.',
    how: ['A laser reads pits from the center outward.', '4× oversampling smooths the highs before turning numbers into sound.'],
    know: 'Modeled after the late-1980s Akai CD-M939.',
    parts: [
      [['open'], 'Tray', 'Opens and closes the disc tray.'],
      [['toggle', 'stop'], 'Play/pause & stop', 'One wide play/pause key and stop.'],
      [['next', 'prev'], 'Next & previous', 'Skip tracks, or hold to search.'],
      [['n1', /^n\d$/], 'Numbers 0 to 9', 'Press 1 then 2 for track 12.'],
      [['time'], 'Display', 'Track and time; press for time left.'],
      [['fav'], 'Heart', 'Save the current song to My favourites.'],
      [['rep', 'rand', 'info'], 'Repeat, shuffle, info', 'Loop, mix order, or open the panel.'],
      [['power'], 'Power', 'Master power for playback.'],
      [['back'], 'Back', 'White (L) and red (R) output jacks.']
    ]
  },
  {
    id: 'eq',
    kind: 'eq',
    name: 'EQ-18',
    title: 'Graphic equalizer',
    power: 'eqon',
    lead: 'Boost or cut bass, vocals, and highs.',
    what: 'Shapes how loud each pitch group sounds for your room or ears.',
    how: ['18 sliders split sound from 31 Hz (bass) to 16 kHz (highs).', 'Up adds dB (louder), down cuts it, middle leaves it flat.'],
    know: 'Called "graphic" because the sliders draw the shape of your sound. Shares one curve with the SP-1000.',
    parts: [
      [['eq1', /^eq[0-3]$/], 'Bass sliders', '31–125 Hz: kick and bass guitar.'],
      [['eq9', /^eq([4-9]|1[0-2])$/], 'Middle sliders', '175 Hz–2.8 kHz: vocals and guitars.'],
      [['eq15', /^eq1[3-7]$/], 'High sliders', '4–16 kHz: cymbals and sparkle.'],
      [['eqnext', 'eqprev'], 'Presets', 'Quick shapes like Vocal or Old recording.'],
      [['eqflat'], 'Flat', 'Center every slider.'],
      [['pre'], 'Input level', 'Lower when boosting many bands to avoid distortion.'],
      [['eqon'], 'Power', 'Off bypasses the sound unchanged.'],
      [['back'], 'Back', 'IN and OUT audio jacks.']
    ]
  },
  {
    id: 'eq2',
    kind: 'eq',
    finish: 'silver',
    name: 'EQ-7',
    title: 'Computer equalizer',
    power: 'eqon',
    lead: 'Seven blue rocker keys with memory for 3 curves.',
    what: 'Shapes bass, mids, and highs in seven wide bands—quick to tweak.',
    how: ['Press top for +2 dB, bottom for −2 dB.', 'Neighbors blend smoothly so curves stay natural. Shares one curve with SP-1000.'],
    know: 'Modeled after the early-1980s Akai EA-A7, an early computerized EQ.',
    parts: [
      [['eqw3', /^eqw/], 'Blue keys', '63–16k Hz bands across 7 rockers.'],
      [['eqview'], 'Curve / spectrum', 'Left shows your curve; right shows live levels.'],
      [['eqin'], 'EQ on/off', 'Toggle the curve to compare.'],
      [['eqmem', /^eqm:/], 'Memory', 'Press MEMORY then 1, 2, or 3 to save.'],
      [['eqrev'], 'Reverse', 'Flip the curve upside down.'],
      [['eqflat'], 'Flat', 'Reset every band to 0 dB.'],
      [['eqnext', 'eqprev', /^eqp:/], 'Presets', 'Built-in curves like VOCAL, BASS, LIVE.'],
      [['pre:0', /^pre:/], 'Input level', 'Lower when boosting many bands.'],
      [['eqon'], 'Power', 'Off bypasses the sound unchanged.'],
      [['back'], 'Back', 'IN and OUT audio jacks.']
    ]
  },
  {
    id: 'sa',
    kind: 'sa',
    name: 'SA-90',
    title: 'Spectrum analyzer',
    power: 'sapow',
    listens: true,
    lead: 'Shows live loudness across 10 pitch bands.',
    what: 'Only listens—never changes the sound—so you can see what you hear.',
    how: ['Ten filters measure from 32 Hz bass up to 16 kHz highs.', 'Side lamps show watt power sent to each speaker.'],
    know: 'Modeled after the 1982 Kenwood SA-90, often tuned using pink noise.',
    parts: [
      [['bars'], 'Bars', 'Bass on the left, highs on the right.'],
      [['satape'], 'Input', 'LINE = raw CD; TAPE = after your decks.'],
      [['saout'], 'Display', 'SOURCE = chosen input; SP OUT = speaker level.'],
      [['sam:LR', /^sam:/], 'Mode', 'Left, right, or both combined.'],
      [['sanoise'], 'Pink noise', 'Even test hiss to see what your EQ does.'],
      [['saatt'], 'Attenuator', 'Drops tall bars so they fit the screen.'],
      [['sapow'], 'Power', 'Turns the display off; music plays on.'],
      [['back'], 'Back', 'Monitor jacks tapped beside the signal path.']
    ]
  },
  {
    id: 'sp',
    kind: 'sp',
    name: 'SP-1000',
    title: 'Sound processor',
    power: 'dsp',
    lead: 'Adds real room echoes, parametric EQ, and master volume.',
    what: 'Digital brain that simulates halls, churches, and clubs with precise EQ.',
    how: ['Computes early reflections and long echo tails for each room.', 'Three movable EQ bands set frequency, gain, and width (Q).'],
    know: 'Sony TA-E1000ESD layout (1989) with the TA-E2000ESD graph display.',
    parts: [
      [['field:Hall 2', /^field/], 'Rooms', 'Pick a room; press again for off. Shares room with reverb.'],
      [['graph'], 'Display', 'Shows your parametric EQ curve and active room.'],
      [['pa', 'pb'], 'Param knobs', 'Adjust whichever row is lit beside them.'],
      [['main', 'second', 'band', 'slope'], 'Knob modes', 'Room, echo details, EQ band, and width. Shares curve with EQ.'],
      [['fs'], 'Sampling', 'Switches 32, 44.1, or 48 kHz (32 kHz cuts top highs).'],
      [['dyn'], 'Dynamics', 'Evens out loud and quiet parts for night listening.'],
      [['vol'], 'Master volume', 'Controls overall loudness even when DSP is off.'],
      [['mute', 'dim'], 'Mute & dimmer', 'Softens audio or dims the displays.'],
      [['direct', 'mono', 'loud', 'lim', 'peq', 'user'], 'More keys', 'DIRECT bypass, LOUD bass, LIMIT protection.'],
      [['dsp'], 'Power', 'Off bypasses processing unchanged.'],
      [['back'], 'Back', 'Source inputs and main output to speakers.']
    ]
  },
  {
    id: 'am',
    kind: 'am',
    finish: 'silver',
    name: 'AM-58',
    title: 'Stereo amplifier',
    power: 'ampow',
    lead: 'Silver amp with tone knobs, levers, and watt meters.',
    what: 'Boosts the weak player signal enough to drive real loudspeakers.',
    how: ['Uses wall power to build a strong copy of the input signal.', '1 watt handles normal listening; loud drums peak much higher.'],
    know: 'Modeled after the classic 1979 Pioneer SA-5800.',
    parts: [
      [['vol'], 'Volume', 'Master loudness (linked to SP-1000).'],
      [['watts'], 'Window', 'Live watts for left and right speakers.'],
      [['ambass', 'amtreb'], 'Bass & treble', 'Quick low/high tone controls.'],
      [['ambal'], 'Balance', 'Shift sound left or right.'],
      [['amloud'], 'Loudness', 'Adds warmth at low volume.'],
      [['amsub'], 'Subsonic filter', 'Cuts rumble below 15 Hz.'],
      [['ammode'], 'Mode', 'Stereo, mono, or swapped L/R.'],
      [['amtone', 'mute'], 'Tone & muting', 'Bypass tone or soften briefly.'],
      [['amspk'], 'Speakers', 'Switch speakers on or off.'],
      [['ampow'], 'Power', 'Off bypasses the amp unchanged.'],
      [['back'], 'Back', 'Deck inputs and speaker terminals.']
    ]
  },
  {
    id: 'rv',
    kind: 'rv',
    name: 'RV-303',
    title: 'Reverberation amplifier',
    power: 'revpow',
    lead: 'Simple two-knob echo with a glowing ring display.',
    what: 'Adds room echo so dry tracks feel alive. Shares the room with SP-1000.',
    how: ['REVERB TIME sets echo length; DEPTH sets echo loudness.', 'Rings light wider as echo gets stronger and fade as songs stop.'],
    know: 'Based on the Pioneer SR-303 chip reverb (the older SR-202 used real metal springs).',
    parts: [
      [['revtime'], 'Reverb time', 'Short room to long hall.'],
      [['revmix'], 'Depth', 'How much echo you hear.'],
      [['revon', 'revoff', 'revroom'], 'On, room, off', 'Switch echo or cycle hall/room/plate/vocal/temple.'],
      [['revpow'], 'Power', 'Off bypasses echo unchanged.'],
      [['back'], 'Back', 'IN, OUT, and tape loop jacks.']
    ]
  },
  {
    id: 'rv2',
    kind: 'rv',
    finish: 'silver',
    name: 'RV-80',
    title: 'Reverberation amplifier',
    power: 'revpow',
    lead: 'Echo shown as a colored tunnel of light.',
    what: 'Same job as RV-303, with a dedicated button for each room type.',
    how: ['REVERB TIME sets echo length; DEPTH sets loudness.', 'Tunnel glows from red (soft) to blue (strong).'],
    know: 'Modeled after the early-1980s Kenwood RA-80.',
    parts: [
      [['glow'], 'Light tunnel', 'Watch it fade out when music stops.'],
      [['rvk:Hall', /^rvk/], 'Rooms', 'Hall, room, plate, vocal, temple. Press again for off.'],
      [['revtime'], 'Reverb time', 'Short room to long hall.'],
      [['revmix'], 'Depth', 'How much echo you hear.'],
      [['revpow'], 'Power', 'Off bypasses echo unchanged.'],
      [['back'], 'Back', 'IN, OUT, and tape loop jacks.']
    ]
  },
  {
    id: 'spk',
    kind: 'out',
    name: 'SP200',
    title: 'Loudspeakers',
    lead: 'Turn electrical signals into real sound waves.',
    what: 'Moves air so your ears hear stereo depth and space.',
    how: ['Voice coils push each cone in and out with the music.', 'Big cones drive bass; small cones handle crisp highs.'],
    know: 'Based on the Spendor Classic 200 with twin 30 cm bass cones.',
    parts: []
  }
];
export const partOf = (id, name) =>
  CATALOG.find(m => m.id === id)?.parts.find(([l]) => l.some(n => (typeof n === 'string' ? n === name : n.test(name))));
