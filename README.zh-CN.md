# AI Demand

用实验查清楚：你做的东西，AI 到底需不需要。

[English](README.md)

你给 AI 做了一个工具，它们需要吗？我们拿自己的两个功能去问 60 个全新的 AI，60 个都选了“不测试就没法知道”。所以这个 skill 直接去测。

你的功能要和两个对手比：**单独的 AI**，和**加了一句好提醒的同一个 AI**。同样的题，每条跑道都交给全新的 AI；答案开赛前定好；最后由代码盖章。

![红色跑道，三条道。AI 自己 24 题对 16 题，加一句话对 24 题，用上功能也对 24 题。章上写着：一句话就够。](docs/race.png)

我们写过一条代码规则，防止 AI 相信“事情还没发生就写好的新闻”。24 篇测试网页，它让 Haiku 5.5 从对 16 篇变成 24 篇。然后我们换成一句话：“回答之前，先比较网页的发布时间和事件的时间。”也是 24 篇。Opus 5.5 两样都不需要。要是没有第二条跑道，我们会以为这条规则大获全胜。

## 安装

在 Claude Code（2.1.275 以上）里：

```
/plugin install ai-demand --marketplace DigitalSpaceZ/ai-demand
```

在 Codex、Cursor、OpenCode 和另外约 75 种 AI 工具里：

```
npx skills add DigitalSpaceZ/ai-demand
```

装好后在你的项目里输入 `/ai-demand`，也可以直接问“AI 会用这个吗？”。它会列出你的功能，挑最值得测的一个去比，再打开一个像上面那样的网页。

## 六种章

| 章 | 什么时候盖 |
| --- | --- |
| 真需求 | 同时赢过两个对手：多对的题数不像是运气，或者一样对但至少省 30% 的 token |
| 一句话就够 | 赢过单独的 AI，但加一句话也一样好 |
| AI 自己会 | 不比单独的 AI 好 |
| 帮倒忙 | 用了它，AI 反而更差 |
| 还没证明 | 没比过，少了一个对手，或者太接近 |
| 给人的 | 给人用的，不适合这样比 |

## 什么时候用

比一场要 3 到 6 分钟，约 $1 的 API value，比直接问意见贵 20 倍左右。要做大东西之前再用，改十行代码不值得。

东西还没做也能比：写一个仿制品，返回真东西会返回的内容就行。新模型出来时，把同样的文件再跑一遍，看它又学会了什么。

## 我们还不知道的

**这个 skill 自己，AI 需要吗？** 按它自己的规矩，还没证明。各试 3 次：装了它的 AI，3 次建议都对；没装的，对了 2 次。次数太少，而且 skill 的说明里提到过类似的例子。要公平地比，得有十几个谁都没见过的功能。

如果你比出来不一样，请开一个 issue，附上 `results.json`。输了的比赛和赢了的一样欢迎。

## 自己验证

上面那场比赛在 [`examples/time-rule`](examples/time-rule)：题目、答案和全部 216 条回答都在。再跑一遍只要几美分：

```
node skills/ai-demand/scripts/race.mjs run examples/time-rule/race.json --models haiku
```

`node --test` 跑测试。不用装别的：Node 18 以上，比赛时要有 `claude` 命令。网页不从网上加载任何东西。

## 也值得看看

- [Human Learning Loop](https://github.com/DigitalSpaceZ/human-learning-loop/blob/main/README.zh-CN.md)：它的姊妹篇，问的是另一半：不是 AI 需不需要，而是你看不看得到它是怎么做出来的。
- [bitter-lesson](https://github.com/3xC1ibR/bitter-lesson)：拿当前模型的真实能力检查你的计划。
- Claude Code 自带的 `claude plugin eval`：比较装插件和不装插件。你做的如果是插件，用它。

MIT 许可证。
