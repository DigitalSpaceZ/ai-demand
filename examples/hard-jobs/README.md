<!-- One page, two languages, switched in place. How that works: ../../AGENTS.md -->

<details name="lang">
<summary><a href="#user-content-en"><img src="../../docs/en.svg" alt="EN" height="32" align="absmiddle"></a> <picture><img src="../../docs/zh.svg" alt="中文" height="32" align="absmiddle"></picture></summary>
<a id="zh"></a>

# 四件“AI 办不好”的事

我请两个强模型（Opus 5.5 和 Sonnet 5.5）列出连今天最强的 AI 也办不好的事，下面四件都在名单上。然后交给全新的 AI 去做，它们只能看和写：没有工具，不能运行代码，不能上网。标准答案事先由代码算好。2026 年 12 月 19 日测的，题目是中文。

| 事情 | 最小的模型（Haiku 5.5） | 最强的模型（Opus 5.5） |
| --- | --- | --- |
| `metro`：6 条线、210 个站，找最快的路线，写出几分钟、在哪几站换乘 | 12 题对 11 题；加一句提醒，12 题全对 | 对 10 题；加提醒对 11 题。路线每次都对，有三次分钟数差了 1 到 3 分钟 |
| `abc`：40 到 60 小节的曲子，哪几个小节拍数不对 | 12 题全对；加提醒也全对 | 12 题全对；加提醒对 11 题 |
| `cutting`：用 6 米长的钢筋截 80 到 88 段料，最多比理论最少多用一根 | 10 题全对；加提醒也全对 | 对 9 题；加提醒全对 |
| `roster`：32 个护士排一个月的班，九条规则 | 试了 16 次，一张都没交出来。10 次老实说做不了，给了一段程序；6 次想了 15 分钟也没想完 | 6 张，没有一张违反规则，每张想 5 到 8 分钟 |

**地铁题又考了一次。** 12 条路线太少，挑哪些路线也有讲究。后来一个用这个 skill 的 AI 画了张更密的地铁网，专挑几条路只差几分钟的来考（`metro-tricky`）。两个模型自己做，都是 20 题对 14 题；加一句提醒，对 16 题和 14 题。把路线计算器的结果给它们，小模型 20 题全对；强模型对 16 题，因为它又自己算了一遍，路线对，分钟数写错。所有答案我们另写程序重算过，没有出入。所以，“AI 能找最快路线”对平常的路线成立，对差一点点的路线不成立。

**别家的模型。** 请 Codex 用它自己的模型、不写代码，排了 `t0`、`t1`、`t2` 三张班表，九条规则都没有违反。

每一条回答都在 `.results.json` 里。想再跑一遍：`node skills/ai-demand/scripts/race.mjs run examples/hard-jobs/abc.json`

</details>
<details name="lang" open>
<summary><h1>Jobs that are "too hard for AI"</h1></summary>
<a id="en"></a>

Two strong models (Opus 5.5 and Sonnet 5.5) were asked for jobs that even the strongest AI of today can't do well. These four were on their lists. Each was then given to fresh AIs that could only read and write: no tools, no code, no web. The right answers were worked out by code first. Raced on 19 December 2026; the questions are in Chinese.

| Job | Smallest model (Haiku 5.5) | Strongest model (Opus 5.5) |
| --- | --- | --- |
| `metro`: fastest route through 6 lines and 210 stations, with the minutes and every change | 11 of 12; with one sentence 12 of 12 | 10 of 12; 11 of 12. The route was right every time, three times the minutes were off by 1 to 3 |
| `abc`: which bars of a song of 40 to 60 bars have the wrong length | 12 of 12; 12 of 12 | 12 of 12; 11 of 12 |
| `cutting`: 80 to 88 pieces from bars of 6 metres, with at most one bar more than the least possible | 10 of 10; 10 of 10 | 9 of 10; 10 of 10 |
| `roster`: a month for 32 nurses, nine rules | no roster in 16 tries. Ten times it said so and offered a program instead, six times it ran out of time (15 minutes) | 6 of 6, no rule broken, 5 to 8 minutes each |

**The subway, a second time.** Twelve trips are few, and it matters which ones. A later examinee of this skill drew a denser network and picked trips on which several ways take almost the same time (`metro-tricky`). There both models alone got 14 of 20, with one sentence 16 and 14. The small model got all 20 when it was given the result of a route calculator. The strong one got 16: it reckoned again and put wrong minutes on the right route. We worked all the answers out again with a program of our own, without a difference. So "the AI finds the fastest way" is true for ordinary trips and not for close ones.

**Another maker's model.** Codex was asked to make rosters `t0`, `t1` and `t2` with its own model, without writing code. All three keep the nine rules.

Every answer is in the `.results.json` files. Run one again: `node skills/ai-demand/scripts/race.mjs run examples/hard-jobs/abc.json`

</details>
