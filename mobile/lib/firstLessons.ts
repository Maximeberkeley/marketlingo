/**
 * The first lesson in onboarding: a short, playful version of each industry's Day 1, in the shape
 * of the AI demo lesson (a guess, a hands-on step, a quiz). Bundled so it starts instantly and
 * works offline. AI keeps its own demo lesson (components/demo/DemoLesson).
 *
 * Every fact here comes from that industry's verified, hand-written Day 1 lesson (digests in
 * scripts/cases/lessons/<market>.md, with the same sources). Do not add facts from memory: edit
 * the Day 1 lesson first, then mirror it here.
 */

export interface Source { label: string; url: string }

export interface PickStage {
  kind: 'pick';
  tag: string;
  title: string;
  options: { label: string; note?: string; correct?: boolean }[];
  takeaway: string;
  source: Source;
}
export interface RevealStage {
  kind: 'reveal';
  tag: string;
  title: string;
  items: { label: string; detail: string }[];
  takeaway: string;
  source: Source;
}
export interface SortStage {
  kind: 'sort';
  tag: string;
  title: string;
  buckets: string[];
  items: { label: string; bucket: string }[];
  takeaway: string;
  source: Source;
}
export interface OrderStage {
  kind: 'order';
  tag: string;
  title: string;
  /** In the right order; the player shuffles them. */
  steps: string[];
  takeaway: string;
  source: Source;
}
export type HandsOnStage = RevealStage | SortStage | OrderStage;

export interface QuizStage {
  question: string;
  options: string[];
  answer: number;
  hint: string;
  aha: string;
  source: Source;
}

export interface IndustryFirstLesson {
  marketId: string;
  /** The Day 1 lesson's title. */
  title: string;
  /** Small label above the lesson, like "HOW AI ACTUALLY WORKS". */
  topic: string;
  guess: PickStage;
  handsOn: HandsOnStage;
  quiz: QuizStage;
  /** What the learner can now say they know, for the end of the lesson. */
  win: string;
}

