import { normalizeLocale } from "./inference-contract.mjs";

const defaultCalibrationIds = new Set([
  "wikimedia-pmn-anti-personnel-mine",
  "wikimedia-blue-plastic-bottle-lid",
  "wikimedia-toy-bicycle-wheel"
]);

function scoreExample(item, query) {
  let score = defaultCalibrationIds.has(item.id) ? 1 : 0;
  const tags = new Set(item.retrieval_tags ?? []);

  if (query.fixtureGroup && item.metadata?.fixture_group === query.fixtureGroup) score += 5;
  if (query.sourceType && item.metadata?.source_type === query.sourceType) score += 3;
  if (query.renderStyle && item.metadata?.render_style === query.renderStyle) score += 2;
  if (query.shape && tags.has(query.shape)) score += 2;
  if (query.scene && tags.has(query.scene)) score += 1;

  if (query.fixtureGroup === "hard-negative" && item.target?.risk_level === "HIGH_RISK") score -= 4;
  if (query.fixtureGroup === "landmine-like" && item.target?.risk_level === "CLEAR") score -= 4;

  return score;
}

export function selectFewShotExamples(items, query = {}, limit = 3) {
  const excluded = new Set(query.excludeIds ?? []);
  const locale = normalizeLocale(query.locale);
  return [...(items ?? [])]
    .filter((item) => item?.id && !excluded.has(item.id))
    .map((item) => ({ item, score: scoreExample(item, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.id.localeCompare(b.item.id);
    })
    .slice(0, limit)
    .map(({ item }) => ({
      id: item.id,
      cue_text: item.cue_text,
      target: item.targets?.[locale] ?? item.target,
      retrieval_tags: item.retrieval_tags ?? []
    }));
}
