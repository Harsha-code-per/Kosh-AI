## What changes for the user

<!-- One or two sentences. -->

## How it was checked

- [ ] `pytest tests -q`
- [ ] `npm test`, `npm run typecheck` and `npm run build` in `apps/ca-workbench-web` (if the workbench changed)
- [ ] Screenshots at desktop and phone width (if the UI changed)

## Safety

- [ ] Nothing files, pays or posts to Tally without a person's approval
- [ ] No floats for money, and no LLM arithmetic
- [ ] New strings are in English, Hindi and Kannada
- [ ] No secrets or real personal data

## Before merging

- [ ] CodeRabbit and Sourcery comments are fixed or answered ([how](https://github.com/loktrishal-05/Kosh-AI/blob/main/CONTRIBUTING.md#before-you-merge))
- [ ] A teammate approved
