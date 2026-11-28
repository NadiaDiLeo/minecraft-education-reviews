/* Minecraft Education in user reviews. Dataset explorer: shared pixel data.
   The categories, palette and sprites are the same as in the slides (slides/assets/js/data.js),
   so both pages draw the same icons in the same colours. */
window.WG = window.WG || {};

/* The fifteen code families. Figures from Di Leo (2026):
   n = reviews with the code as primary or secondary label (Fig. 2);
   stars = % of 1..5-star ratings within the category (Fig. 1);
   align = % agreement, mixed, disagreement, not applicable/unclear with the store description (Fig. 3);
   mean = mean star rating, where the paper reports it. */
WG.cats = [
  { id: 'low',   code: 'LOW_INFORMATION_AFFECT',         name: 'Brief reaction',        icon: 'bubble',      n: 10566, stars: [15, 2, 3, 6, 74],   align: [1, 0, 0, 99],   mean: 4.24,
    def: 'Very short affective reactions, such as “love it” or “trash”, with little interpretable reason.' },
  { id: 'pos',   code: 'GENERAL_POSITIVE_EXPERIENCE',    name: 'General praise',        icon: 'heart',       n: 5549,  stars: [1, 1, 4, 15, 79],   align: [35, 7, 6, 52],
    def: 'Substantive positive reviews without a more specific topic.' },
  { id: 'tech',  code: 'TECH_BUG_PERFORMANCE',           name: 'Technical problems',    icon: 'bug',         n: 4774,  stars: [49, 10, 13, 16, 12], align: [1, 8, 71, 21],  mean: 2.31,
    def: 'Crashes, lag, glitches, loading and install failures, lost saves, breakage after updates.' },
  { id: 'access',code: 'ACCESS_ACCOUNT_LICENSE',         name: 'Access and licence',    icon: 'key',         n: 4317,  stars: [56, 10, 10, 10, 14], align: [7, 6, 77, 10],  mean: 2.18,
    def: 'Sign-in, Microsoft or school accounts, licensing, credential and eligibility barriers.' },
  { id: 'free',  code: 'FREE_MINECRAFT_COMPARISON',      name: 'Free Minecraft',        icon: 'grass',       n: 3737,  stars: [13, 3, 7, 15, 61],  align: [17, 10, 20, 53], mean: 4.07,
    def: 'Framing the app against regular or paid Minecraft (Bedrock, Java, Pocket Edition), or as a free substitute.' },
  { id: 'feat',  code: 'FEATURE_CONTENT_REQUEST',        name: 'Feature requests',      icon: 'plus',        n: 2018,  stars: [13, 5, 13, 28, 40], align: [6, 13, 19, 63],
    def: 'Requests to add, remove or change content and features.' },
  { id: 'multi', code: 'MULTIPLAYER_SOCIAL_CONNECTION',  name: 'Multiplayer',           icon: 'duo',         n: 1505,  stars: [13, 6, 11, 21, 49], align: [35, 17, 35, 13], mean: 3.87,
    def: 'Joining friends, classmates, servers and worlds; cross-school restrictions; connection failures.' },
  { id: 'class', code: 'CLASSROOM_LEARNING_CONTEXT',     name: 'Classroom learning',    icon: 'board',       n: 1504,  stars: [6, 2, 5, 12, 76],   align: [74, 10, 9, 7],   mean: 4.50,
    def: 'Use as a learning or classroom tool, educational value, coding or chemistry lessons, or claims that the app is “not educational”.' },
  { id: 'neg',   code: 'GENERAL_NEGATIVE_OR_REJECTION',  name: 'General rejection',     icon: 'heartbroken', n: 1307,  stars: [77, 9, 5, 4, 5],    align: [1, 2, 42, 56],
    def: 'Rejection or dislike without a specific actionable complaint.' },
  { id: 'upd',   code: 'UPDATE_VERSION_PARITY',          name: 'Updates and versions',  icon: 'download',    n: 1097,  stars: [8, 4, 16, 36, 36],  align: [4, 14, 17, 65],
    def: 'Delayed updates, old versions, and parity with mainstream Minecraft releases.' },
  { id: 'humor', code: 'HUMOR_MEME_OFFTOPIC',            name: 'Humour and off-topic',  icon: 'smile',       n: 974,   stars: [17, 3, 4, 7, 68],   align: [1, 1, 4, 93],
    def: 'Meme language, sarcasm, performative comments and off-topic content.' },
  { id: 'device',code: 'DEVICE_CONTROLS_PLATFORM',       name: 'Devices and controls',  icon: 'phone',       n: 915,   stars: [28, 8, 13, 17, 33], align: [14, 10, 35, 41],
    def: 'Device- and platform-specific experience: Chromebook, iPad, phone, controller, touch and interface.' },
  { id: 'worlds',code: 'WORLDS_BUILDING_PROJECTS',       name: 'Worlds and building',   icon: 'pick',        n: 515,   stars: [13, 4, 9, 16, 58],  align: [46, 6, 20, 28],  mean: 4.04,
    def: 'Building, creating and owning worlds, saving or losing worlds, creative or survival play.' },
  { id: 'adult', code: 'PARENT_TEACHER_MEDIATED_VOICE',  name: 'Parent or teacher voice', icon: 'apple',     n: 300,   stars: [11, 3, 3, 10, 74],  align: [44, 3, 16, 37],  mean: 4.32,
    def: 'Written from the position of a parent, caregiver or educator rather than only a player.' },
  { id: 'trust', code: 'TRUST_SAFETY_ACCOUNT_ANXIETY',   name: 'Trust and safety',      icon: 'shield',      n: 160,   stars: [70, 5, 7, 7, 11],   align: [1, 1, 62, 36],   mean: 1.84,
    def: 'Fear, distrust, scam, hack or virus claims, privacy anxiety, and scary experiences.' }
];

