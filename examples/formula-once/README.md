<!-- One page, two languages, switched in place. How that works: ../../AGENTS.md -->

<details name="lang">
<summary><a href="#user-content-en"><img src="../../docs/en.svg" alt="EN" height="32" align="absmiddle"></a> <picture><img src="../../docs/zh.svg" alt="中文" height="32" align="absmiddle"></picture></summary>
<a id="zh"></a>

# 每周都做，还是只做一次？

五件事，表每次都差不多，规则从来不变：90 天内到期的药，图书逾期费，两周没来健身房的会员，租客欠的房租，超载的电路。一共编了 76 张表，标准答案由程序算好。2026 年 12 月 19 日测。

| | 最小的模型（Haiku 5.5） | 最强的模型（Opus 5.5） |
| --- | --- | --- |
| 每张表都让 AI 自己做一遍 | 76 张对 71 张 | 76 张全对 |
| 让 AI 看一眼前几行，写一次公式，剩下的表交给公式 | 写了 30 次，29 次在所有表上都对 | 30 次全对 |

错的那一次，公式让前台给 35 个会员里的 32 个打电话，一眼就能看出来。AI 自己做时最糟的错反而安静得多：该催 7,950 元房租，它写成了 10,600 元。

写公式的时候，要让 AI 看到表的前几行。AI 凭记忆给的公式 `=IF(C2-TODAY()<=90, …)`，16 张药品表只对了 6 张。表里有的日期写成 `12/2026` 或 `2027.03.21`，其中两张表里，该处理的药被报错的格子盖住了，筛选时看不到。

- `tables.json`：表、题目、标准答案，还有 AI 自己做的成绩
- `formulas.json`：60 次写出来的公式
- `node mark.mjs`：把每个公式在每张表上重新算一遍
- `calculator.mjs`：算公式用的小程序，我们自己写的，按 Excel 的规则，只覆盖这些公式用到的部分。没有和真的 Excel 对过。

</details>
<details name="lang" open>
<summary><h1>Every week, or once?</h1></summary>
<a id="en"></a>

Five jobs in which the same kind of table comes back and the rule never changes: medicines that run out within 90 days, library fines, gym members who haven't come for two weeks, rent that is owed, circuits that are overloaded. 76 made-up tables; the right answers were worked out by code. Raced on 19 December 2026; the tables are in Chinese.

| | Smallest model (Haiku 5.5) | Strongest model (Opus 5.5) |
| --- | --- | --- |
| The AI works through every table by itself | 71 of 76 tables right | 76 of 76 |
| The AI sees the first rows once and writes formulas, which then do all the tables | 29 of 30 formulas right on every table | 30 of 30 |

The formula that failed wanted to ring 32 of 35 gym members. Nobody would overlook that. The worst mistake of the AI working by itself was quieter: 10,600 of rent asked for where 7,950 was due.

A formula has to be written with the first rows of the table in view. One that an AI quoted from memory, `=IF(C2-TODAY()<=90, …)`, was right on 6 of the 16 medicine tables. In these tables some dates are written `12/2026` or `2027.03.21`, and in two of them a medicine that was due disappeared behind an error in its cell.

- `tables.json`: the tables, the question and the right answers, and how the AI did by itself
- `formulas.json`: the 60 formulas
- `node mark.mjs` fills every formula down on every table again
- `calculator.mjs` works the formulas out. It is a small one of our own that follows Excel's rules as far as these formulas need them. It was not compared with Excel itself.

</details>
