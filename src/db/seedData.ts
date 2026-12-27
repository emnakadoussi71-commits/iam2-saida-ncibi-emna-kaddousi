import type { CourseCategory, CourseLevel } from '@/types/models';

export interface SeedCourse {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: CourseCategory;
  level: CourseLevel;
  instructor: string;
  durationMinutes: number;
  rating: number;
  thumbnailColor: string;
  iconName: string;
  subjectSlug: string;
  lessons: SeedLesson[];
  quizQuestions: SeedQuizQuestion[];
}

export interface SeedLesson {
  id: string;
  title: string;
  summary: string;
  content: string;
  durationMinutes: number;
  orderIndex: number;
  videoLabel: string;
  keyTakeaways: string[];
}

export interface SeedQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const COURSE_CATEGORIES: {
  name: CourseCategory;
  slug: string;
  icon: string;
  description: string;
}[] = [
  {
    name: 'Computer Science',
    slug: 'computer_science',
    icon: 'code-slash-outline',
    description: 'Algorithms, mobile dev & architecture',
  },
  {
    name: 'Mathematics',
    slug: 'mathematics',
    icon: 'stats-chart-outline',
    description: 'Linear algebra, calculus & probability',
  },
  {
    name: 'Design',
    slug: 'design',
    icon: 'color-palette-outline',
    description: 'UI systems, accessibility & prototyping',
  },
  {
    name: 'Business',
    slug: 'business',
    icon: 'briefcase-outline',
    description: 'Product strategy, finance & leadership',
  },
  {
    name: 'Science',
    slug: 'physics',
    icon: 'flask-outline',
    description: 'Physics, data analysis & research',
  },
  {
    name: 'Languages',
    slug: 'linguistics',
    icon: 'globe-outline',
    description: 'Academic writing & communication',
  },
];

