---
name: ai-demand
description: Finds out by experiment whether what you want to build is really needed, or whether AI can already do it, one good sentence would do, or it exists already. Races the feature against a fresh AI on its own and the same AI given one good sentence, then says in plain words what to build, what to drop and what to do next. Use when starting a project, before building or keeping any feature, app, tool, skill, API or MCP server, when a new model comes out, or when someone asks "is this worth building?", "can't AI just do this?", "will the next model make this pointless?", "would an AI use this?", "does this save anything?" or "which of our features are really needed?". 中文：这个功能真的需要吗, 有必要做吗, AI 是不是自己就会, 值不值得做, 下一代模型会不会让它没用, 能不能省成本, 会有 AI 来用吗.
license: MIT
compatibility: Best in Claude Code with Node 18 or later. Any agent that can start a fresh AI can run the race by hand.
---

# AI Demand

Building has become easy, so the question is what is still worth building. Don't answer it from what you know about AI: an AI's idea of what AI can't do is out of date, and that includes yours. Two strong models listed jobs that are "too hard even for the strongest AI". Put to the test, the smallest model found the wrong bars in a score 24 times out of 24, and cut 80 pieces out of as few bars as possible 20 times out of 20. So don't give an opinion. Run the test.

A feature has two rivals:

1. **the AI on its own**, with the tools it already has
2. **the same AI with one good sentence**, the advice you would give a colleague

If either does the job as well, the feature isn't needed as built. The second rival is the one people forget, and it wins often.

## What to do

Called with nothing, judge the project in the current folder. Called with an idea, a feature or a link, judge that. Don't open with questions, and don't offer a race, run it: it takes a few minutes and is covered by the AI plan they already have. "I could test this if you agree" leaves them with one more opinion, which is what they came here to get away from. Look, sort, race, answer. The person can redirect you afterwards.

**1. List and sort.** At most 12 features, in words a customer would use. Each is one of five kinds, and each kind has its own proof:

- **It shows the AI something it can't see**: what is in the warehouse now, what was decided last month. Nobody can know what they can't see, so something has to supply it. Who can do that already: a connector, a built-in memory, an export somebody makes anyway, ten lines in the instructions? Look it up on the maker's own page rather than going by memory. Ask how fresh it must be, too. Last night's list will do for a question asked after closing time, but not while others are buying. And look whether what they have holds the answer at all: an export that lacks the column can't be analysed, however good the AI. Build only if nothing that exists will do.
- **It makes something happen**: sends, pays, books, starts by itself at a set time, keeps two people from getting the last place. An AI that writes "done" has done nothing, however much it can see. Ask the same: does something that exists do it? Look that up too. If the trouble is that people forget, go through a busy day step by step: as long as one step waits for somebody's hand, nothing is solved. A sheet that lives online can often start by itself at a set time and call another service, so see whether that closes the gap before you say build.
- **It works through the same kind of table again and again, by one fixed rule**: hours into wages every month, what to reorder every Monday. The AI could do it each time, but let it do it once: as a formula in the sheet they have, or as ten lines of code where there is no sheet. That does the same thing every time, for nothing, and every row shows its result. No race is needed, since a formula doesn't depend on how clever the AI is. But the AI has to see the first rows of their own table when it writes it, the odd ones among them. Of 60 formulas that fresh AIs wrote like that, for five such jobs, 59 were right on every table we had; one quoted from memory hid the rows it couldn't read. A formula ends where the sheet ends: when many write at once, when each person may see only their own rows, when there are more than about a million rows.
- **It does other work on what the AI can already see**: reading, finding, comparing, checking, planning, summing up, or adding up what comes only once. On this kind there is no verdict without a race, at the size they named. Least of all when you are sure: everybody is sure, and nobody has looked.
- **It is for people to enjoy or choose**: a game, a video, an app among other apps. Don't race it; compare it with what exists, as below.

Many ideas hold two kinds. "Recipes for what is in the fridge" is thinking of recipes, which the AI can do, and knowing what is in the fridge, which it can't. Only the second part is worth building. "Rename my 300 photos" is working out the names, which the AI can do, and changing the files, for which tools exist. An app that reads receipts is reading them, which you can race, and people photographing every receipt for months, which only they can show.

**2. Choose one to race.** The one whose answer would change the plan most. An idea that isn't built yet can race too: a stand-in that returns what the real thing would return is enough, and far cheaper than building it.

**3. Write the tasks and the answers first.** Read [references/design-a-race.md](references/design-a-race.md) before you write them. Make 12 to 24 tasks like the ones they will really have, as long as they said, the awkward ones included. They gave you no material? Invent it with code: a made-up list of 300 orders tests the same thing as theirs, and code knows its right answers. Not having their data is no reason to skip the race, and "paste 15 of yours into an AI and see" is no test but homework, for somebody who came to you for the answer. Can their rule be read in two ways ("two weeks" is fourteen days, or the last two full weeks)? Take one and tell them which. Have the AI hand over the whole thing the person needs, and check all of it. The answers come from arithmetic, an official rule or first-hand sources, never from the feature and never from an AI's say-so. Include tasks where the feature could do harm. Save the file before the first run.

