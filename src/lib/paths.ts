/**
 * Content of the route map "Paths of Sanātana Dharma": five lines that all start
 * in the Veda and meet at shared interchanges, plus the Nāstika schools that run
 * alongside but are not stops on any line.
 */

const WIKI = 'https://en.wikipedia.org/wiki/Special:Search?go=Go&search=';

/** A Wikipedia search link; it opens the article when the title matches exactly. */
const wiki = (term: string): string => `${WIKI}${encodeURIComponent(term).replace(/%20/g, '+')}`;

/** A named link to a source. */
export interface Source {
  /** Link text. */
  label: string;
  /** Address of the page. */
  url: string;
}

/** A station on a line, or an interchange where the lines meet. */
export interface Stop {
  /** The question this station answers. */
  question: string;
  /** The tradition or text-family that answers it. */
  name: string;
  /** The texts and teachers, in a short phrase. */
  texts: string;
  /** Where to read more. */
  source: Source;
  /** Further sources, for a station that holds several schools. */
  more?: Source[];
}

/** Which stretch of the map a station sits in: before, between or after the two interchanges. */
export type Section = 0 | 1 | 2;

/** A line of the map and the stations it calls at. */
export interface Line {
  /** Short key. */
  id: 'shastra' | 'karma' | 'jnana' | 'yoga' | 'bhakti';
  /** Name shown on the line. */
  name: string;
  /** What the line is about. */
  tagline: string;
  /** Line colour (meets contrast on the cream page). */
  color: string;
  /** Stations in order, each tagged with the stretch it is in. */
  stops: [Section, Stop][];
}

/** An interchange or end of the network. */
export interface Hub extends Stop {
  /** Label above the question, such as "Interchange". */
  kind: string;
}

const hub = (kind: string, question: string, name: string, texts: string, label: string, url: string): Hub => ({
  kind, question, name, texts, source: { label, url },
});

/** The origin of every line. */
export const START: Hub = hub('Start', 'What did the ṛṣis hear?', 'Śruti · the Veda',
  'Ṛg, Yajur, Sāma and Atharva: every line starts here.', 'Vedas', wiki('Vedas'));

/** The two interchanges between the start and the terminus, in order. */
export const INTERCHANGES: [Hub, Hub] = [
  hub('Interchange', 'Who am I? What is real?', 'Upaniṣad · ātman, Brahman',
    'Bṛhadāraṇyaka and Chāndogya; the Kaṭha defines yoga; the Śvetāśvatara speaks of bhakti.',
    'Upaniṣads', 'https://iep.utm.edu/upanisad/'),
  hub('Grand interchange', 'What should I do, and why?', 'Itihāsa · Bhagavad Gītā',
    'The Mahābhārata (with the Mokṣadharma and Nārāyaṇīya) and the Rāmāyaṇa. The Gītā joins all four paths.',
    'Bhagavad Gītā', 'https://iep.utm.edu/bhagavad-gita/'),
];

/** The end of every line. */
export const TERMINUS: Hub = hub('Terminus', 'Where do the paths lead?', 'Mokṣa · liberation',
  'Mukti, kaivalya and apavarga. In many bhakti schools, liberation is eternal loving service of God.',
  'Mokṣa', wiki('Moksha'));

const stop = (question: string, name: string, texts: string, label: string, url: string, more?: Source[]): Stop => ({
  question, name, texts, source: { label, url }, ...(more ? { more } : {}),
});