/* ---------------------------------------------------------------- pixel art
   Each sprite is drawn on its own grid; rows may be shorter than the widest one
   (they are padded on the right) and the result is centred in a 16 x 16 cell. */
WG.pal = {
  k: '#1a1416', w: '#fffdf9', t: '#d8d0c4', s: '#a49c91', S: '#6f6861',
  p: '#c45c8a', P: '#9e3d6b', q: '#f5dfe9', m: '#e3a6c1', r: '#6e2449',
  a: '#e8a44a', A: '#b8761f', y: '#f9e7cb',
  g: '#7f9b4e', G: '#56703a', h: '#a9bf72',
  b: '#8a5636', B: '#5e3a24', n: '#b57d4f'
};

WG.sprites = {
  laptop: [
    '..kkkkkkkkkkkk..',
    '..kSSSSSSSSSSk..',
    '..kSqqqqqqqqSk..',
    '..kSqmmqqqqqSk..',
    '..kSqqqqaaqqSk..',
    '..kSqpppqqqqSk..',
    '..kSqqqqqqqqSk..',
    '..kSSSSSSSSSSk..',
    '..kkkkkkkkkkkk..',
    '.kttttttttttttk.',
    'ktsststststststk',
    'kttttttkkttttttk',
    'kkkkkkkkkkkkkkkk'
  ],
  broccoli: [
    '....kkkk.kkk..',
    '..kknnbbknbbk.',
    '.knbbbBbbbbBBk',
    'kbbBhbbBhbbBgk',
    'khggGghggGghgk',
    'kggGgggGgggGGk',
    '.kgGGkgGGkGGk.',
    '..kk.khhk.kk..',
    '.....khgk.....',
    '.....khgk.....',
    '.....kggk.....',
    '......kk......'
  ],
  crafting: [
    'kkkkkkkkkkkkkkkk',
    'kyyyykyyyykyyyyk',
    'kynnnkynnnkynnnk',
    'kkkkkkkkkkkkkkkk',
    'kbbbbbbbbbbbbbbk',
    'kbnnbbbbbbbbnnbk',
    'kbnkkkbbbbkkknbk',
    'kbnkSkbbbbkSknbk',
    'kbnkSkkbbkkSknbk',
    'kbnbkSkbbkSkbnbk',
    'kbnbbkSkkSkbbnbk',
    'kbnbbbkSSkbbbnbk',
    'kbnbbbbkkbbbbnbk',
    'kbnnbbbbbbbbnnbk',
    'kBBBBBBBBBBBBBBk',
    'kkkkkkkkkkkkkkkk'
  ],
  compass: [
    '.....kkkk.....',
    '...kkttttkk...',
    '..ktwwwwwwtk..',
    '.ktwwwwpwwwtk.',
    '.ktwwwwpwwwtk.',
    'ktwwwwppwwwwtk',
    'ktwwwwpkwwwwtk',
    'ktwwwwkSwwwwtk',
    'ktwwwwSSwwwwtk',
    '.ktwwwSwwwwtk.',
    '.ktwwwSwwwwtk.',
    '..ktwwwwwwtk..',
    '...kkttttkk...',
    '.....kkkk.....'
  ],
  star: [
    '.......kk.......',
    '......kyak......',
    '......kyak......',
    '.....kyaaak.....',
    '.....kyaaak.....',
    'kkkkkyaaaaakkkkk',
    'kyyyyaaaaaaaaaAk',
    '.kyaaaaaaaaaaAk.',
    '..kaaaaaaaaaAk..',
    '...kaaaaaaaAk...',
    '...kaaaaaaaAk...',
    '..kaaaaaaaaaAk..',
    '..kaaaAkkAaaAk..',
    '.kaaaAk..kAaaAk.',
    '.kaaAk....kAaAk.',
    '.kkkk......kkkk.'
  ],
  book: [
    '..kkkkkkkkkkk.',
    '.kPppppppppppk',
    '.kPppppppppppk',
    '.kPppyyyyyyppk',
    '.kPppyAAAAyppk',
    '.kPppyyyyyyppk',
    '.kPppppppppppk',
    '.kPppppppppppk',
    '.kPppppppppppk',
    '.kPppppppppppk',
    '.kPwtwtwtwtwtk',
    '.kPkkkkkkkkkkk',
    '..kk..........'
  ],
  torch: [
    '..q.q..',
    '.qkkkq.',
    '.kpqpk.',
    '.kpppk.',
    'q.kPk.q',
    '..knk..',
    '..kbk..',
    '..knk..',
    '..kbk..',
    '..knk..',
    '..kBk..',
    '..kkk..'
  ],
  bubble: [
    '.kkkkkkkkkkkkkk.',
    'kwwwwwwwwwwwwwtk',
    'kwwwwwwwwwwwwwtk',
    'kwwppwwppwwppwtk',
    'kwwppwwppwwppwtk',
    'kwwwwwwwwwwwwwtk',
    'kwtttttttttttttk',
    '.kkkkwtkkkkkkkk.',
    '....kwk.........',
    '....kk..........'
  ],
  sign: [
    'kkkkkkkkkkkkkkkk',
    'kqqqqqqqqqqqqqqk',
    'kqmmmmmmmmmmmmqk',
    'kqmkkkkkkkkkmmqk',
    'kqmmmmmmmmmmmmqk',
    'kqmkkkkkkkmmmmqk',
    'kqmmmmmmmmmmmmqk',
    'kPPPPPPPPPPPPPPk',
    'kkkkkkknbkkkkkkk',
    '......knbk......',
    '......knbk......',
    '......knbk......',
    '......knBk......',
    '......kkkk......'
  ],
  grass: [
    'kkkkkkkkkkkkkkkk',
    'khhghhhghhghhhgk',
    'kgghgggGgghggGgk',
    'kgGgGgGbgGgGbGgk',
    'kbGbbGbbbGbbbGbk',
    'kbbnbbbbBbbnbbbk',
    'kbbbbBbbbbbbbBbk',
    'kbnbbbbbnbbBbbbk',
    'kbbbBbbbbbbbbbnk',
    'kbbbbbnbbBbbbbbk',
    'kBbbbbbbbbbnbbbk',
    'kbbnbbBbbbbbbBbk',
    'kbbbbbbbnbbbbbbk',
    'kbBbbnbbbbbBbbnk',
    'kbbbbbbbbbbbbbbk',
    'kkkkkkkkkkkkkkkk'
  ],
  apple: [
    '......kk......',
    '......kbk.kk..',
    '......kbkkgGk.',
    '..kkkkkbkkkk..',
    '.kpqqppkppppk.',
    'kpqwqpppppppPk',
    'kpqqppppppppPk',
    'kpqpppppppppPk',
    'kppppppppppPPk',
    'kpppppppppppPk',
    '.kppppppppPPk.',
    '.kpppppppPPPk.',
    '..kkpPkkPPkk..',
    '....kk..kk....'
  ],
  lock: [
    '....kkkkkk....',
    '...kttttttk...',
    '..ktkkkkkktk..',
    '..ktk....ktk..',
    '..ktk....ktk..',
    '.kkkkkkkkkkkk.',
    '.kyaaaaaaaaAk.',
    '.kaaaaaaaaaAk.',
    '.kaaaakkaaaAk.',
    '.kaaaakkaaaAk.',
    '.kaaaaakaaaAk.',
    '.kaaaaaaaaaAk.',
    '.kAAAAAAAAAAk.',
    '.kkkkkkkkkkkk.'
  ],
  map: [
    'kkkkkkkkkkkkkkkk',
    'kyyyyyyyyyyyyyyk',
    'kyhhhgggqqqqqqyk',
    'kyhgggggqqmmqqyk',
    'kygggGgqqqmmqqyk',
    'kyggGGgqqqqqqtyk',
    'kyhgggqqqqqtttyk',
    'kyhhgqqqqtttttyk',
    'kyhgqqqqttttssyk',
    'kygqqqqqtttsssyk',
    'kyqqqqqtttsssSyk',
    'kyqqqpqtttssSSyk',
    'kyqqqqqttsssSSyk',
    'kyyyyyyyyyyyyyyk',
    'kkkkkkkkkkkkkkkk'
  ],
  trophy: [
    '..kkkkkkkkkk..',
    'kkkyaaaaaaAkkk',
    'kakyaaaaaaAkak',
    'kakaaaaaaaAkak',
    '.kkaaaaaaaAkk.',
    '...kaaaaaAk...',
    '....kaaaAk....',
    '.....kaAk.....',
    '.....kaAk.....',
    '....kkaAkk....',
    '...kaaaaaAk...',
    '...kkkkkkkk...'
  ],
  chest: [
    'kkkkkkkkkkkkkkkk',
    'knnnnnnnnnnnnnnk',
    'knbbbbbbbbbbbbBk',
    'knbbbbbbbbbbbbBk',
    'kBBBBBBkkBBBBBBk',
    'kkkkkkkyakkkkkkk',
    'knnnnnkAAknnnnnk',
    'knbbbbbkkbbbbbBk',
    'knbbbbbbbbbbbbBk',
    'knbbbbbbbbbbbbBk',
    'knbbbbbbbbbbbbBk',
    'kBBBBBBBBBBBBBBk',
    'kkkkkkkkkkkkkkkk'
  ],
  flower: [
    '.....kkkk.....',
    '....kmqqmk....',
    '..kkkmqqmkkk..',
    '.kmqmkmmkmqmk.',
    '.kqqmmaammqqk.',
    '.kmmmaayammmk.',
    '..kkmmaammkk..',
    '..kmqqmmqqmk..',
    '..kmqmkkmqmk..',
    '...kkk..kkk...'
  ],
  shelf: [
    'kkkkkkkkkkkkkkkk',
    'knnnnnnnnnnnnnnk',
    'kBBBBBBBBBBBBBBk',
    'kpPaAqkpPmkaApPk',
    'kpPaAqkpPmkaApPk',
    'kpPaAqkpPmkaApPk',
    'kpPaAqkpPmkaApPk',
    'knnnnnnnnnnnnnnk',
    'kBBBBBBBBBBBBBBk',
    'kaAkqmpPkpPaAkqk',
    'kaAkqmpPkpPaAkqk',
    'kaAkqmpPkpPaAkqk',
    'kaAkqmpPkpPaAkqk',
    'knnnnnnnnnnnnnnk',
    'kkkkkkkkkkkkkkkk'
  ],
  key: [
    '.kkkkk..........',
    'kaayaak.........',
    'kak.kak.........',
    'kak.kAkkkkkkkkk.',
    'kak.kAaaaaaaaaak',
    'kaaaaakkkkkAkAk.',
    '.kkkkk....kkkkk.'
  ],
  board: [
    'kkkkkkkkkkkkkkkk',
    'knnnnnnnnnnnnnnk',
    'knGGGGGGGGGGGGnk',
    'knGwwwGGGGGGGGnk',
    'knGGGGGwGwGGGGnk',
    'knGwwGGGwGGGGGnk',
    'knGGGGGwGwGwwGnk',
    'knGGGGGGGGGGGGnk',
    'knnnnnnnnnnnnnnk',
    'kkkkkkkkkkkkkkkk',
    '...kb......bk...',
    '...kb......bk...',
    '...kk......kk...'
  ],
  bug: [
    '..k......k..',
    '...k....k...',
    '....kkkk....',
    '...kSSSSk...',
    'k.kkkkkkkk.k',
    '.kkqppkppPkk',
    '..kqppkppPk.',
    'kkkpppkppPkk',
    '..kpppkppPk.',
    '.kkpppkppPkk',
    'k..kPPkPPk.k',
    '....kkkk....'
  ],
  duo: [
    '.......kkkkkkkk.',
    '.......kAAAAAAk.',
    '.......kaAAAAak.',
    'kkkkkkkknnnnnnk.',
    'kBBBBBBknknnknk.',
    'kBbbbbBknnnnnnk.',
    'kyyyyyyknnPPnnk.',
    'kykyykykkkkkkkk.',
    'kyyyyyyk........',
    'kyyPPyyk........',
    'kkkkkkkk........'
  ],
  download: [
    '.....kkkk.....',
    '.....kyak.....',
    '.....kyak.....',
    '.....kyak.....',
    '.kkkkkyakkkkk.',
    '..kaaaaaaaAk..',
    '...kaaaaaAk...',
    '....kaaaAk....',
    '.....kaAk.....',
    '......kk......',
    '..............',
    'kk..........kk',
    'ktkkkkkkkkkktk',
    'kttttttttttttk',
    'kkkkkkkkkkkkkk'
  ],
  plus: [
    '.....kkkk.....',
    '.....kyak.....',
    '.....kyak.....',
    '.....kyak.....',
    '.....kyak.....',
    'kkkkkkyakkkkkk',
    'kyyyyyyaaaaaak',
    'kaaaaaaaaaaaAk',
    'kkkkkkaAkkkkkk',
    '.....kaAk.....',
    '.....kaAk.....',
    '.....kaAk.....',
    '.....kaAk.....',
    '.....kkkk.....'
  ],
  pick: [
    '...kkkkkkk......',
    '..ktttttttkk....',
    '.kttkkkkkSStk...',
    '..kk...kbkSSk...',
    '......kbk.kSk...',
    '.....kbk...kSk..',
    '....kbk.....kk..',
    '...kbk..........',
    '..kbk...........',
    '.kbk............',
    'kbk.............',
    'kk..............'
  ],
  phone: [
    '..kkkkkkkkkk..',
    '..kSSSSSSSSk..',
    '..kSqqqqqqSk..',
    '..kSqmmqqqSk..',
    '..kSqqqqqqSk..',
    '..kSqqqmmqSk..',
    '..kSqqqqqqSk..',
    '..kSqmmmqqSk..',
    '..kSqqqqqqSk..',
    '..kSqqqqqqSk..',
    '..kSSSSSSSSk..',
    '..kSSSkkSSSk..',
    '..kSSSSSSSSk..',
    '..kkkkkkkkkk..'
  ],
  shield: [
    'kkkkkkkkkkkk',
    'kwwwwwppppPk',
    'kwwwwwppppPk',
    'kwwwwwppppPk',
    'kpppppwwwwtk',
    'kpppppwwwwtk',
    '.kppppwwwtk.',
    '.kppppwwwtk.',
    '..kpppwwtk..',
    '...kppwtk...',
    '....kkkk....'
  ],
  smile: [
    '...kkkkkk...',
    '.kkaaaaaakk.',
    '.kayaaaaaak.',
    'kaakaaaakaak',
    'kaakaaaakaak',
    'kaaaaaaaaaAk',
    'kakkkkkkkkAk',
    'kaakPppPkaAk',
    '.kaakkkkaAk.',
    '.kkaaaaAAkk.',
    '...kkkkkk...'
  ],
  heart: [
    '..kkkk....kkkk..',
    '.kppppk..kppppk.',
    'kpqqpppkkpppppPk',
    'kpqppppppppppPPk',
    'kpppppppppppppPk',
    'kpppppppppppppPk',
    '.kppppppppppPPk.',
    '..kpppppppppPk..',
    '...kpppppppPk...',
    '....kpppppPk....',
    '.....kpppPk.....',
    '......kpPk......',
    '.......kk.......'
  ],
  code: [
    'kkkkkkkkkkkkkkkk',
    'kSSSSSSSSSSSSSSk',
    'kSkkkkkkkkkkkkSk',
    'kSkkkkkkkkkkkkSk',
    'kSkkpkkkkpkpkkSk',
    'kSkpkkkkpkkkpkSk',
    'kSpkkkkkpkkkkpSk',
    'kSkpkkkpkkkkpkSk',
    'kSkkpkkpkkkpkkSk',
    'kSkkkkkkkkkkkkSk',
    'kSSSSSSSSSSSSSSk',
    'kkkkkkkkkkkkkkkk'
  ],
  mee: [
    'kkkkkkkkkkkkkkkk',
    'kSSSSSSSSSSSSSSk',
    'kkkkkSSSSSSkkkak',
    '....kSSSSSSk..a.',
    '..kkkkkkkkkkkk.a',
    '..khhghhhghhgk.A',
    '..kgGgGggGgGgk..',
    '..kbGbbGbbGbbk..',
    '..kbbnbbbbnbbk..',
    '..kbbbbBbbbbbk..',
    '..kbnbbbbbBbbk..',
    '..kbbbBbbnbbbk..',
    '..kbbbbbbbbbbk..',
    '..kkkkkkkkkkkk..'
  ],
  pot: [
    '......kkkk......',
    '....kkmqqmkk....',
    '...kmqqmmqqmk...',
    '..kmqmmqqmmqmk..',
    '..kmmqqmmqqmmk..',
    '...kmmmkkmmmk...',
    '....kkkbBkkk....',
    '......kbBk......',
    '......kbBk......',
    '..kkkkkkkkkkkk..',
    '..kAaaaaaaaaAk..',
    '..kkkkkkkkkkkk..',
    '...kAaaaaaaAk...',
    '...kAaaaaaaAk...',
    '...kAAaaaaAAk...',
    '...kkkkkkkkkk...'
  ],
  lantern: [
    '.....kkkk.....',
    '.....k..k.....',
    '....kkkkkk....',
    '...kSSSSSSk...',
    '...kkkkkkkk...',
    '...kSyyyaSk...',
    '...kkyyaakk...',
    '...kSyaaaSk...',
    '...kSaaaASk...',
    '...kkkkkkkk...',
    '...kSSSSSSk...',
    '....kkkkkk....'
  ],
  person: [
    '....kkkkkkkk....',
    '....kBBBBBBk....',
    '....kyyyyyyk....',
    '....kykyykyk....',
    '....kyyyyyyk....',
    '....kkkkkkkk....',
    '..kkppppppppkk..',
    '..kpkppppppkpk..',
    '..kykppppppkyk..',
    '..kkkPPPPPPkkk..',
    '....kSSkkSSk....',
    '....kSSkkSSk....',
    '....kkkkkkkk....'
  ]
};

