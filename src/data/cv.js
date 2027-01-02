// The CV, word for word as in public/Pratik-Shah-CV.pdf. When the PDF changes, change this too, then update `pdf` below: the tests compare them.
export const pdf = '451972f55d05d2955d003f0fdad1bf653327977abaf0daa9384d616abbb8fdbf';

export const summary =
  'Master of Computing student at NUS specializing in ML and AI, with three years of software development in enterprise Java, .NET and Python for banking and government clients. Experienced in designing scalable RESTful APIs and implementing robust data processing solutions, with a proven track record of enhancing system performance and aligning technical solutions with business objectives.';

export const skills = [
  ['Programming languages', 'Python, Java, C#, SQL, C++'],
  ['Machine learning and data', 'PyTorch, TensorFlow/Keras, Scikit-learn, Matplotlib, Seaborn, LLM APIs'],
  ['Frameworks and tools', 'Spring Boot, .NET Core, EF Core, RESTful APIs, Kafka, Postman'],
  ['Databases', 'MSSQL, Oracle, Postgres'],
  ['Cloud and DevOps', 'Azure (Application Insights, Log Analytics), Azure DevOps, Docker, Kubernetes, Git'],
  ['Languages', 'Fluent in English, Hindi, and Gujarati'],
];

export const education = [
  {
    name: 'National University of Singapore',
    roles: [
      { name: 'Master of Computing', when: '2026 – Present', points: ['Taking ML/AI specialization courses (Deep learning, Agentic AI, Data Science). GPA 4.5/5 so far.'] },
      { name: 'Bachelor of Engineering (Materials Science and Engineering)', when: '2019 – 2023', points: ['Cumulative Average Point (CAP): First class honors (4.6/5) | Dean’s List Y3S2'] },
    ],
  },
];

export const experience = [
  {
    name: 'Accenture (Talent Advancement Program: Senior Analyst)',
    when: '2023 – 2026',
    roles: [
      {
        name: 'Java Application Designer / Senior Backend Developer (Banking)',
        when: '2025 – 2026',
        points: [
          'Architected the backend authentication layer for front and back-office systems using OAuth2/JWT, allowing multiple entry points and strengthening access control for high-value banking workflows.',
          'Accelerated delivery of end-to-end user stories across Java microservices, consistently exceeding team sprint velocity targets by ~30%. Recognized with internal team award for top performance.',
          'Mentored junior and peer developers on modern Java design patterns, Test-Driven Development (TDD), and clean code principles for enterprise-grade applications.',
        ],
      },
      {
        name: '.NET C# Developer (Government)',
        when: '2024 – 2025',
        points: [
          'Designed and implemented scalable RESTful APIs using .NET Core and C# for high-volume transactions across multiple microservices.',
          'Led client meetings, translating requirements to business logic (Use Case Specification). Further translated business logic to Technical Design Specifications.',
          'Built multi-domain batch processing solutions and external API integrations handling ~10 million records.',
          'Optimized batch pipeline performance for millions of records using Kafka event streaming and chunking, implementing automated error handling and monitoring.',
          'Optimized backend performance through database indexing, query plan analysis and LINQ optimization, consistently reducing response times to meet specified SLAs.',
        ],
      },
      {
        name: 'Cross-project work',
        points: [
          'Led chaos engineering initiatives by extending the open-source ChaosToolkit library (Python) and authoring YAML configurations to meet internal compliance and resilience standards.',
          'Developed and maintained crucial pipelines for AI native applications.',
          'Collaborated with internal teams (Infra, Security, DevOps) and external agencies to manage technical integrations, OAuth implementations, and API whitelisting.',
        ],
      },
    ],
  },
  {
    name: 'Singapore Institute of Manufacturing Technology (Internship)',
    when: '2021',
    points: ['Researched and manufactured thermomagnetic materials for Curie motor applications.'],
  },
];

