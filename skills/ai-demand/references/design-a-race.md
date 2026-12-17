# Designing a fair race

A race is only as good as its tasks and its answers. Ten minutes here decide whether the result means anything.

## The file

```json
{
  "feature": "time-rule",
  "models": ["haiku", "opus"],
  "ask": "Does this page show that the statement is true? Answer with JSON only: {\"shows\": true or false}\n\nSTATEMENT\n{{statement}}\n\nPAGE\nPublished: {{published}}\n{{text}}",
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

- `ask` is what every lane gets. `{{name}}` is filled from the task. Ask for JSON, and name the field to check in `answer`.
- `key` is the right answer: `true`, a number, a word, or patterns for free text: `{ "match": ["83", "\\bANT\\b"], "not": ["Nasdaq: ANTH"] }`.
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

## Eight rules

1. **The feature lane gets everything the others have, plus the feature.** Take nothing away from the rivals. An AI that calls your tool would also have web search and a shell.
2. **Offer it, don't order it.** The runner counts how often the AI picked the feature up unasked. If it never does, run a second file whose feature lane tells it to ("look in the library first"), to see whether the feature would help if it were used. Report both.
3. **Write the one sentence as well as you can.** It is the strongest rival. Think of what you would tell a bright colleague who keeps making this mistake.
4. **Answers before runs, from outside.** First-hand documents, arithmetic, a known outcome. Not the feature's own output, and not an AI's reading of the results afterwards: whoever marks the papers must not know whose paper it is.
5. **Include tasks where the feature could hurt.** A stored answer that has gone out of date. A false alarm. A case it wasn't made for. Half of the tasks should have the opposite right answer, so that always saying "no" scores half.
6. **Don't give the trick away.** The question must read like a normal request. "Does this page show the statement is true?" is fair. "Is the date on this page a problem?" is the one sentence, smuggled into every lane.
7. **Both answers must feel natural.** A question can push the AI one way: asked whether a single page "establishes" a statement, a careful model says no to everything, and scores half without looking. The runner plays the first lane first and stops if every answer is the same. Then reword and start again.
8. **Enough tasks.** The stamp needs at least 6 tasks that went one way and none the other. With 10 tasks and no difference, a real gap of up to about 30 points can still be hiding: say so.

## Three races, and what each taught

**A rule in code against a sentence.** A fact-checking product had a rule: a page written before an event can't show that the event happened. 24 pages, 12 of them too early, three models, run twice with the same outcome. Alone, Haiku 5.5 and Sonnet 5.5 caught 4 to 6 of the 12 early pages; Opus 5.5 caught all of them. With one sentence, all three caught all of them, exactly as many as with the code. The files are in the repository, under `examples/time-rule`. *Lesson: without the second lane this would have looked like a triumph.*

**A library of checked answers against plain web search.** Ten questions the library held answers to. The AI alone: 10 of 10. With the library in reach: 10 of 10, and it never opened it. Told to look there first: it looked every time, then searched the web anyway in 9 of 10, for twice the tokens. One stored price had gone out of date. *Lesson: an AI re-checks what others say they have checked. Being right is not enough to be called.*

**Racing the repair before making it.** The library's search had missed half of those questions because of a bug. Instead of fixing the product, a local stand-in with a working search raced in its place. The AI now found every answer, and still opened it only 2 times in 10. *Lesson: a stand-in of fifty lines answered it before anyone touched the product.*

## Without Node or the claude command

Use subagents: one fresh subagent per lane, all tasks of that lane in one message, in the same order, "answer each on its own, as JSON". Give no lane a hint that others exist. Check the answers with code where you can. Then write the `runs` strings yourself. Tell the reader in `limits` that one AI saw all tasks of a lane together, since it may notice what they have in common.

## Keep the measurement clean

- **Connectors cost tokens.** With every connector of one account switched on, a one-word answer from Haiku 5.5 was measured at 447,815 tokens. Started the way this runner does it, with no connectors, no settings and no memory, the same answer took 702. So what you count is the feature.
- **Same model in every lane.** A stronger model in the feature lane proves the model.
- **Keep every answer.** The runner writes them to `<race>.results.json`. Read the wrong ones: they tell you more than the score, and now and then it is the key that is wrong. If so, fix it, say so, and run all lanes again.
