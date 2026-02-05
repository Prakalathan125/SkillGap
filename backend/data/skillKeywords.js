/**
 * Predefined skill keywords for rule-based extraction.
 * Maps canonical skill names to variants (including abbreviations).
 * Used for extraction and normalization only — no ML.
 */

const skillKeywords = {
  // Web / Frontend
  HTML: ['html', 'html5', 'hypertext markup'],
  CSS: ['css', 'css3', 'cascading style', 'stylesheets'],
  JavaScript: ['javascript', 'js', 'ecmascript', 'es6', 'es2015', 'vanilla js'],
  // Exact skill name only; no synonyms (JavaScript ≠ TypeScript; "ts" not allowed).
  TypeScript: ['typescript'],
  React: ['react', 'reactjs', 'react.js', 'jsx', 'react hooks'],
  Vue: ['vue', 'vuejs', 'vue.js'],
  Angular: ['angular', 'angularjs', 'angular.js'],
  Svelte: ['svelte'],
  'Responsive Design': ['responsive', 'responsive design', 'mobile-first', 'rwd'],
  'Web Accessibility': ['accessibility', 'a11y', 'wcag', 'aria'],

  // Backend / Server
  Node: ['node', 'nodejs', 'node.js'],
  Express: ['express', 'expressjs', 'express.js'],
  Python: ['python', 'python3', 'py'],
  Java: ['java', 'jvm'],
  'C#': ['c#', 'csharp', 'dotnet', '.net'],
  PHP: ['php'],
  Go: ['go', 'golang'],
  Rust: ['rust'],
  REST: ['rest', 'restful', 'rest api'],
  GraphQL: ['graphql', 'graph ql'],
  'API Design': ['api design', 'api development', 'apis'],

  // Data / DB
  SQL: ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'mssql'],
  MongoDB: ['mongodb', 'mongo', 'nosql'],
  Redis: ['redis'],
  'Data Modeling': ['data modeling', 'schema design', 'erd'],

  // DevOps / Tools
  Git: ['git', 'version control', 'github', 'gitlab', 'git flow', 'gitflow', 'pull request', 'merge request'],
  Docker: ['docker', 'containers', 'containerization', 'dockerfile', 'docker compose', 'compose'],
  Linux: ['linux', 'unix', 'bash', 'shell scripting', 'ubuntu', 'debian', 'centos', 'ssh', 'systemd', 'cli', 'posix'],
  CI: [
    'ci',
    'cd',
    'ci/cd',
    'cicd',
    'continuous integration',
    'continuous delivery',
    'continuous deployment',
    'pipeline',
    'pipelines',
    'build pipeline',
    'deployment pipeline',
    'jenkins',
    'github actions',
    'gitlab ci',
    'azure devops',
  ],
  AWS: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'vpc', 'iam', 'cloudwatch', 'cloudformation'],
  Azure: ['azure', 'microsoft azure', 'azure cloud', 'azure devops', 'arm template', 'arm templates', 'bicep'],
  GCP: ['gcp', 'google cloud', 'google cloud platform'],
  'Cloud Computing': ['cloud computing', 'cloud', 'cloud infrastructure', 'cloud-native', 'iaas', 'paas', 'saas', 'infrastructure as a service'],
  Testing: ['testing', 'unit test', 'integration test', 'jest', 'mocha', 'pytest', 'junit'],

  // Cloud / Security / Data / AI / Emerging
  'Cyber Security': ['cyber security', 'cybersecurity', 'information security', 'infosec', 'security'],
  'Data Science': ['data science', 'data scientist', 'data analytics'],
  'Machine Learning': ['machine learning', 'ml', 'deep learning', 'neural network'],
  Blockchain: ['blockchain', 'smart contract', 'distributed ledger'],
  Robotics: ['robotics', 'robotic', 'robots', 'automation'],
  '5G': ['5g', '5g network', '5g nr'],
  'Network Technologies': ['network technologies', 'networking', 'network protocols'],

  // Soft / Process
  'Agile': ['agile', 'scrum', 'sprint', 'kanban'],
  'Problem Solving': ['problem solving', 'analytical', 'troubleshooting'],
  'Communication': ['communication', 'written communication', 'verbal communication'],
  'Teamwork': ['teamwork', 'collaboration', 'cross-functional'],
};

/**
 * Stricter variants for curriculum Explicit coverage only.
 * When a skill is listed here, curriculum must match one of these (exact/verbatim) to be Explicit.
 * Prevents false positives (e.g. "ts" in curriculum ≠ TypeScript; JavaScript ≠ TypeScript).
 */
const curriculumExplicitOnly = {
  TypeScript: ['typescript'],
};

module.exports = { skillKeywords, curriculumExplicitOnly };
