# AI Demand

[中文](README.zh-CN.md)

**Does the thing you're building really need to exist? Or can AI already do it?**

AI Demand is an add-on (a skill) for AI tools like Claude Code, Codex and Cursor. It doesn't guess. It puts your feature in a race against plain AI and shows you who wins.

## Why this exists

Building with AI has become easy. One idea, one afternoon, and you have a tool, a website, even a whole system. And the easier it gets, the easier it is to build things nobody needs.

So whenever I start a project or add a feature, I want to settle three things first:

- **Is it really needed?** If today's AI can already do it, or the next one will, why am I building a system for it?
- **Will AI use it?** More and more work is done by AI on people's behalf. Will it use what you made, or ignore it and do the job itself?
- **What does it save?** Money, time, a few mistakes?

We used to ask whether people need a product. Now there is one more question: with AI around, is it still needed? That is AI Demand.

You can't settle these by thinking about them. Asking an AI doesn't help either: I asked about two of my own features in 60 fresh conversations, and every single time the answer was "can't tell without a test".

So test it.

## I went first, with my own feature

I had written a piece of code that helps an AI check the news: a page published before an event can't be used to prove that the event happened. On 24 questions, Haiku 5.5 got 16 right by itself. With my code, it got all 24. The chance of that being luck is under 1%.

I thought it was ready to ship. Then I took the code out and left one sentence:

> Before you answer, compare the page's publishing time with the time of the event.

Still 24 out of 24.

![An animated race with three lanes. The AI on its own gets 16 of 24, with one sentence 24, with the code 24. The stamp lands: one sentence will do.](docs/race.gif)

One sentence could do the job of all that code. If I hadn't tested the lane in the middle, I'd have given the code the credit.

Opus 5.5, a stronger model, didn't even need the sentence. The stronger the model, the less it needs.

## How it tests

The same AI answers the same questions three times:

1. **on its own**, with the tools it already has;
2. **with one sentence of advice**, the one you'd give a bright colleague;
3. **with your feature**.

The questions and the right answers are written down before the test starts. The answers come from first-hand sources or arithmetic, never from an AI's say-so. Every question gets a fresh conversation, so nothing carries over from the last one. At the end, code compares the answers and stamps the result.

To find out about the next generation of AI, run the strongest model of today as well. What it can do alone, the others will do sooner or later.

You can test anything that AI might be able to do as well:

- A small tool for people? See whether just asking an AI is already enough.
- A new tool for your agent? Put it within reach and see whether the agent picks it up, and whether it gets more right.
- A long set of prompts and steps? See whether one sentence can take its place.

Games, videos and other things made to be enjoyed are the exception. Only people can tell you whether those are any good.

## Install

In Claude Code (2.1.275 or later):

```
/plugin install ai-demand --marketplace DigitalSpaceZ/ai-demand
```

In Codex, Cursor, OpenCode and [dozens of other AI tools](https://github.com/vercel-labs/skills/blob/main/docs/agents.md):

```
npx skills add DigitalSpaceZ/ai-demand
```

## How to use it

Type `/ai-demand` in your project. It looks through your features, picks the one most worth testing, races it and opens the result page.

You can also hand it an idea you haven't built yet:

> /ai-demand I want to make a small time zone converter. Don't build it yet. Test it first: when daylight saving time changes, how much better is it than just asking an AI?

The feature doesn't have to exist yet. A fake one that returns the same results is enough.

## Reading the result

| Stamp | What it means | What to do |
| --- | --- | --- |
| NEEDED | Beats both rivals: right more often than chance would explain, or just as right with at least 30% less usage (tokens) | Worth building. Check it on a fresh set of questions |
| ONE SENTENCE WILL DO | It helps, but one sentence helps just as much | Use the sentence. Leave the feature for now |
| THE AI DOES IT | The AI does as well without it | Don't build it, or test again with harder questions |
| GETS IN THE WAY | The AI gets more wrong with it | Look at the questions that went wrong |
| NOT PROVEN | Not raced, a rival is missing, or too close to call | Fill the gap before you decide |
| ASK PEOPLE | The experience is the point: a game, a video, a personal site | Let real people try it |

A race takes three to six minutes and about $1 at API prices. Don't bother for a ten-line change. For something that would take you days, race first. When a new model comes out, run the same questions again and see what it has learned.

## Not proven yet

**Is this skill itself needed?** By its own rules, not proven. I tried three times with it and three times without: the advice was right three times with it, twice without. That's too few to count, and the skill's own instructions mention a similar case.

If your race says something else, open an issue and attach the `results.json`. A lost race is as useful as a won one.

## Check it yourself

The questions, the answers and all 216 replies are in [`examples/time-rule`](examples/time-rule): 24 questions, three models, three ways each. Running it again with Haiku alone costs a few cents:

```
node skills/ai-demand/scripts/race.mjs run examples/time-rule/race.json --models haiku
```

You need Node 18 or later and the `claude` command, nothing else. The result page loads nothing from the internet. `node --test` runs the tests.

## Also worth a look

- [Human Learning Loop](https://github.com/DigitalSpaceZ/human-learning-loop): AI keeps getting faster. Can you still follow? This one helps you understand, direct and judge what AI makes, while you work on your own project.
- [Ponytail](https://github.com/DietrichGebert/ponytail) ![stars](https://img.shields.io/github/stars/DietrichGebert/ponytail?style=flat&label=stars): makes the AI look for the least work before it writes any code. What doesn't need to be written doesn't get written.
- [promptfoo](https://github.com/promptfoo/promptfoo) ![stars](https://img.shields.io/github/stars/promptfoo/promptfoo?style=flat&label=stars): for comparing prompts, models and agents in bulk, over the long run.

MIT license.
