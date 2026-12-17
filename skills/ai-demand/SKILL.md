---
name: ai-demand
description: Finds out by experiment whether what you are building is really needed, or whether AI can already do it. Races the feature against two rivals, a fresh AI on its own and the same AI given one good sentence, then opens a page where code, not the AI, stamps the result. Use when starting a project, before building or keeping any feature, app, tool, skill, API or MCP server, when a new model comes out, or when someone asks "is this worth building?", "can't AI just do this?", "will the next model make this pointless?", "would an AI use this?", "does this save anything?" or "which of our features are really needed?". 中文：这个功能真的需要吗, AI 是不是自己就会, 值不值得做, 下一代模型会不会让它没用, 能不能省成本, 会有 AI 来用吗.
license: MIT
compatibility: Best in Claude Code with Node 18 or later. Any agent that can start a fresh AI can run the race by hand.
---

# AI Demand

Building has become easy, so the question is what is still worth building. Nobody can tell by thinking. Sixty fresh AIs were asked about two real features, with "needed", "not needed" and "can't tell without a test" to choose from. All sixty chose the last. So don't give an opinion. Run the test.

A feature has two rivals:

1. **the AI on its own**, with the tools it already has
2. **the same AI with one good sentence**, the advice you would give a colleague

If either does as well for about the same cost, the feature isn't needed as built. The second rival is the one people forget, and it wins often.

## What to do

Called with nothing, judge the project in the current folder. Called with an idea, a feature or a link, judge that. Don't open with questions: look, choose, race, show the page. The person can redirect you afterwards.

**1. List the features.** At most 12, in words a customer would use. Mark each `ai` or `people`. `ai`: it does a job that an AI could also do, whether an agent calls it or a person uses it, since that person could ask their own AI instead. `people`: the experience is the point, like a game, a video or a personal site. Only people can judge those, so leave them alone.

**2. Choose one to race.** The one whose answer would change the plan most, and that can be raced for free. An idea that isn't built yet can race too: a stand-in that returns what the real thing would return is enough, and far cheaper than building it.

**3. Write the tasks and the answers first.** Read [references/design-a-race.md](references/design-a-race.md) before you write them. In short: 12 to 24 real tasks; answers from first-hand sources or arithmetic, never from the feature and never from an AI's say-so; some tasks where the feature could do harm. Save the file before the first run and don't touch the answers after it.

**4. Race.** Every task goes to a fresh AI in every lane: same model, same words, one thing different.

```
node "<this skill's folder>/scripts/race.mjs" run ai-demand/<feature>.json --models haiku,opus --into ai-demand/features.json
```

It checks the answers, counts tokens and seconds, stops at $2 of API value unless told otherwise, and says which stamp the result earns. Run the model the feature's callers use, plus the strongest one: if the strongest already does it alone, the others will follow. No `claude` command or no Node: the reference file says how to race with subagents.

**5. Build the page and open it.**

```
node "<this skill's folder>/scripts/race.mjs" page ai-demand/features.json
```

Without Node: copy `assets/page.html` to `ai-demand/index.html` and replace what is inside `<script type="application/json" id="data">` with the data, writing each `<` as `<`.

**6. Say it in four lines**, in the person's language, without a table: the stamp and the numbers; what surprised you; what the race doesn't show; the one thing to do next. The page has the rest.

## The data

`ai-demand/features.json`, texts in the person's language:

```json
{
  "lang": "en", "project": "Name", "date": "2026-12-16", "lead": "One sentence the reader should leave with.",
  "features": [
    { "id": "time-rule", "name": "Time rule", "in": "Product, if there are several", "what": "What a caller gets, one line", "for": "ai",
      "next": "The cheapest test that would settle it", "needs": "only if that test costs money, publishes something or touches production",
      "race": { "task": "How it was raced, one line", "key": "Where the answers came from", "limits": "What this race doesn't show" },
      "do": "What follows from the stamp, one line" }
  ]
}
```

The runner adds `race.runs`. If you raced by hand, write them yourself, one character per task in the order of the tasks: `1` right, `0` wrong, `-` couldn't be judged.

```json
"runs": [{ "model": "Haiku 5.5", "alone": "110010110101", "sentence": "111111111111", "feature": "111111111111",
  "tokens": { "alone": 1168, "sentence": 1305, "feature": 1123 }, "seconds": { "alone": 3.6, "sentence": 3.8, "feature": 2.9 },
  "offered": { "times": 12, "used": 0 } }]
```

`offered` counts how often the AI picked the feature up when it lay within reach and nobody mentioned it.

## The stamps

Code works them out from the right and wrong answers. Never write a stamp yourself, on the page or in the chat, and never talk one up.

| Stamp | When |
| --- | --- |
| NEEDED | beats both rivals: more right than luck explains, or as good for at least 30% fewer tokens |
| ONE SENTENCE WILL DO | beats the AI alone, but the sentence does as well. Ship the sentence |
| THE AI DOES IT | no better than the AI alone |
| GETS IN THE WAY | the AI does worse with it |
| NOT PROVEN | not raced, a rival is missing, or too close to call |
| ASK PEOPLE | the experience is the point; only people can judge it |

## Rules

- **Losing is a result.** Say it plainly and early. A feature that loses costs a race; one nobody needs costs months.
- **Ask first** before a race that spends real money, publishes anything, writes to a live system or sends private data out. Put it under `needs` and race something else meanwhile.
- **One race, one claim.** Say what it was raced on: easy or hard tasks, which model, how many. "The AI does it" on easy tasks says nothing about hard ones.
- **Results go stale.** When a new model ships, run the same files again. The page keeps each earlier stamp and shows what changed. That record is worth more than any single verdict.
- **Spend in proportion.** A race takes three to six minutes and about $1 of API value, some twenty times what an opinion costs. That is cheap before building something that will cost a hundred, and silly for a ten-line change. There, say so and just try the sentence.
