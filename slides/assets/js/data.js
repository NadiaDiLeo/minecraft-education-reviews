/* Minecraft Education in user reviews. Talk data.
   Sections on the shelf, the paper's figures as numbers, and the pixel sprites.
   The pages themselves live in index.html. */
window.WG = window.WG || {};

WG.site = 'https://nadiadileo.neocities.org';
WG.dataset = 'https://nadiadileo.github.io/minecraft-education-reviews/dataset';
WG.slides = 'https://nadiadileo.github.io/minecraft-education-reviews/slides';

/* kind: 'title' (the laptop), 'case' (a section), 'end' / 'refs' (closing items).
   group: the part of the talk the case belongs to. icon: sprite name for spine and hotbar. */
WG.items = [
  { id: 'title', kind: 'title', num: '00', title: 'Title screen', icon: 'laptop',
    blurb: 'The reception of Minecraft Education Edition in user reviews: an LLM-assisted thematic analysis.',
    pages: [{ id: 'title', label: 'Title screen' }] },

  { id: 'serious', kind: 'case', num: '01', group: 'bg', title: 'Serious by design', icon: 'broccoli',
    blurb: 'What a serious game is, and why players may not experience it as designers intended.',
    pages: [{ id: 'p-serious', label: 'Games with a purpose' }, { id: 'p-trial', label: 'Beyond the classroom trial' }] },

  { id: 'mee', kind: 'case', num: '02', group: 'bg', title: 'Minecraft Education', icon: 'crafting',
    blurb: 'The case: a classroom version of a commercial game, reviewed in public app stores.',
    pages: [{ id: 'p-mee', label: 'Minecraft Education' }] },

  { id: 'rq', kind: 'case', num: '03', group: 'bg', title: 'Three questions', icon: 'compass',
    blurb: 'Two questions about the reviews, one about the method.',
    pages: [{ id: 'p-rq', label: 'Three questions' }] },

  { id: 'corpus', kind: 'case', num: '04', group: 'method', title: '27,036 reviews', icon: 'star',
    blurb: 'Two app stores, eight years of reviews.',
    pages: [{ id: 'p-corpus', label: '27,036 reviews' }] },

  { id: 'codebook', kind: 'case', num: '05', group: 'method', title: 'The codebook', icon: 'book',
    blurb: 'Fifteen categories, built by hand from the reviews.',
    pages: [{ id: 'p-codebook', label: 'Fifteen categories' }] },

  { id: 'pipeline', kind: 'case', num: '06', group: 'method', title: 'Humans first', icon: 'torch',
    blurb: 'The benchmark the model had to reach before coding the corpus.',
    pages: [{ id: 'p-pipeline', label: 'The pipeline' }, { id: 'p-gate', label: 'Did the model pass?' }] },

  { id: 'thin', kind: 'case', num: '07', group: 'results', title: 'Brief reactions', icon: 'bubble',
    blurb: 'The largest category says very little.',
    pages: [{ id: 'p-thin', label: 'Most reviews say very little' }] },

  { id: 'stars', kind: 'case', num: '08', group: 'results', title: 'One-star reviews', icon: 'starcrack',
    blurb: 'Where the negative reviews gather.',
    pages: [{ id: 'p-stars', label: 'Where the one-star reviews gather' }] },

  { id: 'align', kind: 'case', num: '09', group: 'results', title: 'Promise and reception', icon: 'sign',
    blurb: 'Do reviews confirm what the store description promises?',
    pages: [{ id: 'p-align', label: 'Promise and reception' }] },

  { id: 'free', kind: 'case', num: '10', group: 'results', title: 'Free Minecraft?', icon: 'grass',
    blurb: 'Reviewers disagree on what the app is.',
    pages: [{ id: 'p-free', label: 'School platform or free Minecraft?' }] },

  { id: 'adults', kind: 'case', num: '11', group: 'results', title: 'Parents and teachers', icon: 'apple',
    blurb: 'Adult voices: rare, and focused on the same tensions.',
    pages: [{ id: 'p-adults', label: 'Parents and teachers' }] },

  { id: 'gap', kind: 'case', num: '12', group: 'disc', title: 'Where the gap opens', icon: 'lock',
    blurb: 'Before the lesson starts.',
    pages: [{ id: 'p-gap', label: 'The gap opens before the lesson' }] },

  { id: 'limits', kind: 'case', num: '13', group: 'disc', title: 'Limits and next steps', icon: 'map',
    blurb: 'What reviews cannot show, and what comes next.',
    pages: [{ id: 'p-limits', label: 'What reviews cannot show' }] },

  { id: 'answers', kind: 'case', num: '14', group: 'disc', title: 'Three answers', icon: 'trophy',
    blurb: 'Back to the research questions.',
    pages: [{ id: 'p-answers', label: 'Three answers' }] },

  { id: 'slides', kind: 'end', num: '15', title: 'The slides', icon: 'chest',
    blurb: 'A code to open these slides again on your own device.',
    pages: [{ id: 'p-slides', label: 'See the slides again' }] },

  { id: 'end', kind: 'end', num: '16', title: 'Thank you', icon: 'flower',
    blurb: 'Contacts.',
    pages: [{ id: 'p-end', label: 'Thank you' }] },

  { id: 'refs', kind: 'refs', num: '17', title: 'References', icon: 'shelf',
    blurb: 'Works cited in this talk.',
    pages: [{ id: 'p-refs', label: 'References' }] }
];

WG.groups = {
  bg:      { title: 'Background' },
  method:  { title: 'Method' },
  results: { title: 'Results' },
  disc:    { title: 'Discussion' }
};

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

/* Corpus totals (Sections 4.1 and 5.2). */
WG.corpus = {
  total: 27036, googlePlay: 24268, appStore: 2768,
  ratings: [6390, 1100, 1690, 2995, 14861],          // 1..5 stars; they sum to 27,036
  sentiment: { positive: 13792, negative: 8506, mixed: 2963, neutral: 1775 },
  short: 10815,
  parents: 400, teachers: 73
};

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
