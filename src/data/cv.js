// The CV, word for word as in public/Pratik-Shah-CV.pdf. When the PDF changes, change this too, then update `pdf` below: the tests compare them.
export const pdf = 'fba3dbd716b68ebf89204ee2537f6302aae1a6ff4ededcb17fe5c03d58c8e848';

export const summary =
  'Master of Computing student at NUS specializing in ML and AI, with three years of software development in enterprise Java, .NET and Python for banking and government clients. Experienced in designing scalable RESTful APIs and implementing robust data processing solutions, with a proven track record of enhancing system performance and aligning technical solutions with business objectives.';

export const skills = [
  ['Programming languages', 'Python, Java, C#, SQL, C++'],
  ['Machine learning and data', 'TensorFlow/Keras, Scikit-learn, Matplotlib, Seaborn, LLM APIs'],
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
  {
    name: 'JediFy',
    link: '/projects/jedify/',
    stack: 'Kotlin, Android, CameraX, MediaPipe, OAuth, JUnit',
    when: 'Prototype',
    points: [
      'Android app that lets motorcyclists change songs with a hand gesture. Runs real-time computer vision on-device, tracking 21 hand landmarks at up to 30 fps with MediaPipe’s pre-trained model.',
      'Designed gesture classifiers on the landmark data using geometric pose rules, velocity-based swipe detection and per-user calibration. The app’s core logic is covered by 67 unit tests.',
      'Built an event-driven foreground service that opens the camera only in short windows, triggered by track changes and the proximity sensor, plus resumable uploads of training clips.',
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
];

export const certifications = ['Literacy and Foundations in AI (AI Singapore)', 'Python and SQL Certifications (DataCamp)', 'Python for Data Science (edX - UCSanDiegoX)'];

export const school = { name: 'Global Indian International School (GIIS) Singapore', when: '2015 – 2017', text: 'IB Diploma Programme (Grade: 40/45) | HL: Physics, Chemistry and Math' };