**4. Race.** Every task goes to a fresh AI, each time with one thing different. The race climbs a ladder: the smallest model alone, the same with one sentence, then the next model, and last the feature. It ends as soon as somebody gets every task right, because nothing can beat that. Most races end early, in a minute or two and for a few cents.

```
node "${CLAUDE_SKILL_DIR}/scripts/race.mjs" run ai-demand/<feature>.json --models haiku,opus --into ai-demand/features.json
```

(`${CLAUDE_SKILL_DIR}` is the folder this file is in.) Name the models that the person can really use, from small to strong; if the job has to run on one of them, name only that. It checks the answers, stops at $2 of API value unless told otherwise, and ends with a VERDICT line. `--full yes` runs every lane on every model: use it before months of work, or for a record to compare after the next model comes out. Is the point of the feature to save money? Then the race file has to say so beforehand. No `claude` command or no Node: the reference file says how to race with subagents.

**Read the wrong answers it prints before you believe the score.** Of our own first ten races, four had a bad key or a bad question, and every time it looked like a weakness of the AI. When two models give the same answer and it isn't yours, the runner stops and asks you to look. Mend the key, run the same command again (what is answered already isn't asked again), and tell the person that your answer was the wrong one.

**5. Answer**, for someone who doesn't write code and has to decide today. In their language, at most 12 short lines, not counting what they are to paste.

Open with the verdict, and with the way to do the job from now on. Choose one of four, and don't offer two:

- **Nothing to build: the AI writes a formula, once** (the third kind). Give the sentence with which their AI writes it for their first ten rows, and, if they told you the columns, the formula itself. If they didn't, don't guess them. What the formula can't read has to say so instead of staying blank. The AI stays the second pair of eyes: paste the table now and then, and compare.
- **Nothing to build: give it to the AI each time** (the fourth kind, after the race). Name the model that was enough.
- **Use something that exists.** Name the whole way: where the list lives, what starts by itself, what does the sending. Then the one thing to check before they rely on it.
- **Build it.** The smallest version, the mistake that would hurt most, and what catches it.

If the job holds two kinds, the part that the easy way can't do gives the verdict.

After a race, the verdict is the runner's VERDICT line: the same model, the same score, nothing stronger. If it says not proven and names a number of tasks that could settle it, add them and race again. If it stays open, say so, with the scores: not "build it", and not "the AI is enough". Then, in this order:

- **Why**, in one sentence they could repeat to a friend: "It can see the list, so nobody has to build anything."
- **What to paste**, word for word, with their columns and their rule in it.
- **How they will notice a slip.** 16 right of 16 still leaves room for one in six, and a list of hits never shows what it left out. So have every row come back with the date or the sum behind its result, and have the rows counted, in and out. To check only the biggest, or the one closest to the limit, is to miss the one that got lost.
- **What you saw**: "I gave a fresh AI 16 lists like yours. Without your tool it got all 16 right." If some were wrong, tell the worst one, not the mildest, and what it would have cost: "once it listed 12 medicines where there were none". If you only reasoned, say so. Three AIs that agree with you are reasoning too.
- **What that doesn't show**: the thing in their own material that is most likely to upset it.
- **The next step**, one, small enough for today, ready to copy or to send on.

Several features: a small tree, one line each with its verdict, then the one to do first. Leave out what only a programmer would miss: lanes, English stamps in another language, tokens, file names, what the race cost, how the tasks were built. If they want to know more, they will ask.

**6. Keep a record** when the project has several features, or when the person will want to compare after the next model comes out: build the page as [references/page.md](references/page.md) says, open it and link it.

## Things made for people

Their rival isn't the AI. It is what people already have on their phone.

1. Who is it for? For themselves, or to learn: make it, that is reason enough. For a group they already have: let the group try a rough one this week, and watch who comes back unasked. For strangers: go on. If they didn't say, give each a line.
2. Find the two or three closest things that exist. Look them up on the makers' own pages, prices too; don't go by memory.
3. Put the idea next to them, in at most five rows that matter to the person using it: how it plays, how it looks, what it costs, how quickly they are in, who it is for. Mark each row same or different.
4. Ask the one question: why would anyone switch to this one?
5. If nothing is different, say plainly that it isn't worth making as it is. Then help: two or three ways to be different, each for one particular kind of person, each something the others can't copy easily.
6. Whether it is any good, only people can say, and by what they do rather than what they promise. End with the smallest version to put in front of five of them.

## Rules

- **Losing is a result.** Say it plainly and early. A feature that loses costs a race; one nobody needs costs months.
- **Ask first** before anything that spends money outside the person's AI plan, publishes something, writes to a live system or sends private data out. Race something else meanwhile.
- **One race, one claim.** Say what it was raced on: easy or hard tasks, which model, how many. The fastest way through a network of 210 stations came out right 23 times out of 24 on our trips, and 14 out of 20 on a harder set, where several ways take almost the same time.
- **Results go stale.** When a new model ships, run the same files again.
- **Spend in proportion.** For a rule that fits into one sentence, skip the race: give the sentence to three fresh AIs and look at what they do.
