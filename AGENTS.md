# Working on AI Demand

One skill, in `skills/ai-demand`. Keep it small. It is seasoning, not a platform.

- **The rules live in the page.** How a stamp is worked out is the code between `/* stamps:start */` and `/* stamps:end */` in `skills/ai-demand/assets/page.html`. `scripts/race.mjs` reads that code from the page. Change a rule there, and only there.
- **No packages, nothing from the network** in the page or the script. Node 18 or later.
- **The AI never writes a stamp.** It writes down which answers were right.
- **Every line of `SKILL.md` earns its place.** Run the work with the line and without it. If nothing changes, delete it; if the AI starts filling in a form, loosen it. Say why rather than how, except where one slip spoils everything: answers before the race, one difference between lanes, stamps from code.
- `README.md` is the source, `README.zh-CN.md` its Chinese version. Change them together. Every number in them must be found in `examples/` or be measured again.

Check with `node --test` and `claude plugin validate .`. After a change to the page, rebuild the example:

```
node skills/ai-demand/scripts/race.mjs page examples/fact-checking-desk/features.json
```
