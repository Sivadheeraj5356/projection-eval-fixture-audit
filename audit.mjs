// audit.mjs - structural checks for an eval-fixture dataset (one JSON task per line).
// Built with Projection Labs' focus in mind: evals that measure the skill,
// not dataset bias. It checks structure, not whether a task is hard or fair.

const GRADER_TYPES = new Set(["exact_match", "regex"]);

export function auditFixtures(lines) {
  const errors = [];
  const ids = new Set();
  const bySplit = { train: [], test: [] };

  lines.forEach((line, i) => {
    const where = `task ${i + 1}`;
    let rec;
    try {
      rec = JSON.parse(line);
    } catch {
      errors.push(`${where}: not valid JSON`);
      return;
    }
    if (typeof rec.id !== "string" || rec.id.length === 0)
      errors.push(`${where}: missing id`);
    if (ids.has(rec.id)) errors.push(`${where}: duplicate id ${rec.id}`);
    ids.add(rec.id);
    if (typeof rec.prompt !== "string" || rec.prompt.length < 20)
      errors.push(`${where}: prompt missing or too short to be a real task`);
    if (!rec.grader || !GRADER_TYPES.has(rec.grader.type))
      errors.push(`${where}: grader.type must be one of ${[...GRADER_TYPES].join(", ")}`);
    if (rec.grader && rec.grader.type === "regex") {
      try {
        new RegExp(rec.grader.pattern);
      } catch {
        errors.push(`${where}: grader pattern does not compile`);
      }
    }
    if (typeof rec.answer !== "string" || rec.answer.length === 0)
      errors.push(`${where}: missing reference answer`);
    if (!["train", "test"].includes(rec.split))
      errors.push(`${where}: split must be train or test`);
    else if (rec.prompt) bySplit[rec.split].push(rec.prompt);

    // A reference answer must pass its own grader.
    if (rec.grader && typeof rec.answer === "string") {
      if (rec.grader.type === "exact_match" && rec.answer !== rec.grader.expected)
        errors.push(`${where}: answer fails its own exact_match grader`);
      if (rec.grader.type === "regex" && rec.grader.pattern) {
        try {
          if (!new RegExp(rec.grader.pattern).test(rec.answer))
            errors.push(`${where}: answer fails its own regex grader`);
        } catch { /* already reported */ }
      }
    }
  });

  // Dataset-bias check: no prompt may appear in both splits (leakage).
  const testSet = new Set(bySplit.test);
  bySplit.train.forEach((p, i) => {
    if (testSet.has(p)) errors.push(`train task ${i + 1}: prompt leaks into test split`);
  });
  if (bySplit.test.length === 0 && lines.length > 0)
    errors.push("no test split: an eval without a held-out split measures fit, not skill");
  return errors;
}
