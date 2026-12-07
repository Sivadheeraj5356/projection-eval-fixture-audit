# projection-eval-fixture-audit

A small structural audit for eval-fixture datasets (one JSON task per line),
built with Projection Labs' focus in mind: evals that measure the skill, not
dataset bias.

## What it checks

- Every task has a unique `id`, a real-length `prompt`, a `split` of
  train/test, and a grader of a known type (`exact_match` or `regex`).
- Regex grader patterns compile.
- A task's reference answer passes its own grader (self-consistency).
- No prompt appears in both the train and test splits (leakage), and a
  dataset with no held-out test split is flagged: an eval without one
  measures fit, not skill.

## What it does not check

It checks structure, not whether a task is hard, fair, or domain-correct.
The fixtures are synthetic.

## Run the tests

```
node --test
```

10 tests, all passing on Node 20+.
