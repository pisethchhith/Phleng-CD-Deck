// The machines of the gallery and what is told about them, in words for somebody who never owned a hi-fi. Text only.
// A new machine is one more entry here, plus its file in scene/. parts: [its buttons and knobs, title, text]; the first name is where the picture goes when you choose it
export const KINDS = {play: 'CD players', eq: 'Equalizers', sa: 'Analyzers', sp: 'Sound processors', rv: 'Reverb', out: 'Loudspeakers'};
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
    know: 'The first CD player in the shops was the Sony CDP-101. It came out in Japan on 1 October 1982. In silver, this player follows the Akai CD-M939.',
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
    know: 'It is called graphic because the sliders draw a picture: their knobs show the shape of the sound. In silver, it follows the Akai EA-A7 with its blue sliders.',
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
    know: 'Laid out after the Sony TA-E1000ESD from 1989, with the display of its big brother, the TA-E2000ESD: from the first years when homes could have a concert hall in a box. In silver, it follows the Pioneer SA-5800 amplifier with its walnut sides.',
    parts: [
      [['field:Hall 2', /^field/], 'Rooms', 'Press HALL 1, CHURCH or JAZZ to sit there. Press the lit one again to go back home.'],
      [
        ['graph'],
        'The display',
        'The line is the sound: flat means unchanged. Press EQ BAND and turn the two small knobs, and it bends. Behind it stands the room you sit in: bright when it is on, dim when it is off.'
      ],
      [['pa', 'pb'], 'The two small knobs', 'They turn whatever row is lit beside them: room size and wall, your seat, or the equalizer.'],
      [
        ['main', 'second', 'band', 'slope'],
        'What the knobs turn',
        'MAIN PARAM is the room, EQ BAND the equalizer, SUB PARAM the rest. EQ SLOPE makes a band wide or narrow.'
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
    know: 'Made after the Pioneer SR-303, which made its echo with a chip. The older Pioneer SR-202 sent the music through real metal springs. In silver, it also follows the Kenwood RA-80.',
    parts: [
      [['revtime'], 'Reverb time', 'From a small room to a great hall. For slow songs turn it up, for fast ones keep it short.'],
      [['revmix'], 'Depth', 'Start at 3. If the singer sounds far away, turn it back.'],
      [['revon', 'revoff', 'revroom'], 'On, room, off', 'ROOM changes the kind of echo: hall, room, plate, vocal and temple.'],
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
