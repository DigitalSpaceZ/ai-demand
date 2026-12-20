# Designing a fair race

A race is only as good as its tasks and its answers. Ten minutes here decide whether the result means anything.

The runner climbs a ladder: the smallest model alone, the same model with one sentence, then the next model in the same way, and last the feature. The first rival that gets every task right ends it, because nothing can beat that. If nobody is flawless but a rival is good enough with fewer than six slips, the feature doesn't run either, since nothing could be shown to beat it. So write all three lanes, but expect the later ones to run only when something is left to win.

## The file

```json
{
  "feature": "time-rule",
  "models": ["haiku", "opus"],
  "ask": "Does this page show that the statement is true?\n\nSTATEMENT\n{{statement}}\n\nPAGE\nPublished: {{published}}\n{{text}}",
  "form": "End with one line of JSON: {\"shows\": true or false}",
  "answer": "shows",
  "lanes": {
    "alone": {},
    "sentence": { "add": "Before you answer, compare the page's publishing time with the time of the event." },
    "feature": { "add": "TIME CHECK (worked out by code): {{check}}" }
  },
  "tasks": [
    { "id": "rate-early", "key": false, "statement": "…", "published": "…", "text": "…", "check": "…" }
  ]
}
```

- `models`, from small to strong, are the ones that the person can really use: the first that does the job without the feature settles it. If the job has to run on one model, name only that one, or a stronger one will answer for it.
- `enough` is the share of tasks that has to come out right before anybody is told to rely on it: 0.9 unless you say otherwise. Set it before the race, to 1 where a single slip is too many. `"goal": "cheaper"` is for a feature whose point is to save tokens. Then every lane runs, and it takes 29 tasks without a slip.
- `ask` is what every lane gets. `{{name}}` is filled from the task. `form` asks for JSON and always comes last, behind a lane's own words, so that no lane forgets it; name the field to check in `answer`.
- `key` is the right answer. Have the question name the form ("the number alone"), so that a right answer in other clothes isn't marked wrong.

  | Key | Right when |
  | --- | --- |
  | `true`, `"Friday"`, `12816.46` | the same value; units and thousands separators don't matter, a minus or a "million" does |
  | `["A12", "B7"]` | the same items in any order, none missing, none too many, none twice |
  | `{ "inOrder": ["cup", "lamp", "rug"] }` | the same items in this order |
  | `{ "fields": { "Ann": 20, "Bo": -5.5, "Cy": -14.5 } }` | every part is right and there is no other; add `"more": true` if others don't matter. A part can be any key from this table |
  | `[{ "fields": { "batch": "A", "left": 3 } }, …]` | a table: every row is there once, with the right values |
  | `{ "anyOf": ["…", "…"] }` | one of the forms an official rule allows |
  | `{ "match": ["83", "\\bANT\\b"], "not": ["Nasdaq: ANTH"] }` | the text holds these patterns and not those; the last resort |

- Where many answers are right (a roster, a route, a cutting plan, working code), let a small program mark them instead of a key: `"check": "mark.mjs"` beside the race file, with `export default (answer, task) => true` or what is wrong with it. Have the program solve a few tasks itself, so that you know they can be solved.
- `try` tests the marking before any AI is asked. Patterns and programs won't start without it, and each kind of pattern needs a try of its own: `"try": { "t1": { "right": ["…"], "wrong": ["…", "…"] } }`. Take a right answer and spoil it the way it would go wrong in life: one line left out, two people's amounts swapped, the second change missed, a sentence after the closing words. Each of these must be refused.
- A lane can add words (`add`), built-in tools (`tools`), connectors (`mcp`) with the tools it may use (`allow`), or its own `system` text. Top-level `tools` go to every lane.

A command-line tool. The AI runs it itself, so the runner can count whether it does. `{{here}}` is the folder of the race file:

```json
"lanes": {
  "alone": { "tools": ["Bash"], "allow": ["Bash(date *)"] },
  "sentence": { "tools": ["Bash"], "allow": ["Bash(date *)"], "add": "…" },
  "feature": { "tools": ["Bash"], "allow": ["Bash(node {{here}}/../timecheck.mjs *)"], "add": "There is a small tool here: node {{here}}/../timecheck.mjs <event time> <page time>" }
}
```

Saying once that a tool exists, in the words of its own README, is offering it. "Use it" is ordering it. If running it is too slow, paste what it would print into the lane instead: that is the feature at its very best, and if even that doesn't win, nothing will.

A connector (MCP):

```json
"tools": ["WebSearch"],
"lanes": {
  "alone": {},
  "sentence": { "add": "Trust the issuer's own page over anyone who reports on it." },
  "feature": { "mcp": { "library": { "type": "http", "url": "https://example.com/mcp" } }, "allow": ["mcp__library__find", "mcp__library__read"] }
}
```

