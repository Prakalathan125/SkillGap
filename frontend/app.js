/**
 * CurricuLens frontend – vanilla JS.
 * Submits curriculum and role, runs analysis, displays results table.
 */

(function () {
  const API_BASE = '';

  const curriculumTextEl = document.getElementById('curriculumText');
  const roleTextEl = document.getElementById('roleText');
  const roleTitleEl = document.getElementById('roleTitle');
  const curriculumFileEl = document.getElementById('curriculumFile');
  const roleFileEl = document.getElementById('roleFile');
  const runBtn = document.getElementById('runAnalysis');
  const loadSampleCurriculumBtn = document.getElementById('loadSampleCurriculum');
  const loadSampleRoleBtn = document.getElementById('loadSampleRole');
  const statusMessageEl = document.getElementById('statusMessage');
  const resultsSection = document.getElementById('resultsSection');
  const resultRoleNameEl = document.getElementById('resultRoleName');
  const resultsBody = document.getElementById('resultsBody');

  // Evidence & suggestions UI (institution mode)
  const evidenceSection = document.getElementById('evidenceSection');
  const evidenceCards = document.getElementById('evidenceCards');
  const suggestionsSection = document.getElementById('suggestionsSection');
  const suggestionCards = document.getElementById('suggestionCards');

  function setStatus(msg, isError) {
    statusMessageEl.textContent = msg;
    statusMessageEl.classList.toggle('error', !!isError);
  }

  function clearStatus() {
    statusMessageEl.textContent = '';
    statusMessageEl.classList.remove('error');
  }

  async function extractPDF(file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(API_BASE + '/api/pdf/extract', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'PDF extraction failed');
    }
    const data = await res.json();
    return data.text || '';
  }

  curriculumFileEl.addEventListener('change', async function (e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus('Loading file…');
    try {
      let text = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        text = await extractPDF(file);
      } else {
        const reader = new FileReader();
        text = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = reject;
          reader.readAsText(file);
        });
      }
      curriculumTextEl.value = text;
      setStatus('Curriculum file loaded.');
    } catch (err) {
      setStatus('File load failed: ' + (err.message || 'unknown error'), true);
    }
  });

  roleFileEl.addEventListener('change', async function (e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus('Loading file…');
    try {
      let text = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        text = await extractPDF(file);
      } else {
        const reader = new FileReader();
        text = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = reject;
          reader.readAsText(file);
        });
      }
      roleTextEl.value = text;
      setStatus('Industry role file loaded.');
    } catch (err) {
      setStatus('File load failed: ' + (err.message || 'unknown error'), true);
    }
  });

  loadSampleCurriculumBtn.addEventListener('click', async function () {
    try {
      const res = await fetch('sample/curriculum-sample.txt');
      const text = await res.text();
      curriculumTextEl.value = text;
      setStatus('Sample curriculum loaded.');
    } catch (err) {
      setStatus('Could not load sample curriculum.', true);
    }
  });

  loadSampleRoleBtn.addEventListener('click', async function () {
    try {
      const res = await fetch('sample/role-sample.txt');
      const text = await res.text();
      const lines = text.split('\n');
      const first = lines[0].trim();
      if (first && !first.startsWith('We ') && first.length < 80) {
        roleTitleEl.value = first;
        roleTextEl.value = lines.slice(1).join('\n').trim();
      } else {
        roleTitleEl.value = 'Frontend Developer';
        roleTextEl.value = text;
      }
      setStatus('Sample role loaded.');
    } catch (err) {
      setStatus('Could not load sample role.', true);
    }
  });

  runBtn.addEventListener('click', async function () {
    const curriculumText = curriculumTextEl.value.trim();
    const roleText = roleTextEl.value.trim();
    const roleTitle = roleTitleEl.value.trim() || 'Industry Role';

    if (!curriculumText || !roleText) {
      setStatus('Please provide both curriculum and role text.', true);
      return;
    }

    clearStatus();
    runBtn.disabled = true;
    setStatus('Running analysis…');

    try {
      const res = await fetch(API_BASE + '/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          curriculumText,
          roleText,
          roleTitle,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus(data.error || data.message || 'Analysis failed', true);
        return;
      }

      setStatus('Analysis complete.');
      renderResults(data);
      resultsSection.hidden = false;

      // After gap analysis, load evidence and suggestions (institution mode)
      try {
        await loadEvidenceAndSuggestions(data);
      } catch (e) {
        // Evidence/suggestions are informational only; log but do not surface as an error
        console.warn('Evidence/Suggestions load failed:', e);
      }
    } catch (err) {
      setStatus('Request failed: ' + (err.message || 'network error'), true);
    } finally {
      runBtn.disabled = false;
    }
  });

  function renderResults(data) {
    resultRoleNameEl.textContent = data.role || 'Industry Role';
    resultsBody.innerHTML = '';

    const analysis = data.analysis || [];
    analysis.forEach(function (row) {
      const tr = document.createElement('tr');
      const status = (row.status || '').toLowerCase();
      const statusClass = 'badge badge-' + status;
      const rowClass = 'gap-row-' + status;
      tr.className = rowClass;
      tr.innerHTML =
        '<td>' + escapeHtml(row.skill) + '</td>' +
        '<td>' + escapeHtml(row.curriculumCoverage || '—') + '</td>' +
        '<td>' + (row.industryRequirement ? 'Yes' : '—') + '</td>' +
        '<td><span class="' + statusClass + '">' + escapeHtml(row.status || '') + '</span></td>';
      resultsBody.appendChild(tr);
    });
  }

  /**
   * Fetch and render evidence and suggestions for institution mode.
   * Evidence: aggregated interview corpus → skill frequencies and percentages.
   * Suggestions: rule-based next topics from SkillProgressionRule.
   */
  async function loadEvidenceAndSuggestions(data) {
    const role = data.role || 'Industry Role';
    const analysis = Array.isArray(data.analysis) ? data.analysis : [];

    if (analysis.length === 0) {
      if (evidenceSection) evidenceSection.hidden = true;
      if (suggestionsSection) suggestionsSection.hidden = true;
      return;
    }

    // Extract skills from current gap table
    const skills = analysis
      .map((row) => row && row.skill)
      .filter((s) => typeof s === 'string' && s.trim().length > 0);

    // Map gap statuses into a compact structure for rule-based progression
    const gaps = analysis.map((row) => ({
      skill: row.skill,
      status: row.status,
    }));

    const [evidenceRes, suggestionsRes] = await Promise.all([
      fetch(API_BASE + '/api/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'institution',
          role,
          skills,
        }),
      }),
      fetch(API_BASE + '/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'institution',
          role,
          gaps,
        }),
      }),
    ]);

    const evidenceData = await evidenceRes.json();
    const suggestionsData = await suggestionsRes.json();

    if (evidenceRes.ok) {
      renderEvidence(evidenceData);
    }
    if (suggestionsRes.ok) {
      renderSuggestions(suggestionsData);
    }
  }

  /**
   * Render evidence cards with percentage bars.
   * Input shape: { skills: [{ skill, count, percent }] }
   */
  function renderEvidence(evidence) {
    if (!evidenceCards || !evidenceSection) return;
    const skills = Array.isArray(evidence.skills) ? evidence.skills : [];

    if (skills.length === 0) {
      evidenceCards.innerHTML =
        '<p class="hint">No evidence snapshot available for the current analysis yet.</p>';
      evidenceSection.hidden = false;
      return;
    }

    const sorted = skills
      .slice()
      .sort((a, b) => (b.percent || 0) - (a.percent || 0));

    evidenceCards.innerHTML = sorted
      .map((item) => {
        const skill = escapeHtml(item.skill || '');
        const percent = typeof item.percent === 'number' ? item.percent : 0;
        const safePercent = Math.max(0, Math.min(100, percent));
        return (
          '<article class="insight-card insight-card-evidence">' +
          '<header class="insight-card-header">' +
          '<h3 class="insight-skill-name">' +
          skill +
          '</h3>' +
          '<span class="insight-skill-percent">' +
          safePercent +
          '%</span>' +
          '</header>' +
          '<div class="insight-bar-track" aria-hidden="true">' +
          '<div class="insight-bar-fill" style="width: ' +
          safePercent +
          '%"></div>' +
          '</div>' +
          '<p class="insight-caption">Share of interview mentions for this skill in the current corpus snapshot.</p>' +
          '</article>'
        );
      })
      .join('');

    evidenceSection.hidden = false;
  }

  /**
   * Render suggestions cards.
   * Input shape: { suggestions: [{ skill, label, topics: string[] }] }
   */
  function renderSuggestions(data) {
    if (!suggestionCards || !suggestionsSection) return;
    const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];

    if (suggestions.length === 0) {
      suggestionCards.innerHTML =
        '<p class="hint">No rule-based progression suggestions are available for this analysis.</p>';
      suggestionsSection.hidden = false;
      return;
    }

    suggestionCards.innerHTML = suggestions
      .filter((s) => Array.isArray(s.topics) && s.topics.length > 0)
      .map((s) => {
        const skill = escapeHtml(s.skill || '');
        const label = escapeHtml(s.label || 'Recommended Next Topics');
        const topics = s.topics
          .map((t) => '<li>' + escapeHtml(t) + '</li>')
          .join('');
        return (
          '<article class="insight-card insight-card-suggestion">' +
          '<header class="insight-card-header">' +
          '<h3 class="insight-skill-name">' +
          skill +
          '</h3>' +
          '<span class="insight-label">' +
          label +
          '</span>' +
          '</header>' +
          '<ul class="insight-topics">' +
          topics +
          '</ul>' +
          '<p class="insight-caption">Rule-based progression only. These topics are suggested as logical next steps, not as predictions or guarantees.</p>' +
          '</article>'
        );
      })
      .join('');

    suggestionsSection.hidden = false;
  }

  function escapeHtml(s) {
    if (s == null) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }
})();
