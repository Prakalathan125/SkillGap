/**
 * Generate evidence snapshots from interviewcorpus into evidencesnapshots.
 * Run from backend directory: node scripts/generateEvidence.js
 * Set REFRESH=1 to regenerate even when a snapshot exists for that mode+role.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const { connectMongo } = require('../db/mongo');
const { generateEvidenceSnapshotsForAllRoles } = require('../services/evidenceService');

async function main() {
  await connectMongo();
  const skipIfExists = process.env.REFRESH !== '1';
  const result = await generateEvidenceSnapshotsForAllRoles({ skipIfExists });
  console.log('Evidence snapshot generation complete:', result);
  process.exit(result.errors.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
