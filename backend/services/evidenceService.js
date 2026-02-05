/**
 * Evidence computation service: resolves precomputed evidence from evidencesnapshots
 * when available; otherwise aggregates interview corpus and computes using Natural-based preprocessing.
 */

const InterviewCorpus = require('../models/InterviewCorpus');
const EvidenceSnapshot = require('../models/EvidenceSnapshot');
const { preprocess } = require('./preprocess');
const { skillKeywords } = require('../data/skillKeywords');
const { roleExpectations, roleList } = require('../data/roleExpectations');

const EVIDENCE_LOG = process.env.EVIDENCE_LOG === '1' || process.env.EVIDENCE_LOG === 'true';

/**
 * Coerce a value into a finite number when possible.
 * Handles numbers, numeric strings, strings with '%' suffix, and MongoDB Extended JSON shapes.
 * Returns null when value is not a usable number.
 */
function toFiniteNumber(value) {
  if (value == null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;

  // MongoDB Extended JSON (common when data was imported/exported)
  if (typeof value === 'object') {
    const v =
      value.$numberInt ??
      value.$numberLong ??
      value.$numberDouble ??
      value.$numberDecimal ??
      null;
    if (v != null) return toFiniteNumber(v);
    return null;
  }

  if (typeof value === 'string') {
    const s = value.trim().replace(/,/g, '');
    if (!s) return null;
    const cleaned = s.endsWith('%') ? s.slice(0, -1).trim() : s;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

/**
 * Normalize snapshot document for selection: support both schema fields (mode, role, computedAt)
 * and alternate names (domain, careerRole, createdAt) so resolution works with existing documents.
 */
function snapshotContext(doc) {
  if (!doc) return null;
  const modeVal = doc.mode != null ? doc.mode : doc.domain;
  const roleVal = doc.role != null ? doc.role : doc.careerRole;
  const at = doc.computedAt != null ? doc.computedAt : doc.createdAt != null ? doc.createdAt : doc._id;
  return { mode: modeVal, role: roleVal, sortAt: at };
}

function roleMatches(a, b) {
  if (a == null && b == null) return true;
  if (a == null || b == null) return false;
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

/**
 * Resolve evidence from evidencesnapshots: find latest snapshot matching mode (and role when possible)
 * using fields that exist in the collection (mode/role or domain/careerRole; computedAt/createdAt/_id).
 * Map requested skills to stored percent/count; missing skills get 0.
 * Returns { mode, role, skills } or null if no usable snapshot.
 */
async function resolveEvidenceFromSnapshots({ mode, role, skills }) {
  const skillList = Array.isArray(skills) ? skills.filter(Boolean) : [];
  if (skillList.length === 0) return null;

  const roleNorm = String(role).trim();
  const modeNorm = String(mode).trim().toLowerCase();

  const raw = await EvidenceSnapshot.find({})
    .lean()
    .exec();

  const withContext = raw
    .map((d) => ({ doc: d, ctx: snapshotContext(d) }))
    .filter((x) => x.ctx && Array.isArray(x.doc.skills) && x.doc.skills.length > 0);

  const matchMode = withContext.filter((x) => {
    const m = x.ctx.mode;
    if (m == null || m === '') return true;
    return String(m).trim().toLowerCase() === modeNorm;
  });
  const matchRole = matchMode.filter((x) => roleMatches(x.ctx.role, roleNorm));
  const candidates = matchRole.length > 0 ? matchRole : matchMode;

  if (candidates.length === 0) {
    if (EVIDENCE_LOG) console.log('[Evidence] No snapshot found for mode=%s role=%s', mode, role);
    return null;
  }

  candidates.sort((a, b) => {
    const ta = a.ctx.sortAt ? new Date(a.ctx.sortAt).getTime() : (a.doc._id && a.doc._id.getTimestamp ? a.doc._id.getTimestamp().getTime() : 0);
    const tb = b.ctx.sortAt ? new Date(b.ctx.sortAt).getTime() : (b.doc._id && b.doc._id.getTimestamp ? b.doc._id.getTimestamp().getTime() : 0);
    return tb - ta;
  });
  const selected = candidates[0].doc;

  if (EVIDENCE_LOG) {
    console.log('[Evidence] Snapshot resolved _id=%s mode=%s role=%s', selected._id, selected.mode || selected.domain, selected.role || selected.careerRole);
  }

  const bySkill = new Map();
  for (const s of selected.skills) {
    if (s && (s.skill != null || s.skillName != null || s.name != null)) {
      const skillName = s.skill != null ? s.skill : (s.skillName != null ? s.skillName : s.name);
      const key = String(skillName).trim().toLowerCase();
      const count = toFiniteNumber(s.count) ?? 0;
      const percentRaw = s.percent != null ? s.percent : s.percentage;
      const percent = toFiniteNumber(percentRaw) ?? 0;
      bySkill.set(key, { skill: skillName, count, percent });
    }
  }

  const skillsOut = skillList.map((name) => {
    const key = String(name).trim().toLowerCase();
    const stored = bySkill.get(key);
    if (stored) return { skill: name, count: stored.count, percent: stored.percent };
    return { skill: name, count: 0, percent: 0 };
  });

  return { mode, role, skills: skillsOut };
}

/**
 * Count occurrences of a single phrase (case-insensitive, whole-word/phrase) in normalized text.
 */
function countPhraseInText(normalized, phrase) {
  if (!phrase || !normalized) return 0;
  const escaped = String(phrase).trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('\\b' + escaped.replace(/\s+/g, '\\s+') + '\\b', 'gi');
  let count = 0;
  while (re.exec(normalized)) count += 1;
  return count;
}

/**
 * Return search phrases for a skill: canonical name plus variants from skillKeywords.
 * Aligns matching with vocabulary that actually appears in interview corpus (e.g. Jest → Testing).
 */
function getSkillSearchPhrases(skill) {
  const name = String(skill).trim();
  if (!name) return [];
  const lower = name.toLowerCase();
  const variants = (skillKeywords[name] || []).map((v) => String(v).trim().toLowerCase());
  const seen = new Set([lower]);
  const out = [lower];
  for (const v of variants) {
    if (v && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

/**
 * Count all occurrences of a skill in normalized text using canonical name and variants.
 * Robust to case, multi-word skills, and synonyms (e.g. Testing ← jest, unit test).
 */
function countSkillInText(normalized, skill) {
  const phrases = getSkillSearchPhrases(skill);
  let total = 0;
  for (const phrase of phrases) {
    total += countPhraseInText(normalized, phrase);
  }
  return total;
}

/**
 * Normalize role name for matching: lowercase, trim, handle common separators.
 * Example: "Cloud / AWS Engineer" → "cloud aws engineer", "Frontend Developer" → "frontend developer"
 */
function normalizeRoleForMatching(role) {
  if (!role || typeof role !== 'string') return '';
  return String(role)
    .trim()
    .toLowerCase()
    .replace(/[/&|]/g, ' ') // Replace separators with space
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

/**
 * Check if two role strings match (case-insensitive, handles separators).
 * Returns true if normalized versions are equal (exact match after normalization).
 * This handles variations like "Cloud / AWS Engineer" vs "Cloud AWS Engineer" but avoids false positives.
 */
function rolesMatch(role1, role2) {
  const n1 = normalizeRoleForMatching(role1);
  const n2 = normalizeRoleForMatching(role2);
  if (n1 === '' || n2 === '') return false;
  return n1 === n2;
}

/**
 * Filter interview corpus documents by role/domain (case-insensitive, handles variations).
 * Returns documents where careerRole or domain matches the requested role.
 * Prefers careerRole match; falls back to domain if no careerRole matches found.
 * Uses flexible matching to handle role name variations (e.g., "Cloud / AWS Engineer" vs "Cloud Engineer").
 */
function filterCorpusByRole(docs, requestedRole) {
  if (!Array.isArray(docs) || docs.length === 0) return [];
  if (!requestedRole || typeof requestedRole !== 'string') return [];

  const roleNorm = normalizeRoleForMatching(requestedRole);
  if (roleNorm === '') return [];

  // Try careerRole match first (preferred)
  const byCareerRole = docs.filter((doc) => {
    const cr = doc.careerRole;
    if (cr == null) return false;
    return rolesMatch(cr, requestedRole);
  });

  if (byCareerRole.length > 0) {
    return byCareerRole;
  }

  // Fallback to domain match
  const byDomain = docs.filter((doc) => {
    const d = doc.domain;
    if (d == null) return false;
    return rolesMatch(d, requestedRole);
  });

  return byDomain;
}

/**
 * Compute evidence from interview corpus (NLP-based); saves to evidencesnapshots and returns.
 * Uses skill variants so counts align with vocabulary present in corpus (text or interviewText).
 * 
 * CRITICAL: Evidence is INDUSTRY-LEVEL, not student-level.
 * Always uses roleExpectations[role] to get ALL skills for the role, ensuring evidence
 * reflects what interviews ask for that role, regardless of student input.
 * The 'skills' parameter is ignored for computation but may be used for response filtering.
 * 
 * CRITICAL: Filters interviewcorpus by role/domain before aggregation to prevent cross-role contamination.
 */
async function computeEvidenceFromCorpus({ mode, role, skills }) {
  // Get ALL skills for this role from roleExpectations (industry-level, not student-level)
  const roleSkills = roleExpectations[role];
  const skillList = Array.isArray(roleSkills) && roleSkills.length > 0
    ? roleSkills.filter(Boolean)
    : (Array.isArray(skills) ? skills.filter(Boolean) : []);

  if (skillList.length === 0) {
    return { mode, role, skills: [] };
  }

  // Fetch all corpus documents
  const allCorpusDocs = await InterviewCorpus.find({}).lean().exec();
  
  // Filter to documents matching this role/domain (prevents cross-role contamination)
  const corpusDocs = filterCorpusByRole(allCorpusDocs, role);

  if (corpusDocs.length === 0) {
    // No matching interview texts for this role - return zeros
    if (EVIDENCE_LOG) console.log('[Evidence] No interview corpus documents found for role=%s', role);
    const skillsOut = skillList.map((skill) => ({ skill, count: 0, percent: 0 }));
    try {
      await EvidenceSnapshot.findOneAndUpdate(
        { mode, role },
        { mode, role, skills: skillsOut, computedAt: new Date() },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } catch (err) {
      if (EVIDENCE_LOG) console.log('[Evidence] Snapshot save failed (empty corpus subset): %s', err?.message || String(err));
    }
    return { mode, role, skills: skillsOut };
  }

  // Internal counts map (initialized to 0, snapshot entries created only AFTER matching completes)
  const counts = {};
  for (const s of skillList) counts[s] = 0;

  // Normalize role once for matching
  const roleNorm = String(role || '').toLowerCase().trim();

  // 1) Count matches coming from the selected role name itself
  for (const skillName of skillList) {
    const variants = getSkillSearchPhrases(skillName);
    for (const v of variants) {
      const kw = String(v || '').toLowerCase().trim();
      if (!kw) continue;
      if (roleNorm.includes(kw)) {
        // Increment count FIRST when a match is found
        counts[skillName] += 1;
        console.log(
          '[Evidence] role-match skill=%s keyword=%s newCount=%d',
          skillName,
          kw,
          counts[skillName]
        );
        break;
      }
    }
  }

  // 2) Count matches from role-filtered interview corpus ONLY (industry-level, role-specific)
  for (const doc of corpusDocs) {
    const text = (doc.interviewText != null ? doc.interviewText : doc.text) || '';
    const { normalized } = preprocess(text);
    const evidenceText = String(normalized || '').toLowerCase().trim();

    for (const skillName of skillList) {
      const variants = getSkillSearchPhrases(skillName);
      for (const v of variants) {
        const kw = String(v || '').toLowerCase().trim();
        if (!kw) continue;
        // A match is valid if role OR evidence text contains the skill keyword
        if (roleNorm.includes(kw) || evidenceText.includes(kw)) {
          // Increment count FIRST when a match is found
          counts[skillName] += 1;
          console.log(
            '[Evidence] text-match skill=%s keyword=%s newCount=%d',
            skillName,
            kw,
            counts[skillName]
          );
          break;
        }
      }
    }
  }

  // 3) Build snapshot skills array AFTER all counts are finalized
  const total = Object.values(counts).reduce((sum, c) => sum + (c || 0), 0);
  const skillsOut = skillList.map((skill) => {
    const count = counts[skill] || 0;
    const percent = total > 0 ? Math.round((count / total) * 100) : 0; // prevent division by zero
    return { skill, count, percent };
  });

  // Debug: final skills array BEFORE MongoDB insert/update
  console.log('[Evidence] final skillsOut for role=%s mode=%s:', role, mode, skillsOut);

  // Save / overwrite snapshot with ALL role skills (industry-level evidence)
  try {
    await EvidenceSnapshot.findOneAndUpdate(
      { mode, role },
      { mode, role, skills: skillsOut, computedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    if (EVIDENCE_LOG) console.log('[Evidence] Snapshot save failed: %s', err?.message || String(err));
  }

  // If 'skills' parameter was provided, filter response to requested skills only
  // (but computation was done for all role skills, ensuring industry-level accuracy)
  if (Array.isArray(skills) && skills.length > 0 && roleSkills) {
    const requestedSet = new Set(skills.map((s) => String(s).trim().toLowerCase()));
    const filtered = skillsOut.filter((s) => requestedSet.has(String(s.skill).trim().toLowerCase()));
    return { mode, role, skills: filtered };
  }

  return { mode, role, skills: skillsOut };
}

/**
 * Evidence distribution for mode, role, and skill list.
 * Always recomputes evidence from interviewcorpus (industry-level) and overwrites the snapshot.
 * Stored snapshots are used only as a cache of the latest computation, never as a lock.
 */
async function computeEvidence({ mode, role, skills }) {
  if (EVIDENCE_LOG) {
    console.log('[Evidence] Recomputing evidence from interview corpus for mode=%s role=%s', mode, role);
  }
  return computeEvidenceFromCorpus({ mode, role, skills });
}

/**
 * Generate evidence snapshots from interviewcorpus for all roles.
 * Reads interview text (interviewText primary, text fallback), normalizes with existing
 * preprocess (natural), matches skills via skillKeywords variants, computes counts and
 * (skillCount / totalMatchedSkillCount) * 100, saves to evidencesnapshots.
 * When skipIfExists is true, skips (mode, role) pairs that already have a valid snapshot.
 * When explicitly triggered (skipIfExists false), generates/overwrites with latest.
 */
async function generateEvidenceSnapshotsForAllRoles(options = {}) {
  const { mode = 'both', skipIfExists = true } = options;
  const modes = mode === 'both' ? ['institution', 'student'] : [mode];
  const results = { generated: 0, skipped: 0, errors: [] };

  for (const m of modes) {
    for (const role of roleList) {
      const skills = roleExpectations[role];
      if (!Array.isArray(skills) || skills.length === 0) continue;

      if (skipIfExists) {
        const existing = await resolveEvidenceFromSnapshots({ mode: m, role, skills });
        if (existing) {
          results.skipped += 1;
          if (EVIDENCE_LOG) console.log('[Evidence] Snapshot exists, skip mode=%s role=%s', m, role);
          continue;
        }
      }

      try {
        await computeEvidenceFromCorpus({ mode: m, role, skills });
        results.generated += 1;
        if (EVIDENCE_LOG) console.log('[Evidence] Generated snapshot mode=%s role=%s', m, role);
      } catch (err) {
        results.errors.push({ mode: m, role, message: err.message || String(err) });
      }
    }
  }

  return results;
}

module.exports = {
  computeEvidence,
  generateEvidenceSnapshotsForAllRoles,
};

