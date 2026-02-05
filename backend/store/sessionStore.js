/**
 * In-memory store for current curriculum and role (single session).
 * Used so frontend can submit curriculum and role separately, then run analysis.
 */

let curriculumText = '';
let roleText = '';
let roleTitle = 'Industry Role';

function setCurriculum(text) {
  curriculumText = typeof text === 'string' ? text : '';
}

function getCurriculum() {
  return curriculumText;
}

function setRole(text, title) {
  roleText = typeof text === 'string' ? text : '';
  if (title != null) roleTitle = String(title);
}

function getRole() {
  return { text: roleText, title: roleTitle };
}

function clear() {
  curriculumText = '';
  roleText = '';
  roleTitle = 'Industry Role';
}

module.exports = {
  setCurriculum,
  getCurriculum,
  setRole,
  getRole,
  clear,
};
