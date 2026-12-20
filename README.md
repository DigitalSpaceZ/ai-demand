<!-- One page, two languages, switched in place. How that works, and how to change it: AGENTS.md -->

# <picture><img src="docs/key.svg" alt="" height="38" align="absmiddle"></picture> AI Demand

<details name="lang">
<summary><a href="#user-content-en"><img src="docs/en.svg" alt="EN" height="32" align="absmiddle"></a> <picture><img src="docs/zh.svg" alt="中文" height="32" align="absmiddle"></picture></summary>
<a id="zh"></a>

### 你正在做的东西，真的需要做吗？会不会 AI 自己就会？

现在用 AI 做东西太容易了。一个想法，一个下午，就又多了一个工具。难的是知道哪些值得做。

AI Demand 是给 Claude Code、Codex、Cursor 这类 AI 工具装的一个扩展（skill）。动手之前，先把想法告诉它。它让一个全新的 AI 试着做一遍，再告诉你：值得做，一句话就够，还是别做了。

https://github.com/user-attachments/assets/99db75e1-e0a9-4b0d-8ee1-e05e59c62e5d

<sub>40 秒看完。播放时默认没有声音，点小喇叭打开。片子里的会议是虚构的，这一页上的数字都是实测。</sub>

## 拿你自己的想法试试

**1. 装上它。** 在 Claude Code 里输入（要 2.1.275 以上，`claude --version` 能查到你的版本）：

```
/plugin install ai-demand --marketplace DigitalSpaceZ/ai-demand
```

在 Codex、Cursor、OpenCode 和[其他几十种 AI 工具](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)里，用这一行：

```
npx skills add DigitalSpaceZ/ai-demand
```

**2. 说你想做什么。** 大白话就行：给谁用，多久用一次，量有多大，出了错会怎样。

```
/ai-demand 我想做一个换算时区的小工具，
让我们在上海、柏林、纽约的同事都能看明白：
这场会在自己那边是几点。值得做吗？
```

