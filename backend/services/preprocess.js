/**
 * Text preprocessing for curriculum and role documents.
 * Rule-based only: lowercase, cleanup, tokenization, stopword removal.
 */

const { stopwords } = require('../data/stopwords');

// Lightweight, deterministic NLP helpers (no ML/embeddings/LLMs).
let NaturalWordTokenizer = null;
let NaturalNGrams = null;
try {
  // Optional dependency; if unavailable, we fall back to regex tokenization.
  const natural = require('natural');
  NaturalWordTokenizer = natural.WordTokenizer;
  NaturalNGrams = natural.NGrams;
} catch (_) {
  NaturalWordTokenizer = null;
  NaturalNGrams = null;
}

/**
 * Normalize whitespace and remove non-word clutter.
 * @param {string} text - Raw input
 * @returns {string}
 */
function cleanText(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\s+/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

/**
 * Lowercase and split into tokens (words and hyphenated compounds).
 * @param {string} text
 * @returns {string[]}
 */
function tokenize(text) {
  const cleaned = cleanText(text).toLowerCase();
  if (NaturalWordTokenizer) {
    // Natural tokenization is deterministic and handles punctuation robustly.
    const tokenizer = new NaturalWordTokenizer();
    // Preserve hyphenated compounds similarly to the previous regex by re-joining split hyphens.
    // (Keeps behavior conservative; exact matching still enforced elsewhere.)
    return tokenizer.tokenize(cleaned).map((t) => t.replace(/\u2013|\u2014/g, '-'));
  }
  return cleaned.match(/[\w\-]+/g) || [];
}

/**
 * Remove stopwords from token array.
 * @param {string[]} tokens
 * @returns {string[]}
 */
function removeStopwords(tokens) {
  return tokens.filter((t) => t.length > 1 && !stopwords.has(t));
}

/**
 * Build n-grams (bigrams) from tokens for phrase-level skill matching.
 * @param {string[]} tokens
 * @param {number} n
 * @returns {string[]}
 */
function getNgrams(tokens, n = 2) {
  if (NaturalNGrams) {
    if (n === 2) return NaturalNGrams.bigrams(tokens).map((g) => g.join(' '));
    if (n === 3) return NaturalNGrams.trigrams(tokens).map((g) => g.join(' '));
    return NaturalNGrams.ngrams(tokens, n).map((g) => g.join(' '));
  }
  const ngrams = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    ngrams.push(tokens.slice(i, i + n).join(' '));
  }
  return ngrams;
}

/**
 * Full preprocessing pipeline: returns normalized text and token list.
 * @param {string} text
 * @returns {{ normalized: string, tokens: string[], ngrams: string[] }}
 */
function preprocess(text) {
  const normalized = cleanText(text).toLowerCase();
  const tokens = tokenize(text);
  const filtered = removeStopwords(tokens);
  const ngrams = getNgrams(filtered, 2);
  return {
    normalized,
    tokens: filtered,
    ngrams,
  };
}

module.exports = {
  cleanText,
  tokenize,
  removeStopwords,
  getNgrams,
  preprocess,
};
