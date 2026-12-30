// The machines of the gallery and what is told about them, in words for somebody who never owned a hi-fi. Text only.
// A new machine is one more entry here, plus its file in scene/. Of each kind one stands in the stack. finish: the one it comes in. parts: [its buttons and knobs, title, text]; the first name is where the picture goes when you choose it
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
    lead: 'Reads the disc and turns it into music.',
    what: 'A CD holds music as numbers. The player reads those numbers and makes a sound signal out of them. Every system starts here, so this one always stays.',
    how: [
      'A small laser shines on the turning disc. The disc is covered with tiny pits, and the light comes back differently from a pit than from the flat part between.',
      'The player reads these changes as zeros and ones. Together they describe the music 44,100 times every second, for the left and for the right ear.',
      'The disc turns fast when the laser is near the middle and slower towards the edge, so that the pits always pass by at the same speed.'
    ],
    know: 'The first CD player in the shops was the Sony CDP-101. It came out in Japan on 1 October 1982.',
    parts: [
      [['open'], 'The tray', 'Press here and the tray comes out. Lay the disc on it, and press again.'],
      [
        ['play', 'pause', 'stop', 'prev', 'next'],
        'Play, pause, stop, next',
        'The same signs as on every player today: a triangle plays, two bars pause, a square stops.'
      ],
      [
        ['time'],
        'The display',
        'Shows the song, how long it has played, and how loud the left (L) and right (R) sides are. Press it to see the time that is left.'
      ],
      [['t1', /^t\d+$/], 'Buttons 1 to 20', 'Go straight to a song by its number.'],
      [
        ['rep', 'rand', 'info'],
        'Repeat, shuffle, info',
        'Repeat plays again, shuffle mixes the order of the songs, info opens the side panel.'
      ],
      [['power'], 'Power', 'Without the CD player there is no music, whatever else is on.'],
      [
        ['back'],
        'The back',
        'The music leaves here through two cables, a white one for left and a red one for right. They go to the next machine.'
      ]
    ]
  },
  {
    id: 'cd2',
    kind: 'play',
    finish: 'silver',
    name: 'CD-939',
    title: 'CD player',
    lead: 'A quiet silver player: large white numbers in one long black window.',
    what: 'It does the same as the CD-257, but shows only what you need: the number of the song and the time. All its keys lie in one line below the window.',
    how: [
      'A small laser reads the pits of the disc from below, from the middle outwards.',
      'The numbers it reads go through a filter that works out three values between every two: that is what 4 times oversampling means. It keeps the high notes clean.',
      'Then a converter turns the numbers into the electric signal that goes to the next machine.'
    ],
    know: 'Laid out after the Akai CD-M939 from the end of the 1980s, with its dark side panels.',
    parts: [
      [['open'], 'The tray', 'Press here and the tray comes out. Lay the disc on it, and press again.'],
      [['toggle', 'stop'], 'Play/pause and stop', 'One wide key plays and pauses. A filled square stops.'],
      [['next', 'prev'], 'Next and previous', 'Press for the next song. Hold it, and the disc runs on while you hear it.'],
      [['n1', /^n\d$/], 'Numbers 0 to 9', 'Press a number to go to that song. Press 1 and then 2 for song 12.'],
      [['time'], 'The display', 'The song and how long it has played. DISPLAY changes to the time that is left.'],
      [['fav'], 'Heart', 'Saves the song that plays now on your own CD.'],
      [['rep', 'rand', 'info'], 'Repeat, shuffle, info', 'Play again, mix the order, or open the side panel.'],
      [['power'], 'Power', 'Without the CD player there is no music, whatever else is on.'],
      [['back'], 'The back', 'The music leaves here through two cables, white for left and red for right.']
    ]
  },
  {
    id: 'eq',
    kind: 'eq',
    name: 'EQ-18',
    title: 'Graphic equalizer',
    power: 'eqon',
    lead: 'Makes the bass, the voices or the high notes louder or softer.',
    what: 'Music is a mix of low, middle and high notes. An equalizer lets you change how loud each group is, so the music suits your room, your ears or an old recording.',
    how: [
      'The sound is divided into 18 groups, from deep bass on the left (31) to the highest notes on the right (16k). The numbers are hertz: how many times a second the air moves.',
      'Every slider belongs to one group. Up makes it louder, down makes it softer, the middle leaves it alone.',
      'How much is counted in decibels, dB. 3 dB is a small step you can just hear well; 10 dB sounds about twice as loud.'
    ],
    know: 'It is called graphic because the sliders draw a picture: their knobs show the shape of the sound. With the sound processor on, both share one curve: turn its EQ BAND and these sliders move too.',
    parts: [
      [
        ['eq1', /^eq[0-3]$/],
        'Bass sliders',
        '31 to 125 Hz: drums and bass guitar. A little up makes the music warm; too much makes it boom.'
      ],
      [
        ['eq9', /^eq([4-9]|1[0-2])$/],
        'Middle sliders',
        '175 Hz to 2.8 kHz: voices, guitars, most of the song. Pull 350 down a little when it sounds muddy.'
      ],
      [['eq15', /^eq1[3-7]$/], 'High sliders', '4 to 16 kHz: cymbals, breath, clearness. Old recordings often have hiss up here.'],
      [['eqnext', 'eqprev'], 'Presets', 'Ready-made shapes, such as Vocal or Old recording. The easiest way to start.'],
      [['eqflat'], 'Flat', 'Puts every slider back to the middle.'],
      [['pre'], 'Input level', 'Turn it down when many sliders are up, so that the sound does not get rough.'],
      [['eqon'], 'Power', 'Off: the music goes past it, unchanged. Switch it on and off to hear what it does.'],
      [['back'], 'The back', 'The music comes in at IN and leaves at OUT, a little changed.']
    ]
  },
  {
    id: 'eq2',
    kind: 'eq',
    finish: 'silver',
    name: 'EQ-7',
    title: 'Computer equalizer',
    power: 'eqon',
    lead: 'Seven blue keys instead of sliders, and a memory for your own curves.',
    what: 'It changes how loud the bass, the voices and the high notes are, like the EQ-18, but in seven wide groups. That is quicker to learn. It remembers three curves of yours.',
    how: [
      'Press the upper end of a blue key and its group gets 2 dB louder, press the lower end and it gets softer.',
      'Every key takes the notes beside it along, less and less towards the next key, so the curve is always smooth.',
      'The window shows either your curve or the music itself, left and right side by side.',
      'With the sound processor on, both share one curve: turn its EQ BAND and the curve here follows.'
    ],
    know: 'Laid out after the Akai EA-A7 from the early 1980s, one of the first equalizers with a small computer inside.',
    parts: [
      [['eqw3', /^eqw/], 'The seven blue keys', '63 and 175 are the bass, 350 to 2.8k the voices, 5.6k and 16k the high notes.'],
      [
        ['eqview'],
        'Curve or spectrum',
        'A switch with two sides. Press the left side to see your curve, the right side to see how loud each group of the music is.'
      ],
      [['eqin'], 'Equalizer on/off', 'Takes the curve out and puts it back in, so that you can compare.'],
      [['eqmem', /^eqm:/], 'Memory', 'Press MEMORY, then 1, 2 or 3: your curve is kept. Later press only the number to have it back.'],
      [['eqrev'], 'Curve reverse', 'Turns the curve upside down. A surprising way to hear what it did.'],
      [['eqflat'], 'Flat', 'Puts all bands back to the middle.'],
      [['eqnext', 'eqprev', /^eqp:/], 'Ready-made curves', 'VOCAL, BASS and LIVE are three of them. PRE and SET go through all.'],
      [['pre:0', /^pre:/], 'Input level', 'Turn it down when you lift many bands, so that the sound does not get rough.'],
      [['eqon'], 'Power', 'Off: the music goes past it, unchanged.'],
      [['back'], 'The back', 'The music comes in at IN and leaves at OUT, a little changed.']
    ]
  },
  {
    id: 'sa',
    kind: 'sa',
    name: 'SA-90',
    title: 'Spectrum analyzer',
    power: 'sapow',
    listens: true, // the music does not pass through it
    lead: 'Shows you the music: how loud the bass, the voices and the high notes are.',
    what: 'It makes no sound and changes none. It listens, sorts the music into ten groups from deep to high, and draws a bar for each. So you can see what you hear.',
    how: [
      'Ten filters stand side by side. Each lets only its own notes through: the first the deepest bass at 32 Hz, the last the finest hiss at 16 kHz.',
      'Behind each filter the machine measures how strong the sound is. A bar jumps up at once and sinks slowly, so that your eye can follow.',
      'The green lamps at both sides show how many watts go to the left and to the right loudspeaker.'
    ],
    know: 'Laid out after the Kenwood SA-90 from 1982. People used it with an equalizer: play pink noise, look for the bands that stick out, and pull them down.',
    parts: [
      [['bars'], 'The bars', 'Left is bass, right is high. Try the voice of a singer: it moves the bars in the middle.'],
      [['satape'], 'Input', 'LINE shows the CD itself. TAPE shows the music after all your machines, as a tape deck would record it.'],
      [
        ['saout'],
        'Display',
        'SOURCE shows what the input key chose. SP OUT shows what goes to the loudspeakers, so the volume counts too.'
      ],
      [['sam:LR', /^sam:/], 'Mode', 'Look at the left side, the right side, or both together.'],
      [
        ['sanoise'],
        'Pink noise',
        'An even hiss in which every band is equally loud. Choose TAPE, press it, and move a slider of the equalizer: you see exactly what it does. The CD waits meanwhile.'
      ],
      [['saatt'], 'Attenuator', 'Pulls the bars down when they hit the top. The sound stays the same.'],
      [['sapow'], 'Power', 'Off: the display goes dark. The music does not notice.'],
      [
        ['back'],
        'The back',
        'It is only connected beside the music: a pair of cables from the CD, one from the tape outputs, one from the loudspeakers.'
      ]
    ]
  },
  {
    id: 'sp',
    kind: 'sp',
    name: 'SP-1000',
    title: 'Sound processor',
    power: 'dsp',
    lead: 'Lets the music sound as if you sat in a hall, a church or a jazz club.',
    what: 'A computer for sound. It adds the echoes that a real place would give, and it has a very exact equalizer. The big volume knob is on it too.',
    how: [
      'When somebody sings in a hall, you hear the voice first, then the first echoes from the walls, then a long soft tail. The machine works out those echoes and adds them.',
      'Every room has its own echoes. A jazz club is small and short, a church is long and dark, a stadium answers late.',
      'Its equalizer has three movable bands instead of many sliders. You choose where a band stands (frequency), how much it lifts or lowers (level), and how wide it reaches (Q).'
    ],
    know: 'Laid out after the Sony TA-E1000ESD from 1989, with the display of its big brother, the TA-E2000ESD: from the first years when homes could have a concert hall in a box.',
    parts: [
      [
        ['field:Hall 2', /^field/],
        'Rooms',
        'Press HALL 1, CHURCH or JAZZ to sit there. Press the lit one again to go back home. With a reverb deck in the stack both share the room: its knobs and its light go along.'
      ],
      [
        ['graph'],
        'The display',
        'The line is the sound: flat means unchanged. Press EQ BAND and turn the two small knobs, and it bends. Behind it stands the room you sit in: bright when it is on, dim when it is off.'
      ],
      [['pa', 'pb'], 'The two small knobs', 'They turn whatever row is lit beside them: room size and wall, your seat, or the equalizer.'],
      [
        ['main', 'second', 'band', 'slope'],
        'What the knobs turn',
        'MAIN PARAM is the room: its size, its walls, your seat. SUB PARAM is the echo: how much, how long, when it starts, how thick and how wide. EQ BAND is the equalizer, EQ SLOPE makes a band wide or narrow. With a graphic equalizer in the stack both share one curve: the graph and its sliders move together.'
      ],
      [
        ['fs'],
        'Sampling',
        'Digital sound is measured many thousand times a second: 44,100 times on a CD, 48,000 on a DAT recorder, 32,000 on satellite radio. The lamp shows which it is. The button changes it: at 32 kHz the highest notes are gone.'
      ],
      [['dyn'], 'Dynamics', 'Makes quiet parts louder and loud parts softer. Good at night.'],
      [['vol'], 'Master volume', 'How loud everything is. It works even when the machine is off.'],
      [['mute', 'dim'], 'Muting and dimmer', 'Muting makes the music very soft for a moment. The dimmer darkens the displays.'],
      [
        ['direct', 'mono', 'loud', 'lim', 'peq', 'user'],
        'More keys',
        'DIRECT passes every machine by. LOUD adds bass when you listen softly. LIMIT keeps the sound from cracking.'
      ],
      [['dsp'], 'Power', 'Off: the music goes past it, unchanged.'],
      [
        ['back'],
        'The back',
        'Here all the music sources of a house came together: the CD player, a tape deck, the radio. One pair of cables goes on to the loudspeakers.'
      ]
    ]
  },
  {
    id: 'am',
    kind: 'am',
    finish: 'silver',
    name: 'AM-58',
    title: 'Stereo amplifier',
    power: 'ampow',
    lead: 'The strong one: big silver knobs, levers, and a window that shows the watts.',
    what: 'The signal from a CD player is far too weak to move a loudspeaker. An amplifier makes it strong. On its front you also set the volume and the tone.',
    how: [
      'A small signal opens and closes a gate, and the strong current from the wall flows through that gate. So a strong copy of the music goes to the loudspeakers.',
      'How strong is counted in watts. For normal listening 1 watt is enough. Only loud drums need 20 or more, for a moment.',
      'Bass and treble turn the lowest and the highest notes up or down. The middle, where the voice is, stays as it is.'
    ],
    know: 'Laid out after the Pioneer SA-5800 from 1979, when silver fronts and walnut were the fashion.',
    parts: [
      [['vol'], 'Volume', 'How loud everything is. The volume knob of the sound processor turns with it.'],
      [['watts'], 'The window', 'Watts for the left and the right loudspeaker. The words on top show where the sound comes from.'],
      [['ambass', 'amtreb'], 'Bass and treble', 'A quick way to change the tone. The middle position changes nothing.'],
      [['ambal'], 'Balance', 'Moves the sound to the left or to the right, when you do not sit in the middle.'],
      [['amloud'], 'Loudness', 'At low volume our ears hear less bass. This gives it back.'],
      [['amsub'], 'Subsonic filter', 'Takes away what lies below 15 Hz. You cannot hear it, but it shakes the cones.'],
      [['ammode'], 'Mode', 'Stereo, mono, or left and right changed over.'],
      [
        ['amtone', 'mute'],
        'Tone and muting',
        'TONE takes bass and treble out, to compare. MUTING makes everything very soft for a moment.'
      ],
      [['amspk'], 'Speakers', 'Switches the loudspeakers off, and on again.'],
      [['ampow'], 'Power', 'Off: the music goes past it, unchanged.'],
      [['back'], 'The back', 'Every machine is connected here, and the loudspeakers too.']
    ]
  },
  {
    id: 'rv',
    kind: 'rv',
    name: 'RV-303',
    title: 'Reverberation amplifier',
    power: 'revpow',
    lead: 'Adds a soft echo with only two knobs.',
    what: 'Reverberation is the sound that stays in a room for a moment after the singer stops. This machine adds it to the music. It is the simple brother of the sound processor: use one of the two at a time, or the voices get far away.',
    how: [
      'Think of singing in a bathroom and then in a bedroom. The bathroom gives your voice back, the bedroom swallows it. This machine is the bathroom, as big as you like.',
      'REVERB TIME is how long the echo stays. DEPTH is how much of it you hear.',
      'The window shows the echo itself: a quiet one lights only the middle ring, a loud one all of them. When the song stops, watch the light die away with it.'
    ],
    know: 'Made after the Pioneer SR-303, which made its echo with a chip. The older Pioneer SR-202 sent the music through real metal springs.',
    parts: [
      [['revtime'], 'Reverb time', 'From a small room to a great hall. For slow songs turn it up, for fast ones keep it short.'],
      [['revmix'], 'Depth', 'Start at 3. If the singer sounds far away, turn it back.'],
      [['revon', 'revoff', 'revroom'], 'On, room, off', 'ROOM changes the kind of echo: hall, room, plate, vocal and temple.'],
      [['revpow'], 'Power', 'Off: the music goes past it, unchanged.'],
      [['back'], 'The back', 'In and out, and a third pair to record the music with its echo on tape.']
    ]
  },
  {
    id: 'rv2',
    kind: 'rv',
    finish: 'silver',
    name: 'RV-80',
    title: 'Reverberation amplifier',
    power: 'revpow',
    lead: 'Echo you can see: a tunnel of red, orange, green and blue light.',
    what: 'It does the same work as the RV-303: it lets a dry recording sound as if it was made in a room. Here every kind of room has its own key.',
    how: [
      'Sound in a room comes back from the walls many times, softer each time, until it has died away. That is reverberation.',
      'The machine works out all those echoes and adds them to the music. REVERB TIME says how long they last, DEPTH how loud they are.',
      'The light follows the echo: a soft one glows only in the red end, a loud one reaches the blue.'
    ],
    know: 'Laid out after the Kenwood RA-80 from the early 1980s, famous for its coloured window.',
    parts: [
      [['glow'], 'The tunnel of light', 'Watch it when the song stops: the light goes back as the echo dies away.'],
      [['rvk:Hall', /^rvk/], 'The rooms', 'Hall, room, plate, vocal and temple. Press the lit one again and the echo is off.'],
      [['revtime'], 'Reverb time', 'From a small room to a great hall.'],
      [['revmix'], 'Depth', 'Start at 3. If the singer sounds far away, turn it back.'],
      [['revpow'], 'Power', 'Off: the music goes past it, unchanged.'],
      [['back'], 'The back', 'In and out, and a third pair to record the music with its echo on tape.']
    ]
  },
  {
    id: 'spk',
    kind: 'out',
    name: 'SP200',
    title: 'Loudspeakers',
    lead: 'Turn the signal into air you can hear.',
    what: 'Everything before this is only electricity. A loudspeaker moves the air, and that is what reaches your ears. You need two, so that you can hear where each musician stands.',
    how: [
      'Behind every round cone is a coil of wire in a magnet. The music flows through the coil and pushes it out and in, and the cone pushes the air.',
      'Big cones are slow and strong, for the bass. Small ones are quick, for the high notes. So the music is divided: each cone gets only its own part.',
      'The two at the bottom play the bass, the one at the top the voices, and the small one the highest notes. Play a song with live sound and watch them move.'
    ],
    know: 'After the Spendor Classic 200, a closed box as tall as a child of six, with two bass cones of about 30 cm each.',
    parts: []
  }
];
/* What is told about a button: the part it belongs to, or nothing */
export const partOf = (id, name) =>
  CATALOG.find(m => m.id === id)?.parts.find(([l]) => l.some(n => (typeof n === 'string' ? n === name : n.test(name))));