**3. 看它怎么答。** 上面这个问题，它 57 秒就答完了（节选，[完整回答和 24 道题](examples/first-question/README.md#user-content-zh)）：

> **不值得做。** 直接让 AI 换算就够了，不用再做工具。
>
> **我做了什么：** 我编了 24 场会议，日期都选在容易算错的地方：[…] 再让最小的模型 Haiku 5.5 在没有任何提示的情况下做。24 场全对 […]
>
> **这个结果不能证明什么：** […] 我只测了上海、柏林、纽约这三个城市和 2026–2027 年的日期。[…]
>
> **怎么发现算错：** […] 夏令时切换前后一周的会议尤其要多看一眼。

以后照着用的那段话，它也会一起给你。手上没有新想法？在已有的项目里只输入 `/ai-demand`，它会挑最值得测的那个功能先测。

它用的是你现有的 AI 套餐，不另外收钱，也什么都不会发给我。[整个 skill](skills/ai-demand) 就几个文件，随时可以打开看。

## 它会怎么回答

| 你想做的 | 它的回答 | 因为 |
| --- | --- | --- |
| 检查乐谱，找出拍数不对的小节 | **AI 自己会**，别做了 | 最小的模型，12 首全部找对 |
| 给核查新闻的 AI 加一道日期检查：网页是不是比事情还早 | **一句话就够** | AI 自己，24 题对 16 题；加一句提醒，全对；用上写好的代码，也是全对 |
| 面馆每周看一次：哪些菜和肉比上周贵了一成以上 | **让 AI 写一次公式** | 五种这样的表，60 条公式有 59 条在所有表上都对，以后不花钱 |
| 宠物医院每天给主人发疫苗提醒 | **先用现成的** | AI 写“已发送”，其实什么也没发。短信平台多半自己就能定时发 |
| 会员问自己还剩多少积分 | **做**，做个小的 | 数字在你自己的系统里，AI 看不到，现成的软件也接不上 |

（[这些点子和它的回答](examples/is-it-needed/README.md#user-content-zh)，[乐谱那几场](examples/hard-jobs/README.md#user-content-zh)，[表和公式](examples/formula-once/README.md#user-content-zh)）

## 我先拿自己的功能开刀

我写过一段代码，帮 AI 核查新闻：网页要是发布得比事情还早，就不能拿它证明事情发生了。24 道题，Haiku 5.5 自己做，答对 16 道；加上这段代码，24 道全对。多对了 8 道，一道没少，纯属碰巧的可能不到 1%。

我以为可以上线了。然后我把代码拿掉，只留下一句话：

> 回答之前，先比较网页的发布时间和事情发生的时间。

还是 24 道全对。

![三条跑道的比赛动画。AI 自己答对 16 题，只加一句话答对 24 题，用上代码也是 24 题。最后盖章：一句话就够。](docs/race.zh-CN.gif)

整段代码做的事，一句话就能顶替。要是没测中间那条跑道，我会以为全是代码的功劳。

换成更强的 Opus 5.5，连这句话都不用，自己就全对。

## 动手之前，我先问三件事

以前做产品，问的是人需不需要。现在还得多问一句：有了 AI，它还需不需要？所以每开一个新项目、每加一个新功能，我都想先弄清楚：

- **这个功能真的需要吗？** 如果现在的 AI 已经能做到，或者下一代 AI 就能做到，我为什么还要做这套系统？
- **AI 会来用它吗？** 以后越来越多的事是 AI 在替人做。它们会用我做的东西，还是绕过去自己做？
- **它到底省了什么？** 钱，时间，还是少犯几个错？

## 直接问 AI 不就行了？

很多时候，行。可是 AI 会小看自己。我请两个强模型列出“连最强的 AI 也办不好的事”，再把这些事交给没有任何工具的新 AI：

| “连最强的 AI 也办不好” | 结果 |
| --- | --- |
| 找出一首歌里拍数不对的小节 | 最小的模型，12 首全对 |
| 用最少的钢筋截出 80 段料，最多多用一根 | 最小的模型，10 次全对 |
| 找出地铁最快的路线 | 最小的模型，12 次对 11 次；几条路只差几分钟的时候，20 次对 14 次 |
| 给 32 个护士排一个月的班，九条规则 | 最小的模型，一张也没交出来；最强的模型，6 张全部合格 |

（[题目和全部答案](examples/hard-jobs/README.md#user-content-zh)）

所以事情不大，直接问就行，再加上这句话：

> 别凭感觉下结论，先让一个全新的 AI 自己做几遍。

事情重要，再用这个 skill：十几道真实大小的题，代码来对答案，还留下记录，新模型出来能原样再跑一遍。

## 它是怎么测的

同一组题，交给全新的 AI，最多做三轮：

1. **只靠自己**，用它本来就有的工具；
2. **多听一句提醒**，就是你会对一个聪明同事说的那句话；
3. **用上你的功能**。功能不用先做出来，AI 会写个假的顶上，返回的结果和真的一样。

最小的模型先来，哪一轮全对了就到此为止。答案在开始之前就写好，由代码来对，不归 AI 管。AI 自己就会的，大约一分钟测完；三轮都要跑的，5 到 10 分钟；没什么可测的，20 秒就有答案。

## 还没证明的

- **它的判断几乎不比直接问更准。** 53 个点子，它对 50 个；直接问对 47 个，再加上面那句话，也是 50 个。
- **它的答案更有用，但这话还只有 AI 说过。** 18 个故事，不写名字，请评委选今天会照着做的那份：36 票里它拿了 23 票，直接问 7 票。还没有真人投过票。

（[全部点子、回答和投票](examples/is-it-needed/README.md#user-content-zh)）你测出来要是和这一页说的不一样，欢迎开一个 issue，附上 `results.json`。测出来不值得做，和测出来值得做，一样有用。

## 想知道更多

<details>
<summary><b>AI 会做，就该每周都让它做吗？</b></summary>

哪些药 90 天内到期？谁还欠着房租？每周差不多的表，规则从来不变。我拿 76 张这样的表去考 AI，最强的模型全对，最小的对了 71 张。

然后我只让 AI 做一次：看一眼表的前几行，把规则写成一条公式。写了 60 条，59 条在所有表上都对。只要表和规则不变，以后就不花钱，每一行都看得到结果。

所以碰到这类事，它不去测 AI 会不会，直接让 AI 写一次公式。我原来只问过 AI 会不会做。“会做，就该交给它吗？”是 Codex 评审这个 skill 时问的。（[表和公式](examples/formula-once/README.md#user-content-zh)）

</details>
<details>
<summary><b>哪些东西它不测</b></summary>

- **同样的表，同一条规则，反复要做的。** 写成公式就好，见上面。
- **AI 看不到的，或者光靠回一段话办不成的。** 仓库现在还剩几件，每天早上八点发提醒，两个人抢最后一个位子。它先找有没有现成的能用，都没有，才让你做。
- **图个好看、好玩的**，比如游戏、视频。它去查最像的几个，再问你：别人为什么要换成你的？好不好，还是只有人说了算。

</details>
<details>
<summary><b>要花多少钱</b></summary>

不另外收钱，用的是你套餐里的额度。三轮都跑完，大约相当于 2 美元的 API；AI 自己就会的，0.1 美元左右。改十行代码，不值得测；要花好几天去做的东西，先测再动手。新模型出来以后，拿同一组题再跑一遍，看看它又学会了什么。

</details>
<details>
<summary><b>结果页上的章是什么意思</b></summary>

| 盖的章 | 说明 | 接下来 |
| --- | --- | --- |
| 真需求 | 明显比另外两种更准，不是碰巧，而且十题至少对九题 | 值得做，换一批题再验证 |
| 一句话就够 | 加一句提醒，AI 就能办好，没有什么能证明比它更好 | 用那句话，功能先不做 |
| AI 自己会 | AI 自己就能办好 | 别做了，或者换更难的题再测 |
| 帮倒忙 | 用了反而错得更多 | 看看是哪几道题变错了 |
| 还没证明 | 没测、没测全，差距太小看不出来，或者谁都还不够好 | 补上再下结论 |
| 问人才知道 | 图的是体验，比如游戏、视频、个人网站 | 找真人来试 |

章上会写明是哪个模型做到的。一直没交出答案的，算错。功能的好处要是省钱，得在开测前说好：那它就要证明自己一样准，29 道题一道都不能错。题少了，全对也可能是碰巧。

</details>
<details>
<summary><b>把我那场测试自己重跑一遍</b></summary>

题目、答案和全部 216 条回答都在 [`examples/time-rule`](examples/time-rule)：24 道题，3 个模型，每个模型做三遍。只用 Haiku 再跑一遍，几美分就够（`--full yes` 是说三轮都跑完，哪怕第二轮已经有了答案）：

```
node skills/ai-demand/scripts/race.mjs run examples/time-rule/race.json --models haiku --full yes
```

要有 Node 18 以上和 `claude` 命令，不用装别的。结果页不从网上加载任何东西。`node --test` 跑测试。

</details>

## 也值得看看

- [Human Learning Loop](https://github.com/DigitalSpaceZ/human-learning-loop/blob/main/README.md#user-content-zh)：AI 越做越快，你还跟得上吗？它让你一边做项目，一边学会看懂、说准、判断 AI 做的东西。
- [Ponytail](https://github.com/DietrichGebert/ponytail) ![stars](https://img.shields.io/github/stars/DietrichGebert/ponytail?style=flat&label=stars)：动手写代码之前，先让 AI 找最省事的办法。能不写的代码，就不写。
- [promptfoo](https://github.com/promptfoo/promptfoo) ![stars](https://img.shields.io/github/stars/promptfoo/promptfoo?style=flat&label=stars)：要长期、成批地比较提示词、模型和 agent，用它。

MIT 许可证。

</details>
<details name="lang" open>
<summary><h3>Does the thing you're building really need to exist? Or can AI already do it?</h3></summary>
<a id="en"></a>

Building with AI has become easy. One idea, one afternoon, and there's another tool. The hard part now is knowing which ones are worth building.

AI Demand is an add-on (a skill) for Claude Code, Codex, Cursor and other AI tools. Before you build, tell it what you have in mind. It has a fresh AI try the job, and then it tells you: build it, keep one good sentence instead, or leave it.

https://github.com/user-attachments/assets/ce957c23-8f70-4154-bc3a-cc39cd7c1699

<sub>40 seconds. It starts without sound; the speaker icon turns it on. The meeting in the film is made up. The numbers on this page are measured.</sub>

## Try it on your own idea

**1. Install it.** In Claude Code, type this (it takes version 2.1.275 or later; `claude --version` shows yours):

```
/plugin install ai-demand --marketplace DigitalSpaceZ/ai-demand
```

For Codex, Cursor, OpenCode and [dozens of other AI tools](https://github.com/vercel-labs/skills/blob/main/docs/agents.md), use this line:

```
npx skills add DigitalSpaceZ/ai-demand
```

**2. Say what you want to build,** in your own words: who it's for, how often, how much of it, and what happens when it goes wrong.

```
/ai-demand I want to build a small time
zone converter, so that our people in
New York, Berlin and Shanghai can find
out what time a meeting is for each of
them. Is it worth building?
```

**3. Read the answer.** This one took 51 seconds (shortened; [the whole answer and the 16 meetings](examples/first-question/README.md#user-content-en)):

> **Don't build it.** Ask any AI the question each time. Haiku 5.5, the smallest model, was enough.
>
> **How you'll notice a slip:** […] Look twice at meetings in the weeks around the clock changes. […]
>
> **What I saw:** I gave a fresh Haiku 16 meetings with answers worked out from the standard time-zone database. […] It got all 16 right with no extra advice. […]
>
> **What this doesn't show:** […] A vague request like "Tuesday morning" […] wasn't tested.

You also get the words to use from now on. No new idea? Type `/ai-demand` by itself in a project you already have, and it tests the feature that most needs it.

It runs on the AI plan you already have, with no extra bill. Nothing is sent to me, and [the whole skill](skills/ai-demand) is a handful of files you can read.

## What it can answer

| You want to build | It answers | Because |
| --- | --- | --- |
| a checker for sheet music: which bars have the wrong length? | **The AI does it.** Leave it | The smallest model got 12 songs out of 12 right |
| a date check for an AI that verifies news: is the page older than the event? | **One sentence will do** | The AI alone got 16 of 24 right. With one sentence of advice: 24. With the finished code: 24 |
| a weekly check for a noodle shop: which supplies went up by more than a tenth? | **Have the AI write a formula, once** | For five jobs of this kind, 59 of 60 formulas were right on every table. From then on it's free |
| daily vaccination reminders for a pet clinic | **Use what exists** | An AI that writes "sent" has sent nothing. The clinic's text message service can probably do it on a schedule |
| "How many points do I have left?", from your own member system | **Build it**, a small one | The AI can't see that number, and nothing on the market connects to the system |

([These ideas and what it said](examples/is-it-needed/README.md#user-content-en), [the sheet music](examples/hard-jobs/README.md#user-content-en), [the tables and formulas](examples/formula-once/README.md#user-content-en))

## I went first, with my own feature

I had written a piece of code that helps an AI check the news: a page published before an event can't be used to prove that the event happened. On 24 questions, Haiku 5.5 got 16 right by itself. With my code, it got all 24. Eight more right and none lost: the chance of that being luck is under 1%.

I thought it was ready to ship. Then I took the code out and left one sentence:

> Before you answer, compare the page's publishing time with the time of the event.

Still 24 out of 24.

![An animated race with three lanes. The AI on its own gets 16 of 24, with one sentence 24, with the code 24. The stamp lands: one sentence will do.](docs/race.gif)

One sentence could do the job of all that code. If I hadn't tested the lane in the middle, I'd have given the code the credit.

Opus 5.5, a stronger model, didn't even need the sentence.

## Three questions before I build

We used to ask whether people need a product. Now there is one more question: with AI around, is it still needed? So whenever I start a project or add a feature, I want to settle three things first:

- **Is it really needed?** If today's AI can already do it, or the next one will, why am I building a system for it?
- **Will AI use it?** More and more work is done by AI on people's behalf. Will it use what I made, or ignore it and do the job itself?
- **What does it save?** Money, time, a few mistakes?

## Why not just ask the AI?

Often that's enough. But AI underrates itself. I had two strong models list jobs that are "too hard even for the strongest AI", and gave them to fresh AIs without any tools:

| "Too hard even for the strongest AI" | What happened |
| --- | --- |
| Find the bars of a song that have the wrong length | The smallest model: 12 of 12 right |
| Cut 80 pieces from as few steel bars as possible, one extra allowed | The smallest model: 10 of 10 right |
| Find the fastest way through a subway network | The smallest model: 11 of 12 right. When several ways took almost the same time: 14 of 20 |
| A month's roster for 32 nurses, by nine rules | The smallest model: not a single one. The strongest: 6 of 6, no rule broken |

([The jobs and all the answers](examples/hard-jobs/README.md#user-content-en))

So for something small, just ask, and add one sentence:

> Don't go by feeling: have a fresh AI do it a few times first.

When there's more at stake, use the skill: a dozen tasks at their real size, answers checked by code, and a record to run again when the next model comes out.

## How it tests

The same tasks go to a fresh AI in up to three rounds:

1. **on its own**, with the tools it already has;
2. **with one sentence of advice**, the one you'd give a bright colleague;
3. **with your feature**. It doesn't have to exist yet: the AI writes a stand-in that returns the same results.

The smallest model goes first, and the first round without a mistake ends the test. The right answers are written down before it starts, and code does the comparing, not the AI. That takes about a minute when the AI manages alone, five to ten when all three rounds have to run, and 20 seconds when there's nothing to test.

## Not proven yet

- **It's hardly more often right than a plain question.** On 53 ideas it was right 50 times, the plain question 47, and the plain question with the sentence above 50.
- **Its answers are more useful, but so far only AIs have said so.** For 18 stories, with the names taken off, judges picked the answer they would follow today: 23 of 36 votes went to the skill, 7 to the plain question. No people have voted yet.

([All ideas, answers and votes](examples/is-it-needed/README.md#user-content-en)) If your result differs from what this page says, open an issue and attach the `results.json`. A feature that loses is as good to know about as one that wins.

## If you want to know more

<details>
<summary><b>AI can do it. Should it do it every week?</b></summary>

Which medicines run out in the next 90 days? Who still owes rent? The same kind of table every week, and the rule never changes. I gave 76 such tables to AI. The strongest model got all of them right, the smallest 71.

Then I let fresh AIs do the job once: look at the first rows and write the rule down as a formula. Of 60 attempts, 59 were right on every table. As long as the table and the rule stay the same, it costs nothing from then on, and every row shows its result.

So for jobs like these it doesn't test whether AI can do them. It has the AI write the formula. I had only asked whether AI can do the job. It was Codex, reviewing this skill, that asked whether it should. ([Tables and formulas](examples/formula-once/README.md#user-content-en))

</details>
<details>
<summary><b>What it doesn't test</b></summary>

- **The same table again and again, by one fixed rule.** That gets a formula, see above.
- **What AI can't see, or can't do with a reply.** How many are in stock right now; a reminder at eight every morning; the last seat, with two people after it. It first looks for something that already does the job, and only tells you to build when nothing does.
- **What is made to be enjoyed**, such as games and videos. It looks up the closest ones that exist and asks why anyone would switch to yours. Whether yours is any good, only people can tell you.

</details>
<details>
<summary><b>What it costs</b></summary>

There's no extra bill; it uses the allowance of your plan. All three rounds take about as much as $2 at API prices, an AI that manages alone about $0.10. Don't bother for a ten-line change. For something that would take you days, test first. When a new model comes out, run the same tasks again and see what it has learned.

</details>
<details>
<summary><b>What the stamps on the result page mean</b></summary>

| Stamp | What it means | What to do |
| --- | --- | --- |
| NEEDED | Beats both rivals by more than chance would explain, and gets at least nine in ten right | Worth building. Check it on a fresh set of questions |
| ONE SENTENCE WILL DO | With one sentence the AI gets the job done, and nothing can be shown to beat that | Use the sentence. Leave the feature for now |
| THE AI DOES IT | The AI gets the job done on its own | Don't build it, or test again with harder questions |
| GETS IN THE WAY | The AI gets more wrong with it | Look at the questions that went wrong |
| NOT PROVEN | Not tested, a rival is missing, too close to call, or nobody is good enough yet | Fill the gap before you decide |
| ASK PEOPLE | The experience is the point: a game, a video, a personal site | Let real people try it |

Every stamp says which model it is about. An answer that never comes back counts as wrong. And if the point of a feature is to save money, say so before the test: then it has to prove that it is just as right, with 29 questions and not one slip. With fewer, all right could still be luck.

</details>
<details>
<summary><b>Run my test again yourself</b></summary>

The questions, the answers and all 216 replies are in [`examples/time-rule`](examples/time-rule): 24 questions, three models, three ways each. Running it again with Haiku costs a few cents (`--full yes` runs all three rounds, even when the sentence has settled it):

```
node skills/ai-demand/scripts/race.mjs run examples/time-rule/race.json --models haiku --full yes
```

You need Node 18 or later and the `claude` command, nothing else. The result page loads nothing from the internet. `node --test` runs the tests.

</details>

## Also worth a look

- [Human Learning Loop](https://github.com/DigitalSpaceZ/human-learning-loop): AI keeps getting faster. Can you still follow? This one helps you understand, direct and judge what AI makes, while you work on your own project.
- [Ponytail](https://github.com/DietrichGebert/ponytail) ![stars](https://img.shields.io/github/stars/DietrichGebert/ponytail?style=flat&label=stars): makes the AI look for the least work before it writes any code. What doesn't need to be written doesn't get written.
- [promptfoo](https://github.com/promptfoo/promptfoo) ![stars](https://img.shields.io/github/stars/promptfoo/promptfoo?style=flat&label=stars): for comparing prompts, models and agents in bulk, over the long run.

MIT license.

</details>
