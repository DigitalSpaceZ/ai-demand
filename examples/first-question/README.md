<!-- One page, two languages, switched in place. How that works: ../../AGENTS.md -->

<details name="lang">
<summary><a href="#user-content-en"><img src="../../docs/en.svg" alt="EN" height="32" align="absmiddle"></a> <picture><img src="../../docs/zh.svg" alt="中文" height="32" align="absmiddle"></picture></summary>
<a id="zh"></a>

# 第一个问题，一字不改的回答

首页上放的是节选，这里是全文。2026 年 12 月 19 日，一个全新的 Sonnet 5.5 在空文件夹里回答了这个问题，除了这个 skill 什么都没装。用了 57 秒，按 API 价格约 0.12 美元。

**问：**

```
/ai-demand 我想做一个换算时区的小工具，让我们在上海、柏林、纽约的同事都能看明白：这场会在自己那边是几点。值得做吗？
```

**答：**

> **不值得做。** 直接让 AI 换算就够了,不用再做工具。
>
> **做法:** 每次把会议时间和所在城市发给 AI,让它给出上海、柏林、纽约三地的当地时间。发的时候带上这句话:"按那一天各城市实际的夏令时规则算(美国和欧洲切换日期不同),并注意日期是否跨天。"
>
> **原因:** 这件事 AI 本来就会做,你们只需要把会议信息发给它。
>
> **我做了什么:** 我编了 24 场会议,日期都选在容易算错的地方:
> - 美国已切夏令时、欧洲还没切的那几周(3 月中下旬)。
> - 欧洲已切回冬令时、美国还没切的那几周(10 月底)。
> - 跨年、跨天的时间。
>
> 答案用代码按时区规则算出,再让最小的模型 Haiku 5.5 在没有任何提示的情况下做。24 场全对,所以没有再跑更强的模型,也没有跑加提示句的版本。
>
> **这个结果不能证明什么:**
> - 24 场全对,仍可能有最多约八分之一的错误率。
> - 我只测了上海、柏林、纽约这三个城市和 2026–2027 年的日期。
> - 我只看了答案对不对,没看它有没有说明依据。
>
> **怎么发现算错:** 让 AI 每一行都写出"换算成 UTC 是几点"。你们三地的人只要有一个人觉得时间不对,就把这个 UTC 时间当作共同的核对基准。夏令时切换前后一周的会议尤其要多看一眼。
>
> **下一步:** 下一场跨地区会议,把下面这段发给 AI,再把结果贴进邀请里:
>
> > 会议定在【日期 时间】,按【城市】当地时间。请列出上海、柏林、纽约三地的当地日期和时间,并写出对应的 UTC 时间。请按那一天各城市实际的夏令时规则算(美国和欧洲切换日期不同),并注意日期是否跨天。
>
> 如果你们想要的是每个人打开就能用的固定网页,或者是日历里自动显示三地时间,那是另一回事。Google 日历和 Outlook 本来就支持多时区显示,先用它们。
>
> 测试文件在 `ai-demand/timezone-tool.json`,每道题的作答在 `ai-demand/timezone-tool.results.json`。

## 背后那场测试

它自己编了 24 场会议，先写好标准答案，再交给最小的模型 Haiku 5.5，由代码来对。24 场全对，所以没有再请更强的模型。

- [`zones.zh.json`](zones.zh.json)：会议和标准答案。标准答案我们换了一个程序重算过，没有出入
- [`zones.zh.results.json`](zones.zh.results.json)：Haiku 的每一条回答，一字不改

同一个问题用英文问，结果也一样：16 场全对，51 秒（[`zones.en.json`](zones.en.json)，[`zones.en.results.json`](zones.en.results.json)）。

想再跑一遍：`node skills/ai-demand/scripts/race.mjs run examples/first-question/zones.zh.json`

</details>
<details name="lang" open>
<summary><h1>The first question, answered word for word</h1></summary>
<a id="en"></a>

The front page shows a short version of this answer. Here is all of it. A fresh Sonnet 5.5 got the question in an empty folder on 19 December 2026, with this skill and nothing else installed. It took 51 seconds and cost about $0.13 at API prices.

**Asked:**

```
/ai-demand I want to build a small time zone converter, so that our people in New York, Berlin and Shanghai can find out what time a meeting is for each of them. Is it worth building?
```

**Answered:**

> **Don't build it.** Ask any AI the question each time. Haiku 5.5, the smallest model, was enough.
>
> **Why:** The AI already knows the time zones and the daylight-saving rules, so a converter would only repeat what it does.
>
> **What to paste:**
> > A meeting is set for [date, time, city] local time. What local date and time is it for our people in New York, Berlin and Shanghai? Give each as YYYY-MM-DD HH:MM, 24-hour. Use the daylight-saving rules in force on that date: the US and Europe switch on different dates, and Shanghai never switches.
>
> **How you'll notice a slip:**
> - Have it show the date change, for example "Shanghai, next day".
> - Have it list all three cities every time.
> - Look twice at meetings in the weeks around the clock changes. These fall in mid-to-late March and between late October and early November.
>
> **What I saw:** I gave a fresh Haiku 16 meetings with answers worked out from the standard time-zone database. They covered winter, summer, the odd weeks when the US has switched and Germany hasn't (and the reverse), and meetings that land on the next or previous day. It got all 16 right with no extra advice. 16 of 16 still leaves some room for error, up to about 1 in 6, which is why the slip checks above matter.
>
> **What this doesn't show:**
> - I only tested 2027 dates and exact times. A vague request like "Tuesday morning", or a meeting at a time that doesn't exist on the night the clocks change, wasn't tested.
> - If you want a shared link or a page that stays open all day, existing tools like Google Calendar (which shows each person's own time zone) or worldtimebuddy.com do that. I didn't look these up for this answer.
>
> **Next step:** Paste the sentence above into your AI chat, with your next real meeting in it. Save it as a saved prompt if your team uses one.

## The test behind it

It wrote 16 meetings with their right answers, gave them to the smallest model, Haiku 5.5, and let code compare. All 16 were right, so nothing stronger had to run.

- [`zones.en.json`](zones.en.json): the meetings and the right answers. We worked the answers out again with another program, without a difference
- [`zones.en.results.json`](zones.en.results.json): what Haiku replied, word for word

The same question in Chinese went the same way: 24 meetings, all right, in 57 seconds ([`zones.zh.json`](zones.zh.json), [`zones.zh.results.json`](zones.zh.results.json)).

Run one again: `node skills/ai-demand/scripts/race.mjs run examples/first-question/zones.en.json`

</details>
