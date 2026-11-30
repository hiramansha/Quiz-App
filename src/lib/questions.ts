export type Question = { q: string; options: string[]; answer: number; explain: string };
export type Subject = {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  questions: Question[];
};

const Q = (q: string, options: string[], answer: number, explain: string): Question => ({ q, options, answer, explain });

export const SUBJECTS: Subject[] = [
  {
    id: "general",
    name: "General Knowledge",
    icon: "Globe",
    blurb: "World facts, capitals and famous firsts.",
    questions: [
      Q("What is the capital of Australia?", ["Sydney", "Melbourne", "Canberra", "Perth"], 2, "Canberra was purpose-built as the capital in 1913."),
      Q("Which is the largest ocean on Earth?", ["Atlantic", "Indian", "Arctic", "Pacific"], 3, "The Pacific covers about a third of Earth's surface."),
      Q("How many continents are there?", ["5", "6", "7", "8"], 2, "Asia, Africa, N. America, S. America, Antarctica, Europe, Australia."),
      Q("Which country is known as the Land of the Rising Sun?", ["China", "Japan", "Korea", "Thailand"], 1, "Japan's name, Nihon, means 'origin of the sun'."),
      Q("What is the tallest mountain in the world?", ["K2", "Kangchenjunga", "Mount Everest", "Lhotse"], 2, "Everest stands at about 8,849 m."),
      Q("Which is the longest river in the world?", ["Amazon", "Nile", "Yangtze", "Indus"], 1, "The Nile is usually measured at about 6,650 km."),
      Q("What is the national language of Pakistan?", ["Punjabi", "English", "Urdu", "Sindhi"], 2, "Urdu is the national language; English is also official."),
      Q("Which planet is called the Red Planet?", ["Venus", "Mars", "Jupiter", "Mercury"], 1, "Iron oxide on its surface makes Mars look red."),
      Q("Who painted the Mona Lisa?", ["Picasso", "Van Gogh", "Leonardo da Vinci", "Michelangelo"], 2, "Leonardo painted it in the early 1500s."),
      Q("Which is the smallest country in the world?", ["Monaco", "Vatican City", "Malta", "San Marino"], 1, "Vatican City is about 0.44 km²."),
    ],
  },
  {
    id: "science",
    name: "Science",
    icon: "FlaskConical",
    blurb: "Physics, chemistry and biology basics.",
    questions: [
      Q("What is the chemical symbol for gold?", ["Go", "Gd", "Au", "Ag"], 2, "Au comes from the Latin 'aurum'."),
      Q("What gas do plants absorb from the air?", ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], 2, "Plants use CO₂ for photosynthesis."),
      Q("What is the speed of light (approx.)?", ["300,000 km/s", "150,000 km/s", "30,000 km/s", "1,000,000 km/s"], 0, "Light travels about 299,792 km per second."),
      Q("Which organ pumps blood through the body?", ["Lungs", "Liver", "Heart", "Kidney"], 2, "The heart beats about 100,000 times a day."),
      Q("What is H₂O commonly called?", ["Salt", "Water", "Hydrogen peroxide", "Ozone"], 1, "Two hydrogen atoms and one oxygen atom."),
      Q("What is the powerhouse of the cell?", ["Nucleus", "Ribosome", "Mitochondria", "Golgi body"], 2, "Mitochondria produce most of the cell's energy (ATP)."),
      Q("What force keeps us on the ground?", ["Magnetism", "Friction", "Gravity", "Inertia"], 2, "Gravity pulls masses toward each other."),
      Q("What is the pH of pure water?", ["5", "7", "9", "14"], 1, "Pure water is neutral at pH 7."),
      Q("Which blood cells fight infection?", ["Red cells", "White cells", "Platelets", "Plasma"], 1, "White blood cells are part of the immune system."),
      Q("Who proposed the theory of relativity?", ["Newton", "Einstein", "Tesla", "Bohr"], 1, "Einstein published special relativity in 1905."),
    ],
  },
  {
    id: "math",
    name: "Mathematics",
    icon: "Calculator",
    blurb: "Arithmetic, algebra and geometry.",
    questions: [
      Q("What is 12 × 12?", ["124", "144", "132", "154"], 1, "12 × 12 = 144."),
      Q("What is the square root of 81?", ["7", "8", "9", "10"], 2, "9 × 9 = 81."),
      Q("Solve: 2x + 6 = 14", ["x = 3", "x = 4", "x = 5", "x = 10"], 1, "2x = 8, so x = 4."),
      Q("How many degrees are in a triangle?", ["90", "180", "270", "360"], 1, "Interior angles of a triangle sum to 180°."),
      Q("What is 15% of 200?", ["15", "20", "30", "45"], 2, "0.15 × 200 = 30."),
      Q("What is the value of π to two decimals?", ["3.12", "3.14", "3.16", "3.41"], 1, "π ≈ 3.14159."),
      Q("Which is a prime number?", ["21", "27", "29", "33"], 2, "29 has no divisors other than 1 and itself."),
      Q("Area of a rectangle 5 × 8?", ["13", "26", "40", "45"], 2, "Area = length × width = 40."),
      Q("What is 2⁵?", ["10", "16", "25", "32"], 3, "2×2×2×2×2 = 32."),
      Q("What is 0.5 as a fraction?", ["1/5", "1/2", "2/5", "5/2"], 1, "0.5 = 5/10 = 1/2."),
    ],
  },
  {
    id: "computer",
    name: "Computer & IT",
    icon: "Cpu",
    blurb: "Hardware, software and the internet.",
    questions: [
      Q("What does CPU stand for?", ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unit"], 0, "The CPU executes program instructions."),
      Q("Which is NOT an operating system?", ["Windows", "Linux", "Oracle", "macOS"], 2, "Oracle is mainly known for databases."),
      Q("What does HTML stand for?", ["Hyper Text Markup Language", "High Tech Modern Language", "Hyperlink Text Mode Language", "Home Tool Markup Language"], 0, "HTML structures web pages."),
      Q("1 byte equals how many bits?", ["4", "8", "16", "32"], 1, "A byte is 8 bits."),
      Q("Which key combination copies text?", ["Ctrl + V", "Ctrl + X", "Ctrl + C", "Ctrl + Z"], 2, "Ctrl + C copies, Ctrl + V pastes."),
      Q("What is RAM used for?", ["Permanent storage", "Temporary working memory", "Printing", "Networking"], 1, "RAM holds data the computer is using right now."),
      Q("Who co-founded Microsoft?", ["Steve Jobs", "Bill Gates", "Mark Zuckerberg", "Elon Musk"], 1, "Bill Gates and Paul Allen founded it in 1975."),
      Q("Which language styles web pages?", ["Python", "CSS", "SQL", "C++"], 1, "CSS controls layout, colours and fonts."),
      Q("What does URL stand for?", ["Uniform Resource Locator", "Universal Run Link", "User Resource Line", "Unified Routing Locator"], 0, "A URL is a web address."),
      Q("Which device is an input device?", ["Monitor", "Printer", "Keyboard", "Speaker"], 2, "Keyboards send input to the computer."),
    ],
  },
  {
    id: "english",
    name: "English",
    icon: "BookOpen",
    blurb: "Grammar, vocabulary and usage.",
    questions: [
      Q("Choose the synonym of 'Happy'.", ["Sad", "Joyful", "Angry", "Tired"], 1, "Joyful means feeling great happiness."),
      Q("What is the plural of 'child'?", ["Childs", "Children", "Childes", "Childrens"], 1, "'Children' is an irregular plural."),
      Q("Choose the antonym of 'Ancient'.", ["Old", "Modern", "Historic", "Aged"], 1, "Modern is the opposite of ancient."),
      Q("She ___ to school every day.", ["go", "goes", "going", "gone"], 1, "Third-person singular takes 'goes'."),
      Q("Which word is a noun?", ["Quickly", "Beautiful", "Happiness", "Run"], 2, "Happiness names a thing (a feeling)."),
      Q("Past tense of 'write'?", ["Writed", "Wrote", "Written", "Writing"], 1, "Write → wrote → written."),
      Q("Which is spelled correctly?", ["Recieve", "Receive", "Receeve", "Riceive"], 1, "'i before e except after c'."),
      Q("An adjective describes a…", ["Verb", "Noun", "Adverb", "Preposition"], 1, "Adjectives modify nouns."),
      Q("Choose the correct article: ___ apple", ["A", "An", "The a", "No article"], 1, "Use 'an' before vowel sounds."),
      Q("'Break a leg' means…", ["Get hurt", "Good luck", "Run fast", "Stop"], 1, "It's an idiom wishing someone good luck."),
    ],
  },
  {
    id: "history",
    name: "History",
    icon: "Landmark",
    blurb: "Empires, leaders and turning points.",
    questions: [
      Q("When did Pakistan gain independence?", ["1945", "1947", "1950", "1971"], 1, "Pakistan became independent on 14 August 1947."),
      Q("Who was the founder of Pakistan?", ["Allama Iqbal", "Liaquat Ali Khan", "Muhammad Ali Jinnah", "Sir Syed Ahmad Khan"], 2, "Quaid-e-Azam Muhammad Ali Jinnah."),
      Q("In which year did World War II end?", ["1918", "1939", "1945", "1950"], 2, "WWII ended in 1945."),
      Q("Who built the Taj Mahal?", ["Akbar", "Shah Jahan", "Babur", "Aurangzeb"], 1, "Shah Jahan built it for Mumtaz Mahal."),
      Q("The Great Wall is in which country?", ["India", "Japan", "China", "Mongolia"], 2, "Built over centuries across northern China."),
      Q("Who was the first man on the Moon?", ["Buzz Aldrin", "Yuri Gagarin", "Neil Armstrong", "John Glenn"], 2, "Neil Armstrong, July 1969."),
      Q("The Pakistan Resolution was passed in…", ["1930", "1940", "1945", "1947"], 1, "Passed in Lahore on 23 March 1940."),
      Q("Which ancient civilization built pyramids at Giza?", ["Romans", "Greeks", "Egyptians", "Persians"], 2, "Built around 2500 BC."),
      Q("Who founded the Mughal Empire?", ["Akbar", "Babur", "Humayun", "Jahangir"], 1, "Babur won the First Battle of Panipat in 1526."),
      Q("Mohenjo-daro belongs to which civilization?", ["Mesopotamian", "Indus Valley", "Chinese", "Mayan"], 1, "A major Indus Valley city in Sindh."),
    ],
  },
  {
    id: "islamiat",
    name: "Islamic Studies",
    icon: "Moon",
    blurb: "Quran, Seerah and Islamic history.",
    questions: [
      Q("How many Surahs are in the Quran?", ["100", "114", "120", "99"], 1, "The Quran has 114 Surahs."),
      Q("Which is the first Surah of the Quran?", ["Al-Baqarah", "Al-Fatiha", "Al-Ikhlas", "Yaseen"], 1, "Surah Al-Fatiha, 'The Opening'."),
      Q("How many pillars of Islam are there?", ["3", "4", "5", "6"], 2, "Shahadah, Salah, Zakat, Sawm, Hajj."),
      Q("In which city was the Prophet ﷺ born?", ["Madinah", "Makkah", "Taif", "Jerusalem"], 1, "Born in Makkah in 570 CE."),
      Q("Which month is the month of fasting?", ["Shawwal", "Rajab", "Ramadan", "Muharram"], 2, "Fasting is obligatory in Ramadan."),
      Q("Who was the first Caliph of Islam?", ["Umar (RA)", "Abu Bakr (RA)", "Usman (RA)", "Ali (RA)"], 1, "Hazrat Abu Bakr Siddique (RA)."),
      Q("The longest Surah in the Quran is…", ["Al-Imran", "An-Nisa", "Al-Baqarah", "Al-Maidah"], 2, "Al-Baqarah has 286 verses."),
      Q("How many daily prayers are obligatory?", ["3", "4", "5", "6"], 2, "Fajr, Zuhr, Asr, Maghrib, Isha."),
      Q("The Hijrah was from Makkah to…", ["Taif", "Madinah", "Abyssinia", "Syria"], 1, "The migration to Madinah in 622 CE."),
      Q("Which angel brought revelation?", ["Mikail", "Israfil", "Jibrail", "Izrail"], 2, "Hazrat Jibrail (AS)."),
    ],
  },
  {
    id: "sports",
    name: "Sports",
    icon: "Trophy",
    blurb: "Cricket, football and the Olympics.",
    questions: [
      Q("How many players in a cricket team on the field?", ["9", "10", "11", "12"], 2, "Each side fields 11 players."),
      Q("Pakistan won the Cricket World Cup in…", ["1987", "1992", "1996", "1999"], 1, "Under Imran Khan in 1992."),
      Q("How often are the Summer Olympics held?", ["Every 2 years", "Every 3 years", "Every 4 years", "Every 5 years"], 2, "Every four years."),
      Q("Which country has won the most FIFA World Cups?", ["Germany", "Argentina", "Italy", "Brazil"], 3, "Brazil has won five."),
      Q("What is the national sport of Pakistan?", ["Cricket", "Hockey", "Squash", "Football"], 1, "Field hockey is the national sport."),
      Q("How long is a standard marathon?", ["21.1 km", "40 km", "42.195 km", "50 km"], 2, "42.195 km (26.2 miles)."),
      Q("In tennis, what is a score of zero called?", ["Nil", "Love", "Duck", "Zero"], 1, "Zero is called 'love'."),
      Q("Which sport uses a shuttlecock?", ["Tennis", "Squash", "Badminton", "Table tennis"], 2, "Badminton."),
      Q("Jahangir Khan was a legend in which sport?", ["Cricket", "Hockey", "Squash", "Boxing"], 2, "He won 555 squash matches in a row."),
      Q("How many rings are on the Olympic flag?", ["4", "5", "6", "7"], 1, "Five rings for five continents."),
    ],
  },
];

export function getSubject(id: string) {
  return SUBJECTS.find((s) => s.id === id);
}

export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTY: Record<Difficulty, { label: string; seconds: number; count: number }> = {
  easy: { label: "Easy", seconds: 30, count: 5 },
  medium: { label: "Medium", seconds: 20, count: 8 },
  hard: { label: "Hard", seconds: 12, count: 10 },
};

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]!;
    a[i] = a[j]!;
    a[j] = t;
  }
  return a;
}
