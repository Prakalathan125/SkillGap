/**
 * Controlled role → expected skills map for Student Mode.
 * Common interview-asked skills and popular technologies per role.
 * No scraping, no AI; explicit mapping only.
 */

const { skillKeywords } = require('./skillKeywords');

const VALID_SKILLS = new Set(Object.keys(skillKeywords));

function ensureValidSkills(skillList) {
  return skillList.filter((s) => VALID_SKILLS.has(s));
}

const roleExpectations = {
  'Frontend Developer': ensureValidSkills([
    'HTML', 'CSS', 'JavaScript', 'React', 'Responsive Design', 'Web Accessibility',
    'Git', 'REST', 'Testing', 'Agile', 'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Backend Developer': ensureValidSkills([
    'Python', 'Java', 'Node', 'SQL', 'REST', 'API Design', 'Data Modeling',
    'Git', 'Docker', 'Linux', 'Testing', 'Agile', 'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Full Stack Developer': ensureValidSkills([
    'HTML', 'CSS', 'JavaScript', 'React', 'Node', 'Python', 'SQL', 'REST', 'API Design',
    'Git', 'Docker', 'Testing', 'Agile', 'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Software Engineer': ensureValidSkills([
    'HTML', 'CSS', 'JavaScript', 'Python', 'Java', 'SQL', 'Git', 'REST', 'API Design',
    'Data Modeling', 'Testing', 'Agile', 'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Cloud / AWS Engineer': ensureValidSkills([
    'AWS', 'Azure', 'GCP', 'Cloud Computing', 'Linux', 'Docker', 'CI', 'Python', 'SQL',
    'REST', 'API Design', 'Git', 'Problem Solving', 'Communication',
  ]),
  'Cyber Security Analyst': ensureValidSkills([
    'Cyber Security', 'Linux', 'Python', 'SQL', 'Network Technologies', 'Problem Solving',
    'Communication', 'Teamwork',
  ]),
  'Data Scientist': ensureValidSkills([
    'Data Science', 'Machine Learning', 'Python', 'SQL', 'Data Modeling', 'Problem Solving',
    'Communication', 'Teamwork',
  ]),
  'AI / ML Engineer': ensureValidSkills([
    'Machine Learning', 'Data Science', 'Python', 'SQL', 'Data Modeling', 'REST',
    'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Blockchain Developer': ensureValidSkills([
    'Blockchain', 'JavaScript', 'Python', 'SQL', 'Git', 'REST', 'API Design',
    'Problem Solving', 'Communication',
  ]),
  'Robotics Engineer': ensureValidSkills([
    'Robotics', 'Python', 'Linux', 'Problem Solving', 'Communication', 'Teamwork',
  ]),
  'Network / 5G Engineer': ensureValidSkills([
    '5G', 'Network Technologies', 'Linux', 'Python', 'Problem Solving',
    'Communication', 'Teamwork',
  ]),
};

const roleList = Object.keys(roleExpectations);

module.exports = { roleExpectations, roleList };
