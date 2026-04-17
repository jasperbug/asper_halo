import { readFile } from "node:fs/promises";
import { selectFewShotExamples } from "../shared/few-shot-retrieval.mjs";

const index = JSON.parse(
  await readFile(new URL("../datasets/training/few-shot-index.json", import.meta.url), "utf8")
);

const failures = [];

function check(name, condition, detail = "") {
  if (!condition) failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

const hardNegativeExamples = selectFewShotExamples(
  index.items,
  {
    fixtureGroup: "hard-negative",
    sourceType: "open_commons_hard_negative",
    renderStyle: "object_photo",
    locale: "en",
    excludeIds: ["wikimedia-toy-bicycle-wheel"]
  },
  3
);

check("hard-negative examples returned", hardNegativeExamples.length > 0);
check(
  "hard-negative examples exclude current item",
  hardNegativeExamples.every((item) => item.id !== "wikimedia-toy-bicycle-wheel")
);
check(
  "hard-negative examples avoid high-risk target",
  hardNegativeExamples.every((item) => item.target.risk_level !== "HIGH_RISK")
);
check(
  "hard-negative examples use English targets",
  hardNegativeExamples.every((item) => item.target.output_locale === "en")
);

const positiveExamples = selectFewShotExamples(
  index.items,
  {
    fixtureGroup: "landmine-like",
    sourceType: "open_commons_photo",
    renderStyle: "object_photo",
    shape: "polymer_disc_like",
    locale: "zh-Hant",
    excludeIds: ["wikimedia-pmn-anti-personnel-mine"]
  },
  3
);

check("positive examples returned", positiveExamples.length > 0);
check(
  "positive examples exclude current item",
  positiveExamples.every((item) => item.id !== "wikimedia-pmn-anti-personnel-mine")
);
check(
  "positive examples are not CLEAR",
  positiveExamples.every((item) => item.target.risk_level !== "CLEAR")
);
check(
  "positive examples use zh-Hant targets",
  positiveExamples.every((item) => item.target.output_locale === "zh-Hant")
);

if (failures.length) {
  console.error("Few-shot retrieval tests failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Few-shot retrieval tests passed.");