const S = {
  railway: { label: 'Railway Age', url: 'https://www.railwayage.com/?p=27569' },
  cfm: { label: 'CFM International', url: 'https://www.cfmaeroengines.com/about' },
  tiers: { label: 'Brennan: aerospace supply tiers', url: 'https://blog.brennaninc.com/what-are-the-three-tiers-in-the-aerospace-supply-chain' },
  azevedo: { label: 'Azevedo et al., 2009', url: 'https://Gwern.net/doc/psychology/neuroscience/2009-azevedo.pdf' },
  mayo: { label: 'Mayo Clinic', url: 'https://mayoclinic.org/brain/sls-20077047' },
  venmo: { label: 'Venmo Help', url: 'https://help.venmo.com/hc/en-us/articles/235399967-Standard-Bank-Transfers-FAQ' },
  clearing: { label: 'Modern Treasury', url: 'https://www.moderntreasury.com/journal/difference-between-settlement-and-clearing' },
  byd: { label: 'electrive', url: 'https://www.electrive.com/2026/01/02/byd-overtakes-tesla-as-worlds-largest-' },
  batteries: { label: 'CnEVPost', url: 'https://cnevpost.com/2026/02/04/global-ev-battery-market-share-2025/' },
  evOutlook: { label: 'IEA Global EV Outlook 2026', url: 'https://iea.org/reports/global-ev-outlook-2026/executive-summary' },
  bio: { label: 'BIO clinical success rates', url: 'https://go.bio.org/rs/490-EHZ-999/images/ClinicalDevelopmentSuccessRates2011_2020.pdf' },
  crs: { label: 'Congressional Research Service', url: 'https://www.everycrsreport.com/reports/RL30989.html' },
  stages: { label: 'Cambridge MedChem Consulting', url: 'https://www.cambridgemedchemconsulting.com/resources/stages.html' },
  foodDollar: { label: 'American Farm Bureau', url: 'https://www.fb.org/market-intel/farmers-receive-less-than-6-cents-of-the-food-dollar' },
  farms: { label: 'DTN', url: 'https://www.dtnpf.com/agriculture/web/AG/news/article/2026/02/17/us-agriculture-loses-15-000-farms' },
  eia: { label: 'US EIA', url: 'https://www.eia.gov/energyexplained/electricity/delivery-to-consumers.php' },
  ferc: { label: 'FERC', url: 'https://www.ferc.gov/industries-data/market-assessments/electric-power-markets' },
  wmo: { label: 'World Meteorological Organization', url: 'https://wmo.int/news/media-centre/wmo-confirms-2024-warmest-year-record-about-155degc-above-pre-industrial-level' },
  carbon: { label: 'Global Carbon Budget', url: 'https://globalcarbonbudget.org/fossil-fuel-co2-emissions-hit-record-high-in-2025/' },
  nasa: { label: 'NASA', url: 'https://science.nasa.gov/climate-change/' },
  change: { label: 'Digital Health News', url: 'https://www.digitalhealthnews.com/uhg-confirms-final-count-in-change-healthcare-breach-192-7-mn-affected' },
  cisa: { label: 'CISA', url: 'https://cisa.gov/news-events/alerts/2024/02/07/cisa-and-partners-release-advisory-prc-sponsored-volt-typhoon-activity-and-supplemental-living-land' },
  cms: { label: 'CMS health spending fact sheet', url: 'https://www.cms.gov/data-research/statistics-trends-and-reports/national-health-expenditure-data/nhe-fact-sheet' },
  trucking: { label: 'American Trucking Associations', url: 'https://trucking.org/news-insights/ata-releases-latest-edition-american-trucking-trends-0' },
  pl: { label: 'NC State Supply Chain Resource Cooperative', url: 'https://scm.ncsu.edu/?p=942' },
  ifr: { label: 'International Federation of Robotics', url: 'https://ifr.org/ifr-press-releases/news/global-robot-demand-in-factories-doubles-over-10-years' },
  cobots: { label: 'International Federation of Robotics', url: 'https://ifr.org/news/how-robots-work-alongside-humans/' },
  launches: { label: 'Jalopnik', url: 'https://www.jalopnik.com/2067687/spacex-half-orbital-rocket-launches-2025/' },
  primes: { label: 'Via Satellite', url: 'https://www.satellitetoday.com/finance/2026/01/29/lockheed-martin-space-sales-grew-4-in-2025/' },
  spaceReport: { label: 'Space Foundation', url: 'https://www.spacefoundation.org/2025/07/22/the-space-report-2025-q2/' },
  block: { label: 'Blockstream glossary', url: 'https://glossary.blockstream.com/block' },
  merge: { label: 'ethereum.org', url: 'https://ethereum.org/roadmap/merge' },
} satisfies Record<string, Source>;