/** The five lines, in the order shown. */
export const LINES: Line[] = [
  {
    id: 'shastra', name: 'Śāstra', tagline: 'sciences & arts', color: '#a87410',
    stops: [
      [0, stop('How is the sacred word kept exact?', 'Vedāṅga',
        'Śikṣā (sound), Chandas (metre), Vyākaraṇa (grammar, Pāṇini) and Nirukta (etymology, Yāska); later Bhartṛhari’s Vākyapadīya.',
        'Vedāṅga', wiki('Vedanga'))],
      [0, stop('How are altar and time measured?', 'Śulba · Jyotiṣa',
        'The Śulba Sūtras (altar geometry) and the Vedāṅga Jyotiṣa (Lagadha, the calendar).',
        'Śulba Sūtras', wiki('Shulba Sutras'))],
      [0, stop('How do numbers and stars work?', 'Gaṇita · Jyotiḥśāstra',
        'Āryabhaṭa, Brahmagupta, Bhāskara II and the Kerala school.',
        'Indian mathematics', wiki('Indian mathematics'))],
      [1, stop('How do we keep the body fit for dharma?', 'Āyurveda',
        'Caraka and Suśruta, drawing on Sāṃkhya and Nyāya-Vaiśeṣika ideas.',
        'Āyurveda', wiki('Ayurveda'))],
      [1, stop('Why does art move us?', 'Nāṭya · rasa',
        'Bharata’s Nāṭyaśāstra, then Abhinavagupta, then bhakti-rasa in the Gauḍīya school.',
        'Nāṭyaśāstra', wiki('Natya Shastra'))],
      [2, stop('How should space be ordered?', 'Vāstu · Śilpa',
        'Mānasāra and Mayamata; temple rules in the Āgamas.',
        'Vāstu śāstra', wiki('Vastu shastra'))],
      [2, stop('How should a realm be governed?', 'Artha · Nīti',
        'Kauṭilya’s Arthaśāstra, the Pañcatantra and the Hitopadeśa.',
        'Arthaśāstra', wiki('Arthashastra'))],
      [2, stop('How is pleasure kept within dharma?', 'Kāma',
        'Vātsyāyana’s Kāmasūtra; Bhartṛhari’s Śṛṅgāraśataka.',
        'Kāma', wiki('Kama'))],
      [2, stop('What is a whole, well-lived life?', 'Puruṣārtha',
        'Dharma, artha and kāma, held within the search for mokṣa.',
        'Puruṣārtha', wiki('Purushartha'))],
    ],
  },
  {
    id: 'karma', name: 'Karma', tagline: 'path of action', color: '#c2491d',
    stops: [
      [0, stop('Why does the ritual work?', 'Brāhmaṇa · yajña',
        'The Śatapatha, Aitareya and other Brāhmaṇas.',
        'Brāhmaṇas', wiki('Brahmanas'))],
      [0, stop('How is the rite done rightly?', 'Kalpa Sūtra',
        'The Śrauta (altar), Gṛhya (home) and Dharma Sūtras.',
        'Kalpa', wiki('Kalpa (Vedanga)'))],
      [0, stop('What is dharma?', 'Pūrva Mīmāṃsā · vidhi',
        'Jaimini, Śabara and Kumārila: how to read Vedic commands.',
        'Mīmāṃsā', wiki('Mimamsa'))],
      [2, stop('How should society live by dharma?', 'Dharmaśāstra',
        'Manu and Yājñavalkya, read with Mīmāṃsā’s rules of interpretation.',
        'Dharmaśāstra', wiki('Dharmashastra'))],
      [2, stop('How is dharma applied in each age?', 'Nibandha · vyavahāra',
        'The Mitākṣarā and Dāyabhāga, and later legal commentaries and digests.',
        'Mitākṣarā', wiki('Mitakshara'))],
      [2, stop('Can action itself set us free?', 'Karma-yoga',
        'Gītā 2.47 and chapters 3–5: act without craving for the fruit, and such action purifies the mind.',
        'Karma yoga', wiki('Karma yoga'))],
    ],
  },
  {
    id: 'jnana', name: 'Jñāna', tagline: 'path of knowledge', color: '#1f5a99',
    stops: [
      [0, stop('What does the ritual mean within?', 'Āraṇyaka · upāsana',
        'The Aitareya and Taittirīya Āraṇyakas, where ritual turns into meditation.',
        'Āraṇyakas', wiki('Aranyaka'))],
      [1, stop('How do we know anything is true?', 'Nyāya-Vaiśeṣika · pramāṇa',
        'Gautama and Kaṇāda, sharpened in debate with the Buddhists.',
        'Nyāya', 'https://iep.utm.edu/nyaya/')],
      [2, stop('How do the Upaniṣads agree?', 'Brahma Sūtra · samanvaya',
        'Bādarāyaṇa; chapter 2 answers the Sāṃkhya, Buddhist and Jain views.',
        'Brahma Sūtras', wiki('Brahma Sutras'))],
      [2, stop('How are Self, world and God related?', 'Vedānta · bhāṣya',
        'Advaita (Śaṅkara), Viśiṣṭādvaita (Rāmānuja), Dvaita (Madhva) and other schools.',
        'Vedānta', wiki('Vedanta'), [
          { label: 'Advaita', url: 'https://iep.utm.edu/advaita-vedanta/' },
          { label: 'Viśiṣṭādvaita', url: 'https://iep.utm.edu/ramanuja/' },
          { label: 'Dvaita', url: 'https://iep.utm.edu/madhva/' },
        ])],
      [2, stop('How is truth realised, not just known?', 'Nididhyāsana',
        'Hear, reflect, then contemplate (Bṛhadāraṇyaka 2.4.5); Śaṅkara’s Upadeśasāhasrī.',
        'Nididhyāsana', wiki('Nididhyasana'))],
    ],
  },
  {
    id: 'yoga', name: 'Yoga', tagline: 'path of discipline', color: '#2a7a4b',
    stops: [
      [1, stop('What binds the self to the world?', 'Sāṃkhya · puruṣa, prakṛti',
        'Kapila’s school and the Sāṃkhya Kārikā; teachings in the Mokṣadharma.',
        'Sāṃkhya', 'https://iep.utm.edu/sankhya/')],
      [2, stop('How do I still the mind?', 'Citta-vṛtti-nirodha',
        'Patañjali’s Yoga Sūtras and Vyāsa’s Bhāṣya: the eight limbs.',
        'Yoga', 'https://iep.utm.edu/yoga/')],
      [2, stop('Can the body be the path?', 'Haṭha · Tantra',
        'The Haṭha Yoga Pradīpikā; Nātha and Tantric lineages.',
        'Haṭha yoga', wiki('Hatha yoga'))],
      [2, stop('Is the world a dream of the mind?', 'Yoga Vāsiṣṭha',
        'Vasiṣṭha teaches Rāma: yoga meets Advaita.',
        'Yoga Vāsiṣṭha', wiki('Yoga Vasistha'))],
    ],
  },
  {
    id: 'bhakti', name: 'Bhakti', tagline: 'path of devotion', color: '#8e3b78',
    stops: [
      [0, stop('Who are the gods we praise?', 'Stuti · ṛta',
        'Ṛgvedic hymns to Agni, Indra, Varuṇa, Viṣṇu and Rudra.',
        'Ṛgveda', wiki('Rigveda'))],
      [2, stop('Who is God, and how has God acted?', 'Purāṇa · avatāra, līlā',
        'The Viṣṇu, Śiva and Devī Purāṇas, and the Bhāgavata.',
        'Purāṇas', 'https://southasia.ucla.edu/religions/texts/puranas')],
      [2, stop('How do we worship in temple and home?', 'Āgama · pūjā',
        'Pāñcarātra, Śaiva Siddhānta and the Śākta Tantras.',
        'Āgamas', wiki('Agama Hinduism'))],
      [2, stop('Can anyone reach God through love?', 'Bhakti saints · prema',
        'The Āḻvārs and Nāyaṉmārs; Rāmānuja and Caitanya; Basava, Mīrā and Tulsīdās.',
        'Bhakti movement', wiki('Bhakti movement'))],
    ],
  },
];

