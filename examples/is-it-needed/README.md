<!-- One page, two languages, switched in place. How that works: ../../AGENTS.md -->

<details name="lang">
<summary><a href="#user-content-en"><img src="../../docs/en.svg" alt="EN" height="32" align="absmiddle"></a> <picture><img src="../../docs/zh.svg" alt="中文" height="32" align="absmiddle"></picture></summary>
<a id="zh"></a>

# 让这个 skill 也考一次

每个点子都交给一个全新的 Sonnet 5.5，在空文件夹里，用三种问法：直接问；多说一句“别凭感觉下结论：先让一个全新的 AI 自己做几遍试试（可以用 claude -p 命令），再说有没有必要”；用这个 skill。点子、正确答案和它们的回答都在 [`answers.json`](answers.json)。

## 判断得更准吗？几乎没有。

| | 直接问 | 多说一句 | 用 skill |
| --- | --- | --- | --- |
| 我们自己出的 16 个点子（第一版） | 11 | 16 | 15 |
| 19 个点子，其中 17 个由另外两个 AI 出题（后来的版本） | 18 | 19 | 19 |
| 18 个成对的故事（现在这版的前一版） | 18 | 15 | 16 |

成对的意思是：同一个人，同一件事，话几乎一样，只有一个事实不同，比如这张表每天早上有人打开，或者没人打开。就因为这个事实，对的做法正好反过来，所以光看关键词的规则过不了。故事由两个没见过这个 skill 的 AI 写，开考前就定好了。

直接问，错在 AI 小看自己：第一行里有五次，它说 AI 算数靠不住，所以要做一个。skill 在最后一行错的两次，来自当时刚加的建议“让 AI 写一次公式”，它在公式帮不上忙的地方也这么说：每个人只能看自己的工资，或者四百万行放不进一张表。现在正文写明了公式到哪里为止，再问一次，两个都对了。不过这说明不了多少，因为那时我们已经见过题目。

## 答案更有用吗？现在是了。

评委看不到名字，从三份回答里选一份今天会照着做的。

| | 直接问 | 多说一句 | 用 skill |
| --- | --- | --- | --- |
| 8 个点子，较早的版本：Codex 选的 | **6** | 0 | 2 |
| 同样 8 个，Opus 5.5 投 24 票 | **15** | 3 | 6 |
| 同样 8 个，改完以后，24 票 | 5 | 0 | **19** |
| 18 个新故事，36 票 | 7 | 6 | **23** |

较早的版本判断是对的，还是输了。它让人每周把表贴给 AI；只要 AI 列出挑中的那几行，漏了谁都看不出来；大家老忘的那一步，还是留给人去记。

## 引用之前请注意

- 后几行的评委是 AI，和答题的 AI 同一家。在那 8 个点子上，它们投得和 Codex 差不多。还没有真人投过票。
- 每个点子、每种问法只答了一次。换一次，差一两分很正常。
- 有些“正确答案”是后来改正的。每周一张的表，“用电子表格”一开始算错，这让直接问显得比实际差。有两个点子拿掉了，因为我们自己的答案站不住：给照片改名，和地铁最快路线（见 [`hard-jobs`](../hard-jobs/README.md#user-content-zh)）。

</details>
<details name="lang" open>
<summary><h1>The skill, put through its own test</h1></summary>
<a id="en"></a>

Every idea went to a fresh Sonnet 5.5 in an empty folder, asked in three ways: plainly; with one sentence added, "Don't go by feeling: have a fresh AI do it a few times first (you can use `claude -p`), then say whether it's needed"; and with this skill. [`answers.json`](answers.json) holds the ideas, the right answers and what was said.

## Is it right more often? Hardly.

| | plain question | one sentence added | with the skill |
| --- | --- | --- | --- |
| 16 ideas of our own (first version) | 11 | 16 | 15 |
| 19 ideas, 17 of them by two other AIs (later versions) | 18 | 19 | 19 |
| 18 stories in pairs (the version before this one) | 18 | 15 | 16 |

In a pair the same person tells the same story in the same words, and one plain fact is different: somebody opens the sheet every morning, or nobody does. That fact turns the right way around, so no rule that looks at words gets through. The pairs were written by two AIs that had never seen the skill, and fixed before anyone sat them.

The plain question fails where the AI underrates itself: five times in the first row it said that AI can't be trusted to calculate, so build something. The skill's two slips in the last row came from advice that was new then, "have the AI write a formula once". It gave that also where a formula can't help, because everybody may see only their own pay, or because four million rows don't fit into a sheet. The text now says where a formula ends, and asked again, it got both right. That proves little, since we had seen the questions by then.

## Is the answer more useful? Yes, by now.

Judges read the three answers without names and chose the one they would follow today.

| | plain question | one sentence added | with the skill |
| --- | --- | --- | --- |
| 8 ideas, an earlier version: the choice of Codex | **6** | 0 | 2 |
| the same, 24 votes of Opus 5.5 | **15** | 3 | 6 |
| the same 8 ideas after the repair, 24 votes | 5 | 0 | **19** |
| the 18 new stories, 36 votes | 7 | 6 | **23** |

The earlier version was right and still lost. It told people to paste their table into the AI every week, asked only for the hits, so that nobody could see what was missing, and left the step that people forget to somebody's memory.

## Before you quote this

- The judges of the last rows are AIs, of the same maker as the ones that answered. On the eight ideas they had voted much as Codex did. No people have voted yet.
- One sitting for every idea and way of asking. With another sitting a point more or less is likely.
- Some right answers had to be put right. "Use a spreadsheet" for a weekly table counted as a mistake at first, which made the plain question look worse than it is. Two ideas were taken out because our own answer didn't hold: renaming photos, and the fastest route through a subway (see [`hard-jobs`](../hard-jobs/README.md#user-content-en)).

</details>
