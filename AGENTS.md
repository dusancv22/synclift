# SyncLift Agent Notes

## Delivery Expectations

- As backend and UI features are implemented from this point onward, add or update automated tests whenever the codebase has a reasonable place to cover the new behavior.
- Do not treat testing as optional follow-up work. Include test impact in implementation planning for every meaningful feature.
- At minimum, every substantial change should include:
  - verification via the relevant existing test/typecheck command
  - a note about what automated coverage was added or why coverage could not yet be added
- Prioritize test coverage for high-risk logic first:
  - Supabase RPC behavior
  - data formatting and transformation logic
  - query/mutation hooks
  - admin publish/review flows
  - result submission, history, and leaderboard behavior
- If full end-to-end or integration coverage is not practical yet, add the smallest valuable automated test possible instead of skipping tests entirely.
- When no test harness exists for a new area, prefer creating a lightweight one as part of the feature work if it will help future progress.

## Reporting

- In completion summaries, explicitly state:
  - what tests were run
  - what new tests were added
  - what remains untested