export const projects = [
  {
    name: 'JediFy',
    link: '/projects/jedify/',
    stack: 'Kotlin, PyTorch, CNNs, CameraX, MediaPipe, JUnit',
    when: 'Prototype',
    points: [
      'End-to-end edge AI system that lets motorcyclists change songs with a gloved swipe, covering data collection, labelling, model training and real-time computer vision that runs entirely on the phone.',
      'An ensemble of three depthwise-separable CNNs (42K parameters, 165 KB in total) classifies motion over half-second windows of live video. On unseen rides it reached 91% recall and 94% precision (29 of 32 swipes caught, 2 false skips).',
      'Trained in PyTorch on about seven minutes of ride footage plus home clips, using synthetic street lights, brightness, scale and frame-rate augmentation, label-swapped mirroring and oversampling of rare swipes.',
      'Runs on a custom CNN inference engine in pure Kotlin, verified against PyTorch outputs. Exposure-corrected frame differences replaced hand landmarks after MediaPipe found a hand in only 19 of 3,898 gloved-ride frames.',
    ],
  },
  {
    name: 'Lookahead Reader',
    link: '/projects/lookahead-reader/',
    stack: 'Kotlin, Ettin-150M, Kokoro-82M, sherpa-onnx, Readium',
    when: 'Prototype',
    points: [
      'Android e-book reader that reads aloud, works out who is speaking and gives each character their own voice, with a language model and a speech model running entirely on the phone.',
      'Speaker attribution uses a 150M-parameter transformer fine-tuned on labelled novel dialogue and quantized to 8 bits for the phone. On 589 held-out lines, the full-size model named 60% of speakers correctly and 10% wrongly, leaving unsure lines to the narrator.',
      'Two custom voices were made by fine-tuning a text-to-speech model on 25 hours of openly licensed recordings. Blending one voice’s rhythm with the base model’s cut its stretched words from 15% to 5%.',
      'Generating speech ahead of playback cut the gaps between sentences from over 1.1 s to at most 0.07 s in a 31-minute test.',
    ],
  },
  {
    name: 'Cafe Finder',
    link: '/projects/cafe-finder/',
    stack: 'JavaScript, Firebase, Firestore, MapLibre GL, Cloudflare Pages',
    when: 'Live',
    points: [
      'Web app that parses unstructured notes, chat exports and spreadsheets into a shared map of saved places, then ranks what is open by distance.',
      'Built real-time multi-user sync on Firestore with Google sign-in and role-based access (editor or viewer) enforced by database security rules.',
      'Integrated the Google Places API with shared usage quotas and automatic fallback to OpenStreetMap search, keeping the app within free tiers.',
    ],
  },
  {
    name: 'Daily Game Solvers',
    link: 'https://b8mann.github.io/daily-game-solvers/',
    stack: 'Python, JavaScript, LLM API, structured outputs',
    when: 'Live',
    points: [
      'Solvers for five daily logic, number and word puzzles that show the reasoning behind every move, using constraint propagation, backtracking, binary search and game-tree search with memoization and branch-and-bound pruning.',
      'Built a rule-based parser that turns English clues into propositional logic (CNF), and a DPLL satisfiability solver with unit propagation that proves each answer by contradiction.',
      'Integrated an LLM that translates unfamiliar clues into formal logic and writes a reusable parsing rule for each new wording, so repeats need no AI call. Automated checks and user confirmation guard every reading, with 92% read correctly on 168 purpose-written, unusually worded clues.',
      'Made the solver’s reasoning explainable: it traces each deduction back to its source clues, reduces them to a minimal unsatisfiable core, and writes a step-by-step proof that automated tests verify line by line.',
    ],
  },
  {
    name: 'Machine Learning to identify Single Photon Emitters (NUS FYP)',
    stack: 'Python, Keras',
    when: '2022',
    points: [
      'Emulated the HBT experiment and statistical distributions of different sources of light using Monte Carlo methods, visualizing data using Matplotlib and Seaborn packages.',
      'Constructed and optimized a Bidirectional Recurrent Neural Network for photon identification on a single feature binary time series with Keras achieving more than 95% accuracy.',
    ],
  },
];

export const certifications = ['Literacy and Foundations in AI (AI Singapore)', 'Python and SQL Certifications (DataCamp)', 'Python for Data Science (edX - UCSanDiegoX)'];

export const school = { name: 'Global Indian International School (GIIS) Singapore', when: '2015 – 2017', text: 'IB Diploma Programme (Grade: 40/45) | HL: Physics, Chemistry and Math' };