/* derived sprites */
(function () {
  // a cracked, dimmer star for the one-star section
  var s = WG.sprites.star.map(function (r) { return r.replace(/y/g, 'a').replace(/a/g, 'A'); });
  var crack = [[7, 3], [8, 4], [7, 5], [6, 6], [7, 7], [8, 8], [9, 9], [8, 10], [7, 11]];
  crack.forEach(function (c) { var r = s[c[1]]; s[c[1]] = r.slice(0, c[0]) + 'k' + r.slice(c[0] + 1); });
  WG.sprites.starcrack = s;
  // a broken heart in muted pinks
  var h = WG.sprites.heart.map(function (r) { return r.replace(/p/g, 'm').replace(/P/g, 'P'); });
  [[7, 2], [7, 3], [8, 4], [7, 5], [8, 6], [7, 7], [8, 8], [7, 9]].forEach(function (c) { var r = h[c[1]]; h[c[1]] = r.slice(0, c[0]) + 'k' + r.slice(c[0] + 1); });
  WG.sprites.heartbroken = h;
})();

/* sprites used only by the dataset explorer */
(function () {
  var S = WG.sprites;
  // an unlit star, for ratings
  S.starOff = S.star.map(function (r) { return r.replace(/y/g, 't').replace(/a/g, 's').replace(/A/g, 'S'); });
  S.search = [
    '..kkkkk.....',
    '.kwwwwwk....',
    'kwqqqqqwk...',
    'kwqmqqqwk...',
    'kwqqqqqwk...',
    'kwqqqqqwk...',
    '.kwwwwwkk...',
    '..kkkkkSSk..',
    '.......kSSk.',
    '........kSSk',
    '.........kk.'
  ];
  S.funnel = [
    'kkkkkkkkkkkkkk',
    'kyyyyyyyyyyyAk',
    '.kyaaaaaaaaAk.',
    '..kyaaaaaaAk..',
    '...kyaaaaAk...',
    '....kyaaAk....',
    '.....kaAk.....',
    '.....kaAk.....',
    '.....kaAk.....',
    '.....kaAkk....',
    '.....kkkk.....'
  ];
  S.link = [
    '....kkkk......',
    '...kttttk.....',
    '..ktkkkktk....',
    '..ktk..ktk....',
    '..ktk.kkkkk...',
    '..ktk.kpPpk...',
    '..ktkkkpkpkk..',
    '...kttkpkpttk.',
    '....kkkpkpkk..',
    '.....kpPpk....',
    '.....kkkkk....'
  ];
})();

