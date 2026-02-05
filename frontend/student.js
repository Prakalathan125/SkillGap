/**
 * CurricuLens Student Mode – skill path analysis.
 */

(function () {
  const API_BASE = '';

  const studentTextEl = document.getElementById('studentText');
  const targetRoleEl = document.getElementById('targetRole');
  const studentFileEl = document.getElementById('studentFile');
  const runBtn = document.getElementById('runStudentAnalysis');
  const statusMessageEl = document.getElementById('statusMessage');
  const resultsSection = document.getElementById('resultsSection');
  const resultRoleNameEl = document.getElementById('resultRoleName');
  const resultsBody = document.getElementById('resultsBody');

  // Evidence & suggestions UI (student mode)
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

  studentFileEl.addEventListener('change', async function (e) {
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
      studentTextEl.value = text;
      setStatus('File loaded.');
    } catch (err) {
      setStatus('File load failed: ' + (err.message || 'unknown error'), true);
    }
  });

  function loadRoles() {
    fetch(API_BASE + '/api/student/roles')
      .then((res) => res.json())
      .then((data) => {
        const roles = data.roles || [];
        targetRoleEl.innerHTML = '<option value="">— Select role —</option>' +
          roles.map((r) => '<option value="' + escapeAttr(r) + '">' + escapeHtml(r) + '</option>').join('');
      })
      .catch(() => setStatus('Could not load roles.', true));
  }

  runBtn.addEventListener('click', async function () {
    const studentText = studentTextEl.value.trim();
    const targetRole = targetRoleEl.value;

    if (!studentText) {
      setStatus('Please enter or upload your skills / resume text.', true);
      return;
    }
    if (!targetRole) {
      setStatus('Please select a target role.', true);
      return;
    }

    clearStatus();
    runBtn.disabled = true;
    setStatus('Running analysis…');

    try {
      const res = await fetch(API_BASE + '/api/student/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentText, targetRole }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus(data.error || data.message || 'Analysis failed', true);
        return;
      }

      setStatus('Analysis complete.');
      renderResults(data);
      resultsSection.hidden = false;

      // After student skill path analysis, load evidence and rule-based suggestions
      try {
        await loadEvidenceAndSuggestions(data);
      } catch (e) {
        // Evidence/suggestions are informational only; log but do not show as UI error
        console.warn('Student evidence/suggestions load failed:', e);
      }
    } catch (err) {
      setStatus('Request failed: ' + (err.message || 'network error'), true);
    } finally {
      runBtn.disabled = false;
    }
  });

  function renderResults(data) {
    resultRoleNameEl.textContent = data.role || '—';
    resultsBody.innerHTML = '';
    const analysis = data.analysis || [];
    analysis.forEach(function (row) {
      const tr = document.createElement('tr');
      const s = (row.status || '').toLowerCase();
      const statusKey = s === 'partially covered' ? 'partial' : s.replace(/\s+/g, '-');
      const statusClass = 'badge badge-' + statusKey;
      const rowClass = 'gap-row-' + statusKey;
      tr.className = rowClass;
      tr.innerHTML =
        '<td>' + escapeHtml(row.skill) + '</td>' +
        '<td><span class="' + statusClass + '">' + escapeHtml(row.status || '') + '</span></td>' +
        '<td>' + escapeHtml(row.guidance || '') + '</td>';
      resultsBody.appendChild(tr);
    });
  }

  /**
   * Fetch and render evidence and suggestions for student mode.
   * Evidence: interview corpus trends for the skills in current analysis.
   * Suggestions: rule-based next topics from SkillProgressionRule.
   */
  async function loadEvidenceAndSuggestions(data) {
    const role = data.role || '—';
    const analysis = Array.isArray(data.analysis) ? data.analysis : [];

    if (analysis.length === 0) {
      if (evidenceSection) evidenceSection.hidden = true;
      if (suggestionsSection) suggestionsSection.hidden = true;
      return;
    }

    const skills = analysis
      .map((row) => row && row.skill)
      .filter((s) => typeof s === 'string' && s.trim().length > 0);

    const gaps = analysis.map((row) => ({
      skill: row.skill,
      status: row.status,
    }));

    const [evidenceRes, suggestionsRes] = await Promise.all([
      fetch(API_BASE + '/api/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'student',
          role,
          skills,
        }),
      }),
      fetch(API_BASE + '/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'student',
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
   * Render evidence cards in student mode.
   * Input shape: { skills: [{ skill, count, percent }] }
   */
  function renderEvidence(evidence) {
    if (!evidenceCards || !evidenceSection) return;
    const skills = Array.isArray(evidence.skills) ? evidence.skills : [];

    if (skills.length === 0) {
      evidenceCards.innerHTML =
        '<p class="hint">No interview evidence snapshot available for this skill path yet.</p>';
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
          '<p class="insight-caption">Share of interview mentions for this skill across the corpus, for context only.</p>' +
          '</article>'
        );
      })
      .join('');

    evidenceSection.hidden = false;
  }

  /**
   * Render rule-based next-topic suggestions in student mode.
   * Input shape: { suggestions: [{ skill, label, topics: string[] }] }
   */
  function renderSuggestions(data) {
    if (!suggestionCards || !suggestionsSection) return;
    const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];

    if (suggestions.length === 0) {
      suggestionCards.innerHTML =
        '<p class="hint">No rule-based next-topic suggestions are available for this skill path.</p>';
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
          '<p class="insight-caption">These topics are derived from explicit skill progression rules, not from prediction or coaching.</p>' +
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

  function escapeAttr(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  loadRoles();
})();
