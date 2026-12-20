# Working on AI Demand

One skill, in `skills/ai-demand`. Keep it small. It is seasoning, not a platform.

- **The rules live in the page.** How a stamp is worked out is the code between `/* stamps:start */` and `/* stamps:end */` in `skills/ai-demand/assets/page.html`. `scripts/race.mjs` reads that code from the page. Change a rule there, and only there.
- **No packages, nothing from the network** in the page or the script. Node 18 or later.
- **The AI never writes a stamp.** It writes down which answers were right.
- **Every line of `SKILL.md` earns its place.** Run the work with the line and without it. If nothing changes, delete it; if the AI starts filling in a form, loosen it. Say why rather than how, except where one slip spoils everything: answers before the race, one difference between lanes, stamps from code.
- **After a change to `SKILL.md`, look at what it does, not only at what it answers.** One rewrite kept its score and had quietly stopped racing: it reasoned, and left the test to the person. Give it two ideas that it ought to race, at a size it has to make up itself, and check that it did.
- **Being right isn't being useful.** One version judged as well as any and lost a blind vote 6 to 15 against a plain question: its advice was nothing one would want to do every week. Before a change goes out, let somebody who doesn't know whose answer is whose choose the one to follow.
- **The front page is a guide, not a list of features.** Why in two sentences, the film, three steps to a first answer, the answers one can get. What comes after that is for people who want to know more. Every number on it must be found in `examples/` or be measured again.
- **One page, two languages.** `README.md` and the pages in `examples/` hold Chinese and English, each written for its own readers rather than translated. Change them together. They stand in two `<details name="lang">`; the shared name lets only one be open, so the two keys switch in place. What this hangs on: the Chinese part comes first and is closed, which keeps the row with the keys on top; the EN key links to `#user-content-en`, an anchor *inside* the English part (GitHub puts `user-content-` before every id, and only a link to the full name opens a closed part); a picture in that row that isn't a link stands in `<picture>`, or GitHub makes it one. To send somebody straight to the Chinese, link to the file: `https://github.com/DigitalSpaceZ/ai-demand/blob/main/README.md#user-content-zh`. Not to the home page of the repository: for a visitor who comes from another site GitHub draws the README there a second time, and the part that the link had opened is closed again (seen in 4 of 6 visits with a new browser; with the file 0 of 6).
- **No films in the repository**, since every install would download them. They are attached to an issue (GitHub takes up to 10 MB each), and their address stands alone on a line of `README.md`. GitHub turns that into a player.
- **"Also worth a look"** is for projects with over 20,000 stars that had commits in at least 12 of the last 16 weeks. Check before adding one, and drop it when it goes quiet.
- **It is about anything you build**, not only tools for AI agents: whatever does a job that an AI could also do. Don't let the wording shrink back to "tools for agents".
- The numbers about AI and about this skill come from `examples/first-question`, `examples/hard-jobs`, `examples/formula-once` and `examples/is-it-needed`. `node --test` marks the recorded answers again, so a number that no longer fits breaks the tests. It also follows every link inside the repository and checks the language switch.
- `docs/race.gif` and `docs/race.zh-CN.gif` are drawn from `examples/time-rule/race.results.json`. Draw them again when the race or its words change.

Check with `node --test` and `claude plugin validate .`. After a change to the page, rebuild the example:

```
node skills/ai-demand/scripts/race.mjs page examples/fact-checking-desk/features.json
```