/* ------------------------------------------------------------------ painters
   The same small procedural textures as the slides, drawn once on canvases. */
WG.px = (function () {
  var root = document.documentElement;
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(w, h, seed, fn) {
    var c = canvas(w, h), x = c.getContext('2d'), r = rng(seed);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var col = fn(i, j, r);
      if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    }
    return c;
  }
  function url(c) { return "url('" + c.toDataURL() + "')"; }
  var cache = {};
  function sprite(name) {
    if (cache[name]) return cache[name];
    var rows = WG.sprites[name], c = canvas(16, 16), x = c.getContext('2d');
    if (rows) {
      var w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      var ox = Math.floor((16 - w) / 2), oy = Math.floor((16 - rows.length) / 2);
      rows.forEach(function (r, j) {
        for (var i = 0; i < r.length; i++) { var col = WG.pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(ox + i, oy + j, 1, 1); } }
      });
    }
    return (cache[name] = c.toDataURL());
  }
  function img(name, s, cls) {
    return '<img class="spr' + (cls ? ' ' + cls : '') + '" src="' + sprite(name) + '" width="' + (16 * s) + '" height="' + (16 * s) + '" alt="">';
  }
  function paint(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('img.spr[data-spr]'), function (el) {
      if (el.dataset.done) return;
      var s = +(el.dataset.s || 2);
      el.src = sprite(el.dataset.spr); el.width = el.height = 16 * s; el.dataset.done = '1';
    });
  }
  function blockTexture(spec, seed) {
    var kind = spec[0], a = spec[1], b = spec[2], c = spec[3];
    return tex(16, 16, seed, function (x, y, r) {
      var t = r();
      if (kind === 'planks') {
        var row = Math.floor(y / 4), seam = y % 4 === 3, joint = ((x + (row % 2 ? 8 : 0)) % 16) === 0;
        if (seam || joint) return b;
        return t < .14 ? c : a;
      }
      if (kind === 'leaves') return t < .16 ? b : t < .26 ? c : (t < .3 ? 'rgba(0,0,0,0)' : a);
      return t < .2 ? b : t < .32 ? c : a;
    });
  }
  // a box texture is one large image covering the box, so Safari never shows a repeat seam
  function big(c, nx, ny) {
    var b = canvas(c.width * nx, c.height * ny), x = b.getContext('2d');
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) x.drawImage(c, i * c.width, j * c.height);
    return b;
  }
  function textures() {
    var T = {};
    // the wall: woven diagonal lattice, after freaksaint.neocities.org
    T.lattice = tex(36, 36, 1, function (x, y) {
      var u = (x + y) % 36, v = (x - y + 36) % 36;
      var a = (u % 6 < 2) && (u < 18), b = (v % 6 < 2) && (v >= 18);
      if (a && b) return 'rgba(196,92,138,.20)';
      if (a || b) return 'rgba(196,92,138,.11)';
      return null;
    });
    T.woven = tex(48, 48, 2, function (x, y, r) {
      var tx = x % 4 === 0, ty = y % 4 === 0, bx = x % 24 < 3, by = y % 24 < 3;
      if (bx && by) return 'rgba(196,92,138,.20)';
      if (bx || by) return 'rgba(196,92,138,.09)';
      if (tx && ty) return 'rgba(255,255,255,.05)';
      if (tx || ty) return r() < .6 ? 'rgba(255,255,255,.035)' : null;
      return r() < .08 ? 'rgba(0,0,0,.18)' : null;
    });
    T.stone = tex(16, 16, 6, function (x, y, r) { var t = r(); return t < .18 ? '#8f877c' : t < .3 ? '#bdb5aa' : '#a49c91'; });
    T.dots = big(tex(4, 4, 3, function (x, y) { return x === 0 && y === 0 ? 'rgba(196,92,138,.09)' : null; }), 128, 128);
    T.check = big(tex(2, 2, 4, function (x, y) { return (x + y) % 2 ? 'rgba(26,20,22,.07)' : null; }), 256, 16);
    T.wood = big(blockTexture(['planks', '#8a5636', '#5e3a24', '#b57d4f'], 34), 32, 6);
    T.oak = big(blockTexture(['planks', '#b57d4f', '#8a5636', '#d39b68'], 21), 32, 6);
    T.leaves = big(blockTexture(['leaves', '#7f9b4e', '#56703a', '#a9bf72'], 29), 32, 6);
    T.dirt = big(tex(16, 16, 7, function (x, y, r) { var t = r(); return t < .14 ? '#2c211e' : t < .24 ? '#4b3a34' : t < .3 ? '#53403a' : '#3b2e2a'; }), 20, 4);
    Object.keys(T).forEach(function (k) { root.style.setProperty('--tex-' + k, url(T[k])); });
  }
  return { rng: rng, canvas: canvas, sprite: sprite, img: img, paint: paint, textures: textures };
})();