export const SEED_COURSES: SeedCourse[] = [
  {
    id: 'course-react-native',
    title: 'Modern React Native & Expo',
    subtitle: 'Build offline-first mobile apps with TypeScript and Expo Router',
    description:
      'Master cross-platform mobile architecture from file-based navigation and strict TypeScript models to local SQLite persistence, TanStack Query caching, and push notifications.',
    category: 'Computer Science',
    level: 'Intermediate',
    instructor: 'Dr. Amira Ben Salem',
    durationMinutes: 95,
    rating: 4.9,
    thumbnailColor: '#14213D',
    iconName: 'phone-portrait-outline',
    subjectSlug: 'computer_science',
    lessons: [
      {
        id: 'rn-lesson-1',
        title: 'File-Based Routing with Expo Router',
        summary: 'Design scalable navigation hierarchies using typed routes, stacks, and tabs.',
        content:
          'Expo Router maps your src/app directory directly to native navigation stacks and tabs. Every file inside src/app becomes a route, while _layout.tsx files define shared navigators such as bottom tabs or stack headers.\n\nKeep screens thin: place database queries, validation schemas, and API calls inside dedicated feature modules and repositories. Dynamic segments like courses/[id]/lessons.tsx let you pass strongly typed route parameters while supporting deep linking out of the box.',
        durationMinutes: 20,
        orderIndex: 1,
        videoLabel: 'Module 1 · Navigation Patterns (20 min)',
        keyTakeaways: [
          'Separate screens in src/app/ from domain logic in src/features/.',
          'Use _layout.tsx to compose nested Stack and Tabs navigators.',
          'Enable typedRoutes in app.json for compile-time route safety.',
        ],
      },
      {
        id: 'rn-lesson-2',
        title: 'Local Persistence with expo-sqlite',
        summary: 'Implement versioned database migrations and repository classes.',
        content:
          'Mobile apps lose connectivity frequently. Using SQLite directly via expo-sqlite lets learners read courses, track progress, and finish quizzes inside subways or lecture halls with zero Wi-Fi.\n\nAlways manage schema evolution through PRAGMA user_version migrations. Wrapping SQL queries inside repository modules (courseRepo, learningRepo, quizRepo) prevents UI components from coupling tightly to column names and makes testing and refactoring painless.',
        durationMinutes: 25,
        orderIndex: 2,
        videoLabel: 'Module 2 · SQLite Architecture (25 min)',
        keyTakeaways: [
          'Run migrations sequentially based on PRAGMA user_version.',
          'Enable foreign keys to preserve relational integrity.',
          'Track dirty records with a synced flag for cloud reconciliation.',
        ],
      },
      {
        id: 'rn-lesson-3',
        title: 'Server State & TanStack Query',
        summary: 'Cache REST API responses with predictable loading and error states.',
        content:
          'TanStack Query distinguishes server state from local UI state. By configuring staleTime and gcTime thoughtfully, your app serves cached educational categories instantly while refreshing quietly in the background.\n\nAlways pair queries with explicit loading, empty, and retryable error views so learners understand whether content is coming from the live network or the offline cache.',
        durationMinutes: 25,
        orderIndex: 3,
        videoLabel: 'Module 3 · Async Data Flow (25 min)',
        keyTakeaways: [
          'Use structured query keys such as ["books", subjectSlug].',
          'Tune staleTime to reduce redundant mobile network requests.',
          'Surface graceful fallback UI when offline requests fail.',
        ],
      },
      {
        id: 'rn-lesson-4',
        title: 'Local Notifications & Habit Loops',
        summary: 'Schedule respectful study reminders and handle platform permissions.',
        content:
          'Consistent study sessions outperform cramming. With expo-notifications, you can schedule daily local reminders at the exact hour and minute a student chooses—no backend server required.\n\nAlways request permission contextually, create an Android notification channel, and persist the returned notification identifier in SQLite so toggling or deleting a reminder cleanly cancels the OS alarm.',
        durationMinutes: 25,
        orderIndex: 4,
        videoLabel: 'Module 4 · Reminders & UX (25 min)',
        keyTakeaways: [
          'Persist notification IDs locally to allow reliable cancellation.',
          'Configure an Android notification channel before scheduling.',
          'Degrade gracefully on web or denied-permission devices.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'rn-q1',
        prompt: 'What pragma does LearnNow use to track SQLite schema migration versions?',
        options: [
          'PRAGMA table_info',
          'PRAGMA user_version',
          'PRAGMA schema_lock',
          'PRAGMA db_revision',
        ],
        correctIndex: 1,
        explanation:
          'PRAGMA user_version stores an integer directly in the SQLite database header, enabling reliable incremental migrations.',
      },
      {
        id: 'rn-q2',
        prompt: 'Where should SQL queries live in a clean Expo Router architecture?',
        options: [
          'Inside JSX render callbacks',
          'Inside root _layout.tsx',
          'Inside dedicated repository modules in src/db/',
          'Inside React Native StyleSheet files',
        ],
        correctIndex: 2,
        explanation:
          'Keeping SQL inside repositories decouples screens and UI components from database schemas.',
      },
      {
        id: 'rn-q3',
        prompt: 'Which TanStack Query option controls how long cached data stays fresh?',
        options: ['refreshInterval', 'staleTime', 'cacheLock', 'persistDuration'],
        correctIndex: 1,
        explanation:
          'staleTime defines how long fetched data is considered fresh before background refetching is triggered.',
      },
      {
        id: 'rn-q4',
        prompt: 'Why should an app store the identifier returned by scheduleNotificationAsync?',
        options: [
          'To encrypt the notification body',
          'To increase notification priority',
          'To cancel or update that specific scheduled reminder later',
          'To bypass user permission prompts',
        ],
        correctIndex: 2,
        explanation:
          'The returned ID uniquely identifies the OS-scheduled notification so it can be canceled when toggled off or deleted.',
      },
    ],
  },
  {
    id: 'course-data-structures',
    title: 'Data Structures & Algorithms',
    subtitle: 'Think in Big-O, graphs, trees, and dynamic programming',
    description:
      'Build intuition for selecting the right data structure and proving algorithmic complexity for technical interviews, university exams, and high-performance software systems.',
    category: 'Computer Science',
    level: 'Intermediate',
    instructor: 'Prof. Karim Mansour',
    durationMinutes: 110,
    rating: 4.8,
    thumbnailColor: '#1D4ED8',
    iconName: 'git-network-outline',
    subjectSlug: 'computer_science',
    lessons: [
      {
        id: 'dsa-lesson-1',
        title: 'Asymptotic Analysis & Big-O',
        summary: 'Measure time and space growth independently of hardware speed.',
        content:
          'Big-O notation describes an upper bound on how an algorithm’s runtime or memory grows as input size n approaches infinity. Constant factors and lower-order terms vanish at scale.\n\nFor example, binary search halves the search space on every step for O(log n) lookup, while nested loops over an array typically cost O(n²). Always evaluate both average-case and worst-case behavior.',
        durationMinutes: 25,
        orderIndex: 1,
        videoLabel: 'Lecture 1 · Complexity Bounds (25 min)',
        keyTakeaways: [
          'Drop constants and lower-order terms when simplifying Big-O.',
          'Analyze space complexity including recursion call stacks.',
          'Compare O(n log n) sorting against O(n²) naive approaches.',
        ],
      },
      {
        id: 'dsa-lesson-2',
        title: 'Hash Maps & Collision Strategies',
        summary: 'Achieve amortized O(1) lookups with smart hashing.',
        content:
          'Hash maps transform keys into array indices via a deterministic hash function. Because two distinct keys can map to the same slot, implementations resolve collisions using separate chaining or open addressing.\n\nMaintaining a healthy load factor (usually below 0.75) and resizing dynamically keeps average insertions, updates, and lookups near constant time.',
        durationMinutes: 25,
        orderIndex: 2,
        videoLabel: 'Lecture 2 · Hashing Deep Dive (25 min)',
        keyTakeaways: [
          'Good hash functions distribute keys uniformly across buckets.',
          'Chaining stores colliding items in lists or balanced trees.',
          'Load factor thresholds trigger table resizing.',
        ],
      },
      {
        id: 'dsa-lesson-3',
        title: 'Trees, Heaps & Priority Queues',
        summary: 'Model hierarchies and schedule minimum-cost tasks efficiently.',
        content:
          'Binary search trees maintain sorted order dynamically, enabling efficient range queries. Self-balancing variants like AVL or Red-Black trees guarantee O(log n) height.\n\nA binary heap relaxes ordering so only parent-child relationships are enforced. Stored in a flat array, it powers priority queues used in Dijkstra’s shortest-path algorithm and OS task schedulers.',
        durationMinutes: 30,
        orderIndex: 3,
        videoLabel: 'Lecture 3 · Hierarchical Structures (30 min)',
        keyTakeaways: [
          'Balanced BSTs prevent worst-case linear degeneration.',
          'Heaps provide O(1) peek and O(log n) push/pop.',
          'In-order traversal visits BST keys in ascending order.',
        ],
      },
      {
        id: 'dsa-lesson-4',
        title: 'Graph Traversal: BFS & DFS',
        summary: 'Explore networks, detect cycles, and find shortest unweighted paths.',
        content:
          'Graphs model dependencies, road networks, and social connections via vertices V and edges E. Breadth-First Search (BFS) uses a queue to explore level by level, guaranteeing the shortest path in unweighted graphs.\n\nDepth-First Search (DFS) uses a stack or recursion to follow each branch to completion—ideal for topological sorting, cycle detection, and connected-component labeling.',
        durationMinutes: 30,
        orderIndex: 4,
        videoLabel: 'Lecture 4 · Graph Search (30 min)',
        keyTakeaways: [
          'Both BFS and DFS run in O(V + E) time using adjacency lists.',
          'Use BFS for shortest paths in unweighted graphs.',
          'Track visited nodes to avoid infinite loops in cyclic graphs.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'dsa-q1',
        prompt: 'Which data structure backs Breadth-First Search (BFS)?',
        options: ['Stack', 'Queue', 'Min-Heap', 'Trie'],
        correctIndex: 1,
        explanation:
          'BFS processes nodes in First-In, First-Out order using a queue so closer vertices are visited first.',
      },
      {
        id: 'dsa-q2',
        prompt: 'What is the time complexity of BFS using an adjacency list?',
        options: ['O(V)', 'O(E log V)', 'O(V + E)', 'O(V²)'],
        correctIndex: 2,
        explanation:
          'Every vertex and every edge is explored at most once in an adjacency list representation.',
      },
      {
        id: 'dsa-q3',
        prompt: 'Which traversal outputs a Binary Search Tree’s keys in sorted ascending order?',
        options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
        correctIndex: 1,
        explanation:
          'In-order traversal visits left subtree, root, then right subtree, yielding sorted values.',
      },
      {
        id: 'dsa-q4',
        prompt: 'What is the worst-case lookup complexity of binary search on a sorted array?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        explanation: 'Each comparison eliminates half of the remaining candidate elements.',
      },
    ],
  },
  {
    id: 'course-linear-algebra',
    title: 'Applied Linear Algebra',
    subtitle: 'Vectors, matrices, eigenvalues & machine learning intuition',
    description:
      'Bridge geometric intuition with matrix computation to unlock graphics transformations, dimensionality reduction (PCA), and modern neural networks.',
    category: 'Mathematics',
    level: 'Beginner',
    instructor: 'Dr. Sonia Trabelsi',
    durationMinutes: 85,
    rating: 4.9,
    thumbnailColor: '#6D28D9',
    iconName: 'analytics-outline',
    subjectSlug: 'mathematics',
    lessons: [
      {
        id: 'la-lesson-1',
        title: 'Vectors, Dot Products & Norms',
        summary: 'Quantify direction, similarity, and magnitude in n-dimensional space.',
        content:
          'A vector represents both a point in space and a weighted list of features. The Euclidean norm measures length, while the dot product measures alignment between two vectors.\n\nCosine similarity normalizes the dot product by vector magnitudes, making it essential in search engines, recommendation systems, and semantic text embeddings.',
        durationMinutes: 20,
        orderIndex: 1,
        videoLabel: 'Unit 1 · Vector Geometry (20 min)',
        keyTakeaways: [
          'Orthogonal vectors have a dot product of zero.',
          'Unit vectors have magnitude equal to 1.',
          'Cosine similarity compares direction independently of length.',
        ],
      },
      {
        id: 'la-lesson-2',
        title: 'Matrices as Linear Transformations',
        summary: 'Visualize rotations, scaling, and projections using basis vectors.',
        content:
          'Every matrix multiplication transforms space while keeping grid lines parallel and evenly spaced. The columns of a matrix tell you directly where the standard basis vectors land after transformation.\n\nMatrix multiplication is associative but NOT generally commutative—applying rotation then shear differs from shear then rotation.',
        durationMinutes: 25,
        orderIndex: 2,
        videoLabel: 'Unit 2 · Transformations (25 min)',
        keyTakeaways: [
          'Matrix columns are the transformed basis vectors.',
          'Composition corresponds to multiplying matrices right-to-left.',
          'Determinant measures signed area or volume scaling.',
        ],
      },
      {
        id: 'la-lesson-3',
        title: 'Eigenvalues & Eigenvectors',
        summary: 'Discover invariant directions powering PageRank and PCA.',
        content:
          'Most vectors change direction under a matrix transformation. Eigenvectors are special nonzero vectors that only stretch or flip along their own span, scaled by their corresponding eigenvalue λ.\n\nSolving det(A - λI) = 0 finds the characteristic polynomial whose roots are the eigenvalues. In Principal Component Analysis, eigenvectors of the covariance matrix point along maximum variance.',
        durationMinutes: 20,
        orderIndex: 3,
        videoLabel: 'Unit 3 · Spectral Theory (20 min)',
        keyTakeaways: [
          'Av = λv defines an eigenvector v with eigenvalue λ.',
          'Eigenvalues determine stability in dynamical systems.',
          'PCA projects data onto top covariance eigenvectors.',
        ],
      },
      {
        id: 'la-lesson-4',
        title: 'Solving Linear Systems & Least Squares',
        summary: 'Fit models when equations outnumber unknowns.',
        content:
          'Real-world datasets are noisy and overdetermined, so Ax = b rarely has an exact solution. Least squares finds the vector minimizing the squared Euclidean residual ||Ax - b||².\n\nGeometrically, this projects b orthogonally onto the column space of A, forming the mathematical foundation of linear regression.',
        durationMinutes: 20,
        orderIndex: 4,
        videoLabel: 'Unit 4 · Least Squares (20 min)',
        keyTakeaways: [
          'Least squares minimizes vertical error to the model subspace.',
          'Normal equations satisfy AᵀAx = Aᵀb when A has full column rank.',
          'QR decomposition improves numerical stability over naive inversion.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'la-q1',
        prompt: 'If two nonzero vectors are orthogonal, what is their dot product?',
        options: ['1', '-1', '0', 'Undefined'],
        correctIndex: 2,
        explanation: 'Orthogonal vectors meet at 90°, where cos(90°) = 0.',
      },
      {
        id: 'la-q2',
        prompt: 'What does the determinant of a 2×2 matrix represent geometrically?',
        options: [
          'Sum of its eigenvalues',
          'Signed area scaling factor of the transformation',
          'Length of the first row vector',
          'Number of linearly dependent columns',
        ],
        correctIndex: 1,
        explanation:
          'The determinant measures how a linear transformation scales oriented area (or volume in 3D).',
      },
      {
        id: 'la-q3',
        prompt: 'Which equation defines an eigenvector v and eigenvalue λ of matrix A?',
        options: ['A + v = λ', 'Av = λv', 'vᵀA = v⁻¹', 'det(Av) = 0'],
        correctIndex: 1,
        explanation: 'Eigenvectors are only scaled—not rotated off their span—by λ under A.',
      },
    ],
  },
  {
    id: 'course-ui-ux-design',
    title: 'Mobile UI/UX Design Systems',
    subtitle: 'Craft accessible, clear, and consistent digital products',
    description:
      'Learn spacing rhythms, typographic hierarchy, color contrast ratios, and component token architecture to design interfaces users trust immediately.',
    category: 'Design',
    level: 'Beginner',
    instructor: 'Leila Gharbi',
    durationMinutes: 75,
    rating: 4.8,
    thumbnailColor: '#BE123C',
    iconName: 'layers-outline',
    subjectSlug: 'design',
    lessons: [
      {
        id: 'ux-lesson-1',
        title: 'Visual Hierarchy & Typography',
        summary: 'Guide attention through scale, weight, spacing, and contrast.',
        content:
          'Learners scan screens before reading. Establish an intentional type scale separating hero titles, section headings, body copy, and muted metadata.\n\nPair generous line height (1.4–1.5× font size for body text) with consistent vertical spacing so dense educational summaries feel airy and calm rather than overwhelming.',
        durationMinutes: 20,
        orderIndex: 1,
        videoLabel: 'Lesson 1 · Type Systems (20 min)',
        keyTakeaways: [
          'Limit primary font weights to 3–4 intentional roles.',
          'Maintain clear contrast between headline and caption tiers.',
          'Keep comfortable line lengths for reading lessons on phones.',
        ],
      },
      {
        id: 'ux-lesson-2',
        title: 'Color Tokens & WCAG Accessibility',
        summary: 'Design inclusive palettes that pass contrast checks in daylight.',
        content:
          'Semantic color tokens (primary, surface, border, success, danger) let teams adjust branding cleanly without hunting through hardcoded hex strings.\n\nWCAG AA requires a 4.5:1 contrast ratio for normal body text and 3:1 for large text. Never communicate meaning with color alone—pair error or completed states with clear icons and text labels.',
        durationMinutes: 20,
        orderIndex: 2,
        videoLabel: 'Lesson 2 · Inclusive Color (20 min)',
        keyTakeaways: [
          'Target at least 4.5:1 contrast for readable body copy.',
          'Combine icons and labels alongside color status cues.',
          'Ensure touch targets are at least 44×44 dp.',
        ],
      },
      {
        id: 'ux-lesson-3',
        title: 'Design Empty, Loading & Error States',
        summary: 'Turn edge cases into helpful moments that keep users oriented.',
        content:
          'Most apps look polished only in their happy path. Thoughtful empty states explain what appears next and offer a primary action, like browsing the catalog when My Learning is empty.\n\nActionable error messages tell the user what happened plainly and provide a retry button or offline fallback instead of raw error codes.',
        durationMinutes: 20,
        orderIndex: 3,
        videoLabel: 'Lesson 3 · Resilient States (20 min)',
        keyTakeaways: [
          'Always design loading, empty, error, and offline views.',
          'Provide clear recovery actions such as Retry or Browse.',
          'Avoid blaming the user in error copy.',
        ],
      },
      {
        id: 'ux-lesson-4',
        title: '8-Point Spacing & Card Composition',
        summary: 'Create calm, rhythmic mobile layouts across screen sizes.',
        content:
          'Anchoring padding, margins, and gaps to multiples of 4 or 8 points eliminates arbitrary visual jitter. Related elements sit closer together (Law of Proximity) while distinct sections breathe with 20–24 dp separation.\n\nCards should contain one primary idea, scannable metadata, and a single clear tap action.',
        durationMinutes: 15,
        orderIndex: 4,
        videoLabel: 'Lesson 4 · Layout Rhythm (15 min)',
        keyTakeaways: [
          'Use spacing tokens instead of arbitrary magic numbers.',
          'Group related metadata with tight inner spacing.',
          'Keep one clear primary CTA per card.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'ux-q1',
        prompt: 'What minimum contrast ratio does WCAG AA require for normal body text?',
        options: ['2.5:1', '3.0:1', '4.5:1', '7.0:1'],
        correctIndex: 2,
        explanation:
          'WCAG AA specifies 4.5:1 for normal text and 3:1 for large text (18pt+ or bold 14pt+).',
      },
      {
        id: 'ux-q2',
        prompt: 'What is the recommended minimum touch target size on mobile?',
        options: ['24×24 dp', '32×32 dp', '44×44 dp', '72×72 dp'],
        correctIndex: 2,
        explanation: 'A 44×44 dp minimum target helps prevent accidental taps across users.',
      },
      {
        id: 'ux-q3',
        prompt: 'Why should status indicators never rely solely on color?',
        options: [
          'Colors slow down rendering',
          'Users with color vision deficiencies may miss the distinction',
          'iOS disables green text in dark mode',
          'Color tokens are deprecated',
        ],
        correctIndex: 1,
        explanation:
          'Pairing color with icons and labels ensures status meaning is accessible to everyone.',
      },
    ],
  },
  {
    id: 'course-product-strategy',
    title: 'Product Management Essentials',
    subtitle: 'Discover customer needs, prioritize roadmaps, and measure impact',
    description:
      'Equip yourself with practical frameworks for problem discovery, MVP scoping, North Star metrics, and communicating clearly across engineering and design teams.',
    category: 'Business',
    level: 'Beginner',
    instructor: 'Youssef Khelifi',
    durationMinutes: 70,
    rating: 4.7,
    thumbnailColor: '#047857',
    iconName: 'trending-up-outline',
    subjectSlug: 'business',
    lessons: [
      {
        id: 'pm-lesson-1',
        title: 'Outcome Over Output Thinking',
        summary: 'Measure real learner behavior instead of counting shipped features.',
        content:
          'Shipping ten features does not equal delivering value. Outcomes describe measurable changes in user behavior—such as completing a first quiz within 48 hours—while outputs are merely the features built.\n\nFrame every milestone around the problem being solved, the target persona, and the observable metric expected to move.',
        durationMinutes: 20,
        orderIndex: 1,
        videoLabel: 'Session 1 · Strategy Basics (20 min)',
        keyTakeaways: [
          'Tie roadmap items to measurable user outcomes.',
          'Validate problem urgency before designing solutions.',
          'Avoid feature factories driven purely by stakeholder lists.',
        ],
      },
      {
        id: 'pm-lesson-2',
        title: 'Prioritization with RICE & Impact',
        summary: 'Compare competing ideas transparently under limited resources.',
        content:
          'RICE scores ideas by (Reach × Impact × Confidence) ÷ Effort. While no formula replaces product judgment, structured scoring exposes hidden assumptions and aligns teams around trade-offs.\n\nAlways pair high-effort bets with small discovery experiments to raise confidence before committing a full sprint.',
        durationMinutes: 25,
        orderIndex: 2,
        videoLabel: 'Session 2 · Prioritization (25 min)',
        keyTakeaways: [
          'Confidence penalizes unvalidated assumptions.',
          'Effort captures design, engineering, and QA combined.',
          'Revisit scores as real user data arrives.',
        ],
      },
      {
        id: 'pm-lesson-3',
        title: 'Scoping a Lean MVP',
        summary: 'Deliver a complete vertical slice worth learning from.',
        content:
          'A Minimum Viable Product is not a broken draft; it is the smallest cohesive experience that solves one high-value problem end to end.\n\nCut secondary bells and whistles early so engineering can invest in reliability, speed, and polish where users feel it most.',
        durationMinutes: 25,
        orderIndex: 3,
        videoLabel: 'Session 3 · Vertical Slices (25 min)',
        keyTakeaways: [
          'Ship a complete workflow rather than disconnected stubs.',
          'Define explicit non-goals for every release.',
          'Gather feedback early from a small pilot cohort.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'pm-q1',
        prompt: 'In the RICE prioritization framework, what is divided by Effort?',
        options: [
          'Revenue × Cost',
          'Reach × Impact × Confidence',
          'Retention × Growth',
          'Risk × Timeline',
        ],
        correctIndex: 1,
        explanation: 'RICE equals (Reach × Impact × Confidence) divided by Effort.',
      },
      {
        id: 'pm-q2',
        prompt: 'What best distinguishes a product outcome from an output?',
        options: [
          'Outcomes count lines of code',
          'Outcomes measure changes in user behavior or value',
          'Outputs are always qualitative',
          'Outcomes are set only after launch',
        ],
        correctIndex: 1,
        explanation:
          'Outputs are what teams build; outcomes are the measurable user impact those deliverables create.',
      },
      {
        id: 'pm-q3',
        prompt: 'What makes an MVP truly viable?',
        options: [
          'Every possible future setting included',
          'Zero design attention',
          'A small, complete workflow delivering real value end to end',
          'Skipping testing to move faster',
        ],
        correctIndex: 2,
        explanation:
          'A lean MVP stays focused in scope while remaining dependable and valuable for its core use case.',
      },
    ],
  },
  {
    id: 'course-scientific-research',
    title: 'Research Methods & Scientific Thinking',
    subtitle: 'Design reproducible experiments and evaluate evidence critically',
    description:
      'Strengthen your academic methodology by mastering hypothesis testing, statistical significance, literature synthesis, and clear technical writing.',
    category: 'Science',
    level: 'Advanced',
    instructor: 'Dr. Hedi Bouazizi',
    durationMinutes: 80,
    rating: 4.9,
    thumbnailColor: '#0369A1',
    iconName: 'telescope-outline',
    subjectSlug: 'physics',
    lessons: [
      {
        id: 'sci-lesson-1',
        title: 'Formulating Falsifiable Hypotheses',
        summary: 'Turn vague curiosity into testable, measurable predictions.',
        content:
          'A strong scientific hypothesis specifies the independent variable, dependent variable, expected direction of effect, and the conditions under which it would be proven false.\n\nPair your alternative hypothesis (H₁) with a clear null hypothesis (H₀) assuming no effect so empirical evidence can systematically challenge default assumptions.',
        durationMinutes: 25,
        orderIndex: 1,
        videoLabel: 'Seminar 1 · Experimental Logic (25 min)',
        keyTakeaways: [
          'Define measurable variables before collecting data.',
          'Falsifiability separates science from opinion.',
          'Control confounding variables through randomization.',
        ],
      },
      {
        id: 'sci-lesson-2',
        title: 'Understanding p-Values & Effect Size',
        summary: 'Avoid common misinterpretations of statistical significance.',
        content:
          'A p-value measures how compatible observed data are with the null hypothesis—not the probability that your theory is true. Large samples can produce tiny p-values for practically meaningless effects.\n\nAlways report confidence intervals and effect sizes alongside p-values so readers understand both precision and real-world magnitude.',
        durationMinutes: 30,
        orderIndex: 2,
        videoLabel: 'Seminar 2 · Evidence & Stats (30 min)',
        keyTakeaways: [
          'Report effect size and confidence intervals, not just p < 0.05.',
          'Beware of multiple-testing inflation (p-hacking).',
          'Reproducibility matters more than a single surprising result.',
        ],
      },
      {
        id: 'sci-lesson-3',
        title: 'Structured Technical Writing',
        summary: 'Communicate methods, data, and limitations clearly.',
        content:
          'Clear academic writing follows the IMRaD pattern: Introduction, Methods, Results, and Discussion. Separate objective observations (Results) from interpretation (Discussion).\n\nExplicitly naming limitations increases credibility and helps subsequent researchers replicate or extend your work cleanly.',
        durationMinutes: 25,
        orderIndex: 3,
        videoLabel: 'Seminar 3 · Academic Clarity (25 min)',
        keyTakeaways: [
          'Use IMRaD structure for predictable scientific storytelling.',
          'Keep Results strictly factual before interpreting them.',
          'Document dataset versions and parameters for reproducibility.',
        ],
      },
    ],
    quizQuestions: [
      {
        id: 'sci-q1',
        prompt: 'Why should researchers report effect sizes alongside p-values?',
        options: [
          'Effect sizes eliminate the need for sample collection',
          'p-values alone do not indicate practical magnitude of an effect',
          'Journals prohibit confidence intervals',
          'Effect sizes guarantee causality',
        ],
        correctIndex: 1,
        explanation:
          'With huge samples, even tiny, unimportant differences can produce very small p-values.',
      },
      {
        id: 'sci-q2',
        prompt: 'What does the "M" stand for in the IMRaD paper structure?',
        options: ['Metrics', 'Models', 'Methods', 'Milestones'],
        correctIndex: 2,
        explanation: 'IMRaD stands for Introduction, Methods, Results, and Discussion.',
      },
      {
        id: 'sci-q3',
        prompt: 'Which trait makes a hypothesis scientifically testable?',
        options: ['Falsifiability', 'Popularity', 'Complexity', 'Ambiguity'],
        correctIndex: 0,
        explanation:
          'A hypothesis must be framed so empirical observations could potentially prove it false.',
      },
    ],
  },
];
