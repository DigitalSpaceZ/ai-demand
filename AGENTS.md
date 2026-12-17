# Working on AI Demand

One skill, in `skills/ai-demand`. Keep it small. It is seasoning, not a platform.

- **The rules live in the page.** How a stamp is worked out is the code between `/* stamps:start */` and `/* stamps:end */` in `skills/ai-demand/assets/page.html`. `scripts/race.mjs` reads that code from the page. Change a rule there, and only there.
- **No packages, nothing from the network** in the page or the script. Node 18 or later.
- **The AI never writes a stamp.** It writes down which answers were right.
- **Every line of `SKILL.md` earns its place.** Run the work with the line and without it. If nothing changes, delete it; if the AI starts filling in a form, loosen it. Say why rather than how, except where one slip spoils everything: answers before the race, one difference between lanes, stamps from code.
- `README.md` and `README.zh-CN.md` say the same things, each written for its own readers rather than translated. Change them together. Open with why this exists, then what people run into, then what it does. Every number in them must be found in `examples/` or be measured again.
- **"Also worth a look"** is for projects with over 20,000 stars that had commits in at least 12 of the last 16 weeks. Check before adding one, and drop it when it goes quiet.
- **It is about anything you build**, not only tools for AI agents: whatever does a job that an AI could also do. Don't let the wording shrink back to "tools for agents".
- `docs/race.gif` and `docs/race.zh-CN.gif` are drawn from `examples/time-rule/race.results.json`. Draw them again when the race or its words change.

Check with `node --test` and `claude plugin validate .`. After a change to the page, rebuild the example:

```
node skills/ai-demand/scripts/race.mjs page examples/fact-checking-desk/features.json
```
