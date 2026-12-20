# The page

Make it when a project has several features, or when the person wants a record that can be compared after the next model comes out. For one small idea the answer in the chat is enough.

```
node "<this skill's folder>/scripts/race.mjs" page ai-demand/features.json
```

Without Node: copy `assets/page.html` to `ai-demand/index.html` and replace what is inside `<script type="application/json" id="data">` with the data, writing each `<` as `<`.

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

`for` is `ai` for anything that does a job an AI could do, and `people` for things to enjoy or choose. The runner adds `race.runs`. If you raced by hand, write them yourself, small model first, one character per task in the order of the tasks: `1` right, `0` wrong, `x` asked and no answer came, `-` not asked. If the race file set a `goal` or an `enough`, put it into `race` as well.

```json
"runs": [{ "model": "Haiku 5.5", "alone": "110010110101", "sentence": "111111111111", "feature": "111111111111",
  "tokens": { "alone": 1168, "sentence": 1305, "feature": 1123 }, "seconds": { "alone": 3.6, "sentence": 3.8, "feature": 2.9 },
  "offered": { "times": 12, "used": 0 } }]
```

`sentence` and `feature` are missing when the race ended before their turn. `offered` counts how often the AI picked the feature up when it lay within reach and nobody mentioned it. `unsure`, for example `{ "alone": 12 }`, counts how often a lane said honestly that it didn't know.

## The stamps

Code works them out from the right and wrong answers. Never write a stamp yourself, and never talk one up.

| Stamp | When |
| --- | --- |
| NEEDED | beats both rivals by more than luck explains, and gets nine in ten right. Where the goal was to save: at least 30% fewer tokens and shown to be as good, which takes 29 tasks without a slip |
| ONE SENTENCE WILL DO | with the sentence the AI gets everything right, or at least nine in ten with fewer than six slips, so that nothing can be shown to beat it. Ship the sentence |
| THE AI DOES IT | the same without the sentence |
| GETS IN THE WAY | the AI does worse with it |
| NOT PROVEN | not raced, a rival is missing, too few answers, too close to call, or better but still not good enough |
| ASK PEOPLE | something to enjoy or choose; only people can judge it |

With several models, the stamp is that of the one that does the job best without the feature, the smaller one if they are level, and it names the model. If none does, the model that needs the feature most decides. Nine in ten is the default; `enough` in the race file changes it.

When a new model ships, run the same race files again. The page keeps each earlier stamp and shows what changed. That record is worth more than any single verdict.
