// Links that leave the page open in a new tab.
export const away = { target: '_blank', rel: 'noopener' };

export const profile = {
  name: 'Pratik Shah',
  emails: [
    { kind: 'Personal', address: 's.pratik1915@gmail.com', icon: 'envelope-simple' },
    { kind: 'University', address: 'e0487286@u.nus.edu', icon: 'graduation-cap' },
  ],
  linkedin: 'https://www.linkedin.com/in/pratikshah1511/',
  github: 'https://github.com/b8mann',
  // The page to read online, and the file to keep. Their words are in cv.js.
  cv: '/cv/',
  cvFile: '/Pratik-Shah-CV.pdf',
  intro:
    'Master of Computing student at NUS. Before that, three years building banking and government backend systems at Accenture.',
  about:
    "Most of what I build starts with something I do. I ride a motorcycle, so I made JediFy. I like having web novels read to me, but the voice was robotic and kept pausing, so I made a reader that gives each character their own. I play daily puzzles, so I wrote solvers for them. I keep long lists of cafes to try, so I made a map. After three years of backend work at Accenture, I went back to NUS to learn how the AI part works. When I'm not doing any of that, I'm trying to be somewhere cold with mountains.",
};

export const experience = [
  {
    when: '2026 to now',
    icon: 'graduation-cap',
    logo: 'nus-computing',
    logoAlt: 'NUS Computing',
    org: 'National University of Singapore',
    what: 'Master of Computing',
    gpa: '4.5 so far',
    where: 'National University of Singapore',
    points: ['Courses in deep learning, agentic AI and data science.'],
  },
  {
    when: '2025 to 2026',
    icon: 'bank',
    logo: 'accenture',
    org: 'Accenture',
    what: 'Senior backend developer, banking',
    where: 'Accenture, Java',
    points: [
      'Architected the OAuth2/JWT authentication layer for front and back-office systems.',
      'Exceeded team sprint velocity targets by about 30% and received an internal team award.',
      'Mentored junior and peer developers on design patterns, TDD and clean code.',
    ],
  },
  {
    when: '2024 to 2025',
    icon: 'buildings',
    logo: 'accenture',
    org: 'Accenture',
    what: '.NET developer, government',
    where: 'Accenture, C#',
    points: [
      'Built REST APIs for high-volume transactions across several microservices.',
      'Sped up batch pipelines over millions of records with Kafka streaming and chunking.',
      'Led client meetings and turned requirements into use cases and technical designs.',
    ],
  },
  {
    when: '2019 to 2023',
    icon: 'graduation-cap',
    logo: 'nus-cde',
    logoAlt: 'NUS College of Design and Engineering',
    org: 'National University of Singapore',
    what: 'Bachelor of Engineering, first class honours',
    gpa: '4.6',
    award: 'Dean’s List',
    where: 'National University of Singapore, materials science',
    points: [
      'Final-year project: a bidirectional recurrent network that identifies single-photon emitters with over 95% accuracy, trained on Monte Carlo simulations.',
    ],
  },
];

export const skills = [
  ['AI, in current courses', 'Deep learning, agentic AI, data science'],
  ['Languages', 'Python, C#, Java, SQL, C++'],
  ['Backend', 'Spring Boot, .NET Core, EF Core, Kafka, REST'],
  ['Cloud', 'Azure, Azure DevOps, Docker, Kubernetes'],
];

export const certifications = [
  ['AI Singapore', 'Literacy and Foundations in AI'],
  ['DataCamp', 'Python and SQL certifications'],
  ['UC San Diego, on edX', 'Python for Data Science'],
];