export const FIRST_LESSONS: Record<string, IndustryFirstLesson> = {
  aerospace: {
    marketId: 'aerospace',
    title: 'Who really builds an airliner',
    topic: 'WHO BUILDS AN AIRLINER',
    guess: {
      kind: 'pick',
      tag: 'THE 737 JOURNEY',
      title: 'A 737 body is built in Kansas. How does it get to the factory near Seattle?',
      options: [
        { label: 'By train', note: 'About 4 days', correct: true },
        { label: 'By cargo plane' },
        { label: 'By truck' },
      ],
      takeaway: 'Each 737 fuselage rides a train from Wichita to Renton, Washington, where the plane is assembled. The name on the plane is only part of the story.',
      source: S.railway,
    },
    handsOn: {
      kind: 'reveal',
      tag: 'THE MAP',
      title: 'Who builds what?',
      items: [
        { label: 'OEM', detail: 'The company whose name the plane carries: Airbus, Boeing, Embraer, COMAC.' },
        { label: 'Tier 1', detail: 'Builds whole systems like engines, landing gear and avionics, and sells them straight to the OEM.' },
        { label: 'Tiers 2 and 3', detail: 'Tier 2 makes the parts inside those systems. Tier 3 makes smaller pieces for Tier 2.' },
        { label: 'MRO', detail: 'Maintenance, repair and overhaul. It keeps the plane flying after delivery.' },
      ],
      takeaway: 'Look at the engine next time you fly. It was built by a different company than the plane. On many Airbus and Boeing jets, that company is CFM.',
      source: S.cfm,
    },
    quiz: {
      question: 'A company builds complete landing gear and sells it to Airbus. Which layer is it?',
      options: ['The OEM', 'Tier 1', 'Tier 3', 'MRO'],
      answer: 1,
      hint: 'Look at what it sells, and who it sells to.',
      aha: 'Tier 1. It builds a whole system and sells it straight to the OEM. The OEM signs for the whole aircraft. The tiers below it build much of what flies.',
      source: S.tiers,
    },
    win: 'You can now map who builds an airliner.',
  },

  neuroscience: {
    marketId: 'neuroscience',
    title: 'The brain in four regions',
    topic: 'THE BRAIN MAP',
    guess: {
      kind: 'pick',
      tag: 'WHERE THE NEURONS ARE',
      title: 'Which part of your brain holds the most neurons?',
      options: [
        { label: 'Cerebral cortex', note: 'About 19%' },
        { label: 'Cerebellum', note: 'About 80%', correct: true },
        { label: 'Brainstem' },
      ],
      takeaway: 'About 69 billion of your 86 billion neurons sit in the cerebellum, below and behind the rest of the brain. Size and neuron count tell very different stories.',
      source: S.azevedo,
    },
    handsOn: {
      kind: 'sort',
      tag: 'WHO DOES WHAT',
      title: 'Which region does this job?',
      buckets: ['Cerebrum', 'Brainstem', 'Cerebellum'],
      items: [
        { label: 'Planning and problem-solving', bucket: 'Cerebrum' },
        { label: 'Heart rate and breathing', bucket: 'Brainstem' },
        { label: 'Coordinating movement', bucket: 'Cerebellum' },
        { label: 'Blood pressure', bucket: 'Brainstem' },
        { label: 'Thinking', bucket: 'Cerebrum' },
      ],
      takeaway: 'The cerebrum thinks. The brainstem links the brain to the spinal cord and runs your heart rate and breathing. The cerebellum coordinates movement.',
      source: S.mayo,
    },
    quiz: {
      question: 'Which deep structure sends memories off to be stored, and later retrieves them?',
      options: ['The brainstem', 'The hippocampus', 'The cerebellum', 'The spinal cord'],
      answer: 1,
      hint: 'It sits deep inside, in the limbic system.',
      aha: 'The hippocampus, part of the limbic system that governs emotions and memories. In neuroscience, start with the map: each region runs different jobs.',
      source: S.mayo,
    },
    win: 'You can now find your way around the brain.',
  },

  fintech: {
    marketId: 'fintech',
    title: 'What happens when you pay someone',
    topic: 'HOW MONEY MOVES',
    guess: {
      kind: 'pick',
      tag: 'THE VENMO GAP',
      title: 'Venmo shows your payment instantly. How long can it take to reach your bank?',
      options: [
        { label: 'Instantly' },
        { label: '1 to 3 business days', note: 'Free transfer', correct: true },
        { label: 'About a month' },
      ],
      takeaway: 'Inside Venmo, a payment is an entry in Venmo’s own records. Moving money into a bank is a different trip, and it happens in stages.',
      source: S.venmo,
    },
    handsOn: {
      kind: 'order',
      tag: 'THE TWO TRIPS',
      title: 'Put a bank payment in order.',
      steps: [
        'You send a payment instruction',
        'Clearing works out who owes what',
        'Banks settle at the Fed',
        'The money is final at the other bank',
      ],
      takeaway: 'Your payment makes two trips. First a message travels, then the money follows. The second trip is why bank transfers can take days.',
      source: S.venmo,
    },
    quiz: {
      question: 'Your Venmo balance updated instantly. What has not happened yet?',
      options: ['Sending the instruction', 'Your app updating', 'Settlement between the banks', 'Choosing who to pay'],
      answer: 2,
      hint: 'Think about the second trip: the real money.',
      aha: 'Settlement. Clearing works out who owes whom, then settlement moves real money between banks. A payment is only a message until it settles.',
      source: S.clearing,
    },
    win: 'You can now explain what happens when you pay someone.',
  },

  ev: {
    marketId: 'ev',
    title: 'Who makes the world’s EVs',
    topic: 'WHO MAKES EVS',
    guess: {
      kind: 'pick',
      tag: 'THE TOP SELLER',
      title: 'Who sold the most fully electric cars in 2025?',
      options: [
        { label: 'Tesla', note: '1.64 million' },
        { label: 'BYD', note: '2.26 million', correct: true },
        { label: 'Ford' },
      ],
      takeaway: 'BYD sold 2.26 million battery-electric cars in 2025. Tesla delivered 1.64 million. Worldwide, roughly one in four new cars sold was electric.',
      source: S.byd,
    },
    handsOn: {
      kind: 'sort',
      tag: 'FOLLOW THE BATTERY',
      title: 'Carmaker or battery maker?',
      buckets: ['Carmaker', 'Battery maker'],
      items: [
        { label: 'Tesla', bucket: 'Carmaker' },
        { label: 'CATL', bucket: 'Battery maker' },
        { label: 'Ford', bucket: 'Carmaker' },
        { label: 'LG Energy Solution', bucket: 'Battery maker' },
      ],
      takeaway: 'Under every EV is a battery, and a few companies make most of them.',
      source: S.batteries,
    },
    quiz: {
      question: 'What keeps a plug-in hybrid going when its battery runs low?',
      options: ['A second battery', 'A gas engine', 'Solar panels', 'A hydrogen tank'],
      answer: 1,
      hint: 'A battery-only EV has no backup. A plug-in hybrid does.',
      aha: 'A gas engine. A BEV runs only on its battery. A plug-in hybrid adds a gas engine as a backup. In EVs, follow the battery: it links every carmaker to the same few suppliers.',
      source: S.byd,
    },
    win: 'You can now map who makes the world’s EVs.',
  },

  biotech: {
    marketId: 'biotech',
    title: 'How a drug is discovered',
    topic: 'HOW DRUGS ARE FOUND',
    guess: {
      kind: 'pick',
      tag: 'THE LONG ROAD',
      title: 'How long did the average approved drug spend in human trials and review?',
      options: [
        { label: '2 years' },
        { label: '10.5 years', correct: true },
        { label: '25 years' },
      ],
      takeaway: 'A study of 9,704 programs from 2011 to 2020 found 10.5 years on average, from the first human trial to approval. Discovery comes before that clock even starts.',
      source: S.bio,
    },
    handsOn: {
      kind: 'order',
      tag: 'FROM TARGET TO TRIAL',
      title: 'Put drug discovery in order.',
      steps: [
        'Identify and validate a target',
        'Screen molecules to find hits',
        'Optimize a lead into a candidate',
        'File an IND with the FDA',
      ],
      takeaway: 'Before any human trial, the sponsor files an IND with the FDA. The FDA has 30 days to review it.',
      source: S.crs,
    },
    quiz: {
      question: 'A molecule shows activity against the target in a screen. What is it called?',
      options: ['A candidate', 'A target', 'A hit', 'An IND'],
      answer: 2,
      hint: 'It is the first win in screening.',
      aha: 'A hit. Screening tests many molecules against the target, and those that act on it are hits. Target, hit, lead, candidate: discovery narrows the field before any patient sees a drug.',
      source: S.stages,
    },
    win: 'You can now walk through how a drug is discovered.',
  },

  agtech: {
    marketId: 'agtech',
    title: 'From seed to supermarket',
    topic: 'WHERE FOOD MONEY GOES',
    guess: {
      kind: 'pick',
      tag: 'THE FOOD DOLLAR',
      title: 'Of every dollar Americans spent on food in 2024, how much reached farmers?',
      options: [
        { label: '50 cents' },
        { label: '30 cents' },
        { label: '11.8 cents', correct: true },
      ],
      takeaway: 'Farmers received 11.8 cents. The other 88.2 cents paid for processing, transport, packaging, retail and restaurants.',
      source: S.foodDollar,
    },
    handsOn: {
      kind: 'order',
      tag: 'SEED TO PLATE',
      title: 'Follow food from start to plate.',
      steps: [
        'Input makers sell seed and fertilizer',
        'Farms grow crops and raise animals',
        'Processors turn them into food',
        'Stores and restaurants sell it to you',
      ],
      takeaway: 'About 1.9 million US farms grow crops and raise animals. Of $10 spent on food, about $1.18 reaches them.',
      source: S.farms,
    },
    quiz: {
      question: 'Where is most of the value in food added?',
      options: ['On the farm', 'After the farm gate', 'By seed makers', 'By fertilizer makers'],
      answer: 1,
      hint: 'Remember where the other 88.2 cents went.',
      aha: 'After the farm gate. Processing, transport, packaging, retail and restaurants take most of each food dollar.',
      source: S.foodDollar,
    },
    win: 'You can now follow food from seed to supermarket.',
  },

  cleanenergy: {
    marketId: 'cleanenergy',
    title: 'How the grid actually works',
    topic: 'HOW THE GRID WORKS',
    guess: {
      kind: 'pick',
      tag: 'THREE GRIDS',
      title: 'One US state runs most of its power on its own separate grid. Which one?',
      options: [
        { label: 'California' },
        { label: 'Texas', note: 'Run by ERCOT', correct: true },
        { label: 'New York' },
      ],
      takeaway: 'Most of Texas runs on its own grid, separate from the Eastern and Western grids. Those are the three big US grids.',
      source: S.eia,
    },
    handsOn: {
      kind: 'order',
      tag: 'PLANT TO PLUG',
      title: 'Follow electricity from the plant to the plug.',
      steps: [
        'A power plant generates electricity',
        'High-voltage lines carry it far',
        'Distribution lines carry it locally',
        'It reaches homes and businesses',
      ],
      takeaway: 'On the grid, supply must constantly match demand. Where two-thirds of US electricity is used, an independent operator runs the grid and its market.',
      source: S.ferc,
    },
    quiz: {
      question: 'In PJM’s region, who decides which power plants run?',
      options: ['Each power plant on its own', 'The homes that use the power', 'PJM, the grid operator', 'Whoever built the lines'],
      answer: 2,
      hint: 'Grid operators run the market that picks the plants.',
      aha: 'PJM. Operators like PJM run the high-voltage grid and its markets, and choose which plants run. Electricity is made the instant it is used, so someone must run the grid every second.',
      source: S.ferc,
    },
    win: 'You can now explain how the grid works.',
  },

  climatetech: {
    marketId: 'climatetech',
    title: 'The climate science business needs',
    topic: 'THE CLIMATE BASICS',
    guess: {
      kind: 'pick',
      tag: 'THE NUMBER',
      title: 'How much warmer than the late 1800s was 2024?',
      options: [
        { label: '0.5°C' },
        { label: '1.55°C', correct: true },
        { label: '4°C' },
      ],
      takeaway: 'About 1.55°C above the 1850 to 1900 average, says the WMO. The ten warmest years on record were 2015 to 2024.',
      source: S.wmo,
    },
    handsOn: {
      kind: 'order',
      tag: 'CAUSE AND EFFECT',
      title: 'Put the chain in order.',
      steps: [
        'Burning coal, oil and gas',
        'More CO2 in the air',
        'A stronger greenhouse effect',
        'More heat trapped',
      ],
      takeaway: 'CO2 in the air reached 425.7 parts per million in 2025, 52% above pre-industrial levels.',
      source: S.carbon,
    },
    quiz: {
      question: 'Does one year above 1.5°C mean the Paris goal is broken?',
      options: ['Yes, the goal is lost', 'No, it is measured over decades', 'Only if it happens twice', 'Yes, for that year only'],
      answer: 1,
      hint: 'Think about how the goal is measured.',
      aha: 'No. The Paris goal tracks long-term averages, so one hot year does not breach it. In climate, emissions drive CO2 levels, and CO2 levels drive warming.',
      source: S.wmo,
    },
    win: 'You can now explain the science climate businesses build on.',
  },

  cybersecurity: {
    marketId: 'cybersecurity',
    title: 'Who is attacking, and why',
    topic: 'WHO ATTACKS AND WHY',
    guess: {
      kind: 'pick',
      tag: 'ONE ATTACK',
      title: 'In 2024, one ransomware attack on Change Healthcare exposed data on how many people?',
      options: [
        { label: '1.9 million' },
        { label: '19 million' },
        { label: '192.7 million', correct: true },
      ],
      takeaway: 'It was the largest health data breach on record in the US. The company paid a $22 million ransom.',
      source: S.change,
    },
    handsOn: {
      kind: 'sort',
      tag: 'FOLLOW THE MOTIVE',
      title: 'What does each attacker want?',
      buckets: ['Money', 'Access and leverage', 'A political point'],
      items: [
        { label: 'Ransomware gangs', bucket: 'Money' },
        { label: 'Nation-state hackers', bucket: 'Access and leverage' },
        { label: 'Hacktivists', bucket: 'A political point' },
        { label: 'BlackCat', bucket: 'Money' },
        { label: 'Volt Typhoon', bucket: 'Access and leverage' },
      ],
      takeaway: 'Ransomware gangs lock or steal data, then demand payment. Some nation-state hackers quietly settle into critical infrastructure.',
      source: S.cisa,
    },
    quiz: {
      question: 'Attackers lock a hospital’s systems and demand payment. Who is most likely behind it?',
      options: ['A nation-state', 'A ransomware gang', 'Hacktivists', 'A rival hospital'],
      answer: 1,
      hint: 'Follow the motive: they asked for money.',
      aha: 'A ransomware gang. Their motive is money. Know the attacker’s motive, and you can predict the attack.',
      source: S.change,
    },
    win: 'You can now tell who attacks, and why.',
  },

  healthtech: {
    marketId: 'healthtech',
    title: 'Who’s who in US healthcare',
    topic: 'WHO’S WHO IN HEALTHCARE',
    guess: {
      kind: 'pick',
      tag: 'THE BILL',
      title: 'How much did the US spend on health care in 2024, per person?',
      options: [
        { label: '$1,500' },
        { label: '$5,000' },
        { label: '$15,474', correct: true },
      ],
      takeaway: 'That is $5.3 trillion in total, or 18% of the US economy.',
      source: S.cms,
    },
    handsOn: {
      kind: 'sort',
      tag: 'THE PLAYERS',
      title: 'Payer, provider or pharma?',
      buckets: ['Payer', 'Provider', 'Pharma or PBM'],
      items: [
        { label: 'Medicare', bucket: 'Payer' },
        { label: 'Hospital', bucket: 'Provider' },
        { label: 'Drugmaker', bucket: 'Pharma or PBM' },
        { label: 'Private insurer', bucket: 'Payer' },
        { label: 'Pharmacy', bucket: 'Provider' },
      ],
      takeaway: 'Payers fund care. Providers deliver it. Pharma makes the drugs, and pharmacy benefit managers run drug plans for payers.',
      source: S.cms,
    },
    quiz: {
      question: 'Which group paid the largest share of US health spending in 2024?',
      options: ['Medicare', 'Private health insurance', 'Medicaid', 'Patients, out of pocket'],
      answer: 1,
      hint: 'It is not a government program.',
      aha: 'Private health insurance, at 31%. Medicare paid 21%, Medicaid 18%, and patients 11% out of pocket. In US healthcare, the one who pays is rarely the one who gets the care.',
      source: S.cms,
    },
    win: 'You can now map who’s who in US healthcare.',
  },

  logistics: {
    marketId: 'logistics',
    title: 'Who moves the world’s goods',
    topic: 'WHO MOVES THE GOODS',
    guess: {
      kind: 'pick',
      tag: 'BY WEIGHT',
      title: 'How does most US freight travel, by weight?',
      options: [
        { label: 'By truck', note: 'Over 72%', correct: true },
        { label: 'By train' },
        { label: 'By plane' },
      ],
      takeaway: 'More than 72% of US domestic freight by weight moves by truck. US businesses spent $2.58 trillion on logistics in 2024.',
      source: S.trucking,
    },
    handsOn: {
      kind: 'sort',
      tag: 'WHO DOES WHAT',
      title: 'Carrier, 3PL or 4PL?',
      buckets: ['Carrier', '3PL', '4PL'],
      items: [
        { label: 'Trucking firm', bucket: 'Carrier' },
        { label: 'Runs a shipper’s warehouses', bucket: '3PL' },
        { label: 'Manages the other 3PLs', bucket: '4PL' },
        { label: 'Railroad', bucket: 'Carrier' },
        { label: 'Integrates the whole chain', bucket: '4PL' },
      ],
      takeaway: 'Carriers physically move goods. A 3PL manages logistics for a shipper. A 4PL integrates the whole supply chain and manages the 3PLs.',
      source: S.pl,
    },
    quiz: {
      question: 'A firm coordinates several 3PLs across a retailer’s whole supply chain. What is it?',
      options: ['A carrier', 'A 3PL', 'A 4PL', 'A retailer'],
      answer: 2,
      hint: 'It manages the managers.',
      aha: 'A 4PL. In logistics, ask who owns the goods, who moves them, and who manages the movers.',
      source: S.pl,
    },
    win: 'You can now map who moves the world’s goods.',
  },

  robotics: {
    marketId: 'robotics',
    title: 'Three kinds of robots',
    topic: 'THREE KINDS OF ROBOTS',
    guess: {
      kind: 'pick',
      tag: 'FACTORY ROBOTS',
      title: 'Which country installed the most factory robots in 2024?',
      options: [
        { label: 'China', note: '295,000', correct: true },
        { label: 'Japan', note: '44,500' },
        { label: 'US', note: '34,200' },
      ],
      takeaway: 'China installed about 54% of the 542,000 industrial robots added worldwide, and now runs more than 2 million.',
      source: S.ifr,
    },
    handsOn: {
      kind: 'sort',
      tag: 'NAME THE TYPE',
      title: 'Which type of robot is each?',
      buckets: ['Industrial', 'Service', 'Cobot'],
      items: [
        { label: 'Welding arm in a factory', bucket: 'Industrial' },
        { label: 'Surgical robot', bucket: 'Service' },
        { label: 'Arm working beside a person', bucket: 'Cobot' },
        { label: 'Warehouse robot', bucket: 'Service' },
        { label: 'Painting robot on a line', bucket: 'Industrial' },
      ],
      takeaway: 'Industrial robots are factory arms. Service robots work beyond the factory line. Cobots work right next to people, often without safety cages.',
      source: S.cobots,
    },
    quiz: {
      question: 'What sets a cobot apart from a classic industrial robot?',
      options: ['It is always smaller', 'It is built to work safely beside people', 'It only works in warehouses', 'It never needs charging'],
      answer: 1,
      hint: 'The “co” in cobot is a clue.',
      aha: 'Cobots are built to work right next to people. A robot’s type is defined by where it works and who it works next to.',
      source: S.cobots,
    },
    win: 'You can now tell the three kinds of robots apart.',
  },

  spacetech: {
    marketId: 'spacetech',
    title: 'Who builds the space industry',
    topic: 'WHO BUILDS SPACE',
    guess: {
      kind: 'pick',
      tag: 'LAUNCH COUNT',
      title: 'The world made 320 orbital launches in 2025. How many were SpaceX’s?',
      options: [
        { label: '32' },
        { label: '96' },
        { label: '165', correct: true },
      ],
      takeaway: 'Falcon 9 flew 165 times, more than half of all launches. About three in four carried SpaceX’s own Starlink satellites.',
      source: S.launches,
    },
    handsOn: {
      kind: 'sort',
      tag: 'OLD AND NEW',
      title: 'Prime or new space?',
      buckets: ['Prime', 'New space'],
      items: [
        { label: 'Lockheed Martin', bucket: 'Prime' },
        { label: 'SpaceX', bucket: 'New space' },
        { label: 'Builds for governments', bucket: 'Prime' },
        { label: 'Rocket Lab', bucket: 'New space' },
        { label: 'Sells launches at set prices', bucket: 'New space' },
      ],
      takeaway: 'Primes are big defense contractors that build for governments. New space companies sell launches and services at set prices.',
      source: S.primes,
    },
    quiz: {
      question: 'Space splits into launch, satellites and ground systems. Which one gets things to orbit?',
      options: ['Satellites', 'Ground systems', 'Launch', 'All three together'],
      answer: 2,
      hint: 'The rocket part.',
      aha: 'Launch. Launch gets things to orbit, satellites do the work, and ground systems turn their signals into products. In space, access to launch shapes everything downstream.',
      source: S.spaceReport,
    },
    win: 'You can now map who builds the space industry.',
  },

  web3: {
    marketId: 'web3',
    title: 'How a blockchain works',
    topic: 'HOW A BLOCKCHAIN WORKS',
    guess: {
      kind: 'pick',
      tag: 'THE HEARTBEAT',
      title: 'How often does Bitcoin add a new block of transactions?',
      options: [
        { label: 'Every second' },
        { label: 'About every 10 minutes', correct: true },
        { label: 'Once a day' },
      ],
      takeaway: 'A block is a batch of validated transactions. Bitcoin adjusts its mining difficulty to keep blocks about 10 minutes apart.',
      source: S.block,
    },
    handsOn: {
      kind: 'sort',
      tag: 'TWO WAYS TO AGREE',
      title: 'Proof of work or proof of stake?',
      buckets: ['Proof of work', 'Proof of stake'],
      items: [
        { label: 'Bitcoin', bucket: 'Proof of work' },
        { label: 'Validators', bucket: 'Proof of stake' },
        { label: 'Miners', bucket: 'Proof of work' },
        { label: 'Ethereum since 2022', bucket: 'Proof of stake' },
        { label: 'Coins locked as collateral', bucket: 'Proof of stake' },
      ],
      takeaway: 'In proof of work, miners spend computing power. In proof of stake, validators lock up coins as collateral.',
      source: S.merge,
    },
    quiz: {
      question: 'What links each block to the one before it?',
      options: ['A bank’s approval', 'The previous block’s hash', 'The time it was made', 'The miner’s name'],
      answer: 1,
      hint: 'A unique fingerprint of the data.',
      aha: 'The previous block’s hash. Change an old block, and every later link breaks. A blockchain is trusted because changing the past means redoing everything after it.',
      source: S.block,
    },
    win: 'You can now explain how a blockchain works.',
  },
};

export function firstLessonFor(marketId: string | null | undefined): IndustryFirstLesson | null {
  return (marketId && FIRST_LESSONS[marketId]) || null;
}

/** The AI demo lesson's title, for the screens before it. */
export const AI_FIRST_LESSON_TITLE = 'What is an LLM doing right now?';
