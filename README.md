# AI Demand

Finds out by experiment whether AI needs what you are building.

[中文](README.zh-CN.md)

You have built a tool for AI agents. Will they need it? We asked 60 fresh AIs about two of our own features. All 60 chose "can't tell without a test". So this skill runs the test.

Your feature races against two rivals: **the AI on its own**, and **the same AI with one good sentence**. The same tasks go to a fresh AI in every lane, the answers are fixed beforehand, and code stamps the result.

![A red running track with three lanes. The AI on its own gets 16 of 24, the AI with one good sentence 24 of 24, the AI with the feature 24 of 24. The stamp reads: one sentence will do.](docs/race.png)

We built a rule in code that stops an AI from trusting news written before the event. On 24 test pages it took Haiku 5.5 from 16 right to 24. Then we tried one sentence instead: *"Before you answer, compare the page's publishing time with the time of the event."* Also 24. Opus 5.5 needed neither. Without the second lane we would have called the rule a triumph.

## Install

In Claude Code (2.1.275 or later):

```
/plugin install ai-demand --marketplace DigitalSpaceZ/ai-demand
```

In Codex, Cursor, OpenCode and about 75 other agents:

```
npx skills add DigitalSpaceZ/ai-demand
```

Then type `/ai-demand` in your project, or just ask "would an AI use this?". It lists your features, picks the one worth testing, races it, and opens a page like the one above.

## The stamps

| Stamp | When |
| --- | --- |
| NEEDED | beats both rivals: more right than luck explains, or as good for at least 30% fewer tokens |
| ONE SENTENCE WILL DO | beats the AI alone, but the sentence does as well |
| THE AI DOES IT | no better than the AI alone |
| GETS IN THE WAY | the AI does worse with it |
| NOT PROVEN | not raced, a rival is missing, or too close to call |
| FOR PEOPLE | made for people; this test doesn't apply |

## When to use it

A race takes three to six minutes and about $1 of API value, some twenty times what an opinion costs. Use it before building something big, not for a ten-line change.

It can run before you build anything: a stand-in that returns what the real thing would return is enough. When a new model ships, run the same files again and see what it has learned to do without you.

## What we don't know yet

**Is this skill itself needed?** Not proven, by its own rules. In three test runs each, AIs with the skill gave the right advice three times out of three, AIs without it twice. That is too few, and the skill's notes mention a similar case. A fair race needs about a dozen features nobody has seen.

If your race says something else, open an issue and attach the `results.json`. A lost race is as welcome as a won one.

## Try the evidence

The race above is in [`examples/time-rule`](examples/time-rule): tasks, answers and all 216 replies. Run it again for a few cents:

```
node skills/ai-demand/scripts/race.mjs run examples/time-rule/race.json --models haiku
```

`node --test` runs the tests. Nothing to install: Node 18 or later, and the `claude` command for racing. The page loads nothing from the internet.

## Others worth knowing

- [Human Learning Loop](https://github.com/DigitalSpaceZ/human-learning-loop), its sibling, asks the other question: not whether the AI needs it, but whether you can see how it was made.
- [bitter-lesson](https://github.com/3xC1ibR/bitter-lesson) checks a plan against what current models can do.
- `claude plugin eval`, part of Claude Code, compares a plugin with no plugin. Use it if what you build is a plugin.

MIT license.