/** The schools that questioned the Veda; they run beside the network and are not stops on it. */
export const NASTIKA: { color: string; note: string; stops: Stop[] } = {
  color: '#6b7078',
  note: 'These schools did not accept the Veda’s authority, so they are not stations on any line. Their questions still ran alongside every line, and answering them sharpened Nyāya, Mīmāṃsā and Vedānta.',
  stops: [
    stop('Is perception the only proof?', 'Cārvāka · Lokāyata',
      'The Bārhaspatya fragments and Jayarāśi, whose scepticism pushed Nyāya to defend inference.',
      'Indian materialism', 'https://iep.utm.edu/indmat/'),
    stop('Is there a lasting self at all?', 'Bauddha · anātman',
      'The Tripiṭaka, Nāgārjuna and Dignāga, answered by Nyāya, Mīmāṃsā and Vedānta.',
      'Buddha', 'https://iep.utm.edu/buddha/'),
    stop('Can truth have many sides?', 'Jaina · anekāntavāda',
      'Umāsvāti’s Tattvārtha Sūtra; ahiṃsā shaped the wider culture.',
      'Jainism', 'https://iep.utm.edu/jain/'),
    stop('Is everything fated?', 'Ājīvika · niyati',
      'Makkhali Gosāla; known only through the accounts of his critics.',
      'Ājīvika', wiki('Ajivika')),
  ],
};

/** The page's one-line summary, and the fuller reading guide shown behind its ⓘ. */
export const INTRO = 'Every line begins in the Veda and seeks the same end. Pick a line, follow its stations, and change at the interchanges.';

/** How to read the map. */
export const GUIDE = [
  'Each station is a question; the texts beneath it are the tradition’s answers.',
  'The four paths are the yogas the Gītā teaches: karma, jñāna, dhyāna (yoga) and bhakti. The Śāstra line carries the sciences and arts.',
  'Order along a line shows what informed what, not strict dates: many of these traditions grew side by side and shaped one another.',
  'Tradition holds the Veda to be eternal, and much of the Smṛti, Darśana and Āgama literature is understood as unfolding it.',
];

/** Where the stations were checked. */
export const SOURCES: Source[] = [
  { label: 'Internet Encyclopedia of Philosophy', url: 'https://iep.utm.edu/hindu-ph/' },
  { label: 'Stanford Encyclopedia of Philosophy', url: 'https://plato.stanford.edu/entries/early-modern-india/' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Hindu_texts' },
  { label: 'UCLA South Asia', url: 'https://southasia.ucla.edu/religions/texts/puranas' },
];