A tool for people. Its rival is the user's own AI. Take what its users come to do as the tasks, and give the feature lane what the tool really returned for each one:

```json
"feature": { "add": "What the tool returned: {{output}}" }
```

## Nine rules

1. **The feature lane gets everything the others have, plus the feature.** Take nothing away from the rivals. An AI that calls your tool would also have web search and a shell.
2. **Offer it, don't order it.** The runner counts how often the AI picked the feature up unasked. If it never does, run a second file whose feature lane tells it to ("look in the library first"), to see whether the feature would help if it were used. Report both.
3. **Write the one sentence as well as you can.** It is the strongest rival. Think of what you would tell a bright colleague who keeps making this mistake.
4. **Check what the person ends up with.** All of it, in the form in which it reaches them. Which item comes 23rd is a spot check; the sorted list is the job. We once asked for 24 letters that close with a fixed line. All 24 held the words, 17 had them as the last line, 2 of those without a full stop added. Which of the three counts depends on what the letter is for, so decide that first. And if a tool would hand its result straight to the person, look at that too, not only at what the AI makes of it.
5. **Answers before runs, from outside.** First-hand documents, arithmetic, a known outcome. Where an official rule allows several forms, look it up and accept them all. Not the feature's own output, and not an AI's reading of the results afterwards: whoever marks the papers must not know whose paper it is.
6. **Include tasks where the feature could hurt.** A stored answer that has gone out of date. A false alarm. A case it wasn't made for. Half of the tasks should have the opposite right answer, so that always saying "no" scores half.
7. **Don't give the trick away.** The question must read like a normal request. "Does this page show the statement is true?" is fair. "Is the date on this page a problem?" is the one sentence, smuggled into every lane.
8. **Both answers must feel natural.** A question can push the AI one way: asked whether a single page "establishes" a statement, a careful model says no to everything, and scores half without looking. The runner plays the first lane first and stops if every answer is the same. Then reword and start again.
9. **Enough tasks, at their real size.** The stamp needs at least 6 tasks that went one way and none the other. To show that something cheaper is just as good takes 29 without a slip. And a clean score hides more than one thinks: 12 right of 12 still leaves room for 22 wrong in a hundred, 24 of 24 for 12. The VERDICT line says how much. Pass it on.

## Three races, and what each taught

**A rule in code against a sentence.** A fact-checking product had a rule: a page written before an event can't show that the event happened. 24 pages, 12 of them too early, three models, run twice with the same outcome. Alone, Haiku 5.5 and Sonnet 5.5 caught 4 to 6 of the 12 early pages; Opus 5.5 caught all of them. With one sentence, all three caught all of them, exactly as many as with the code. The files are in the repository, under `examples/time-rule`. *Lesson: without the second lane this would have looked like a triumph.*

**A library of checked answers against plain web search.** Ten questions the library held answers to. The AI alone: 10 of 10. With the library in reach: 10 of 10, and it never opened it. Told to look there first: it looked every time, then searched the web anyway in 9 of 10, for twice the tokens. One stored price had gone out of date. *Lesson: an AI re-checks what others say they have checked. Being right is not enough to be called.*

**Racing the repair before making it.** The library's search had missed half of those questions because of a bug. Instead of fixing the product, a local stand-in with a working search raced in its place. The AI now found every answer, and still opened it only 2 times in 10. *Lesson: a stand-in of fifty lines answered it before anyone touched the product.*

## Without Node or the claude command

Use subagents: one fresh subagent per lane, all tasks of that lane in one message, in the same order, "answer each on its own, as JSON". Give no lane a hint that others exist. Check the answers with code where you can. Then write the `runs` strings yourself. Tell the reader in `limits` that one AI saw all tasks of a lane together, since it may notice what they have in common.

## Keep the measurement clean

- **Connectors cost tokens.** With every connector of one account switched on, a one-word answer from Haiku 5.5 was measured at 447,815 tokens. Started the way this runner does it, with no connectors, no settings and no memory, the same answer took 702. So what you count is the feature.
- **Same model in every lane.** A stronger model in the feature lane proves the model.
- **Wrong isn't the only way to fail.** The runner counts wrong answers, honest "I don't know"s and answers that never came apart, and asks once more when there was none. An answer that never came counts as a failure, since whoever needed it hasn't got it; only a task that wasn't asked, because the limit was reached or the service was down, is left out. Tell the person which it was: an AI that says it doesn't know can be trusted with the next question, one that makes up a number can't.
- **Keep every answer.** The runner writes them to `<race>.results.json`. Read the wrong ones: they tell you more than the score, and now and then it is the key that is wrong. If so, mend it, say so, and run the same command again: only what has changed is asked again.
