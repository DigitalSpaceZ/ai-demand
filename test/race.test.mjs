import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import { build, check, fill, oneSided, pickedUp, pretty, readReply, rules } from "../skills/ai-demand/scripts/race.mjs"

const { luck, judge, stampOf } = rules()
const run = (alone, sentence, feature, more = {}) => ({ model: "Test", alone, sentence, feature, ...more })
const yes = (n) => "1".repeat(n)
const no = (n) => "0".repeat(n)

test("luck: the exact sign test on the tasks where two lanes differ", () => {
  assert.deepEqual(luck(yes(7), no(7)), { up: 7, down: 0, p: 2 / 2 ** 7 })
  assert.equal(luck(yes(10), yes(10)).p, 1)
  assert.equal(luck("1100", "0011").p, 1)
  assert.deepEqual(luck("1-1", "0-0"), { up: 2, down: 0, p: 0.5 })
  assert.deepEqual(luck("1-1", "010"), { up: 2, down: 0, p: 0.5 })
})

test("a feature that beats both rivals is needed", () => {
  assert.deepEqual(judge(run(no(8), no(8), yes(8))), { stamp: "needed", why: "more right" })
})

test("a feature no better than one good sentence is stamped so", () => {
  assert.equal(judge(run(yes(4) + no(8), yes(12), yes(12))).stamp, "sentence")
})

test("a feature no better than the AI alone is stamped so", () => {
  assert.equal(judge(run(yes(12), yes(12), yes(12))).stamp, "alone")
  assert.equal(judge(run(yes(12), undefined, yes(12))).stamp, "alone")
})

test("as good for at least 30% fewer tokens counts, but only against both rivals", () => {
  const tokens = { alone: 1000, sentence: 1000, feature: 650 }
  assert.deepEqual(judge(run(yes(12), yes(12), yes(12), { tokens })), { stamp: "needed", why: "cheaper" })
  assert.equal(judge(run(yes(12), yes(12), yes(12), { tokens: { ...tokens, sentence: 700 } })).stamp, "sentence")
  assert.equal(judge(run(yes(12), yes(12), yes(12), { tokens: { ...tokens, feature: 800 } })).stamp, "alone")
})

test("a feature that makes the AI worse gets in the way, however cheap it is", () => {
  assert.equal(judge(run(yes(12), yes(12), yes(4) + no(8), { tokens: { alone: 1000, feature: 10 } })).stamp, "harm")
})

test("nothing is needed while a rival is missing, or while the gap could be luck", () => {
  assert.deepEqual(judge(run(no(8), undefined, yes(8))), { stamp: "unproven", why: "one rival missing" })
  assert.deepEqual(judge(run(yes(9) + no(3), yes(9) + no(3), yes(12))), { stamp: "unproven", why: "too close" })
  assert.deepEqual(judge(run(no(10) + yes(2), no(12), no(9) + yes(3))), { stamp: "unproven", why: "both struggle" })
  assert.deepEqual(judge(undefined), { stamp: "unproven", why: "not raced" })
})

test("five tasks can never prove a feature", () => {
  assert.equal(judge(run(no(5), no(5), yes(5))).stamp, "unproven")
})

test("a feature raced on several models gets the stamp of the model that needs it most", () => {
  const runs = [run(yes(12), yes(12), yes(12)), run(yes(4) + no(8), yes(12), yes(12))]
  assert.equal(stampOf({ for: "ai", race: { runs } }).stamp, "sentence")
  assert.equal(stampOf({ for: "ai" }).stamp, "unproven")
  assert.equal(stampOf({ for: "people", race: { runs } }).stamp, "people")
})

test("answers are checked by value or by pattern", () => {
  assert.equal(check(true, true), true)
  assert.equal(check(false, "false"), true)
  assert.equal(check(4.25, "4.25"), true)
  assert.equal(check("Ship", " ship "), true)
  assert.equal(check({ match: ["83", "\\bANT\\b"] }, "$83 a share, as ANT"), true)
  assert.equal(check({ match: ["83"], not: ["ANTH"] }, "$83, ANTH"), false)
  assert.equal(check(true, undefined), null)
})

test("the answer is found inside whatever the AI wrote around it", () => {
  assert.deepEqual(readReply('```json\n{"shows": false, "why": "too {early}"}\n```'), { shows: false, why: "too {early}" })
  assert.deepEqual(readReply('Set {a}. So: {"shows": true}'), { shows: true })
  assert.equal(readReply("I can't tell."), null)
})

test("a task fills its own words in, and a missing one is an error", () => {
  assert.equal(fill("{{a}} and {{b}}", { id: "t", a: 1, b: false }), "1 and false")
  assert.throws(() => fill("{{c}}", { id: "t" }), /task "t" has no "c"/)
})

test("picking up a tool is counted by what only the feature lane has", () => {
  const race = { tools: ["WebSearch"], lanes: { alone: { tools: ["Bash"], allow: ["Bash(date *)"] }, feature: { tools: ["Bash"], allow: ["Bash(node tool.mjs *)"] } } }
  assert.equal(pickedUp(race, [{ name: "Bash", command: "date -u" }]), false)
  assert.equal(pickedUp(race, [{ name: "Bash", command: "cd x && node tool.mjs 1 2" }]), true)
  assert.equal(pickedUp({ lanes: { feature: { mcp: {}, allow: ["mcp__library__find"] } } }, [{ name: "WebSearch" }]), false)
  assert.equal(pickedUp({ lanes: { feature: { add: "a hint" } } }, []), undefined)
})

test("a question that gets the same answer every time is caught", () => {
  const tasks = [true, false, true, false, true, false].map((key) => ({ key }))
  const rows = (...answers) => answers.map((answer) => ({ answer }))
  assert.equal(oneSided(rows(false, false, false, false, false, false), tasks), true)
  assert.equal(oneSided(rows(false, false, true, false, false, false), tasks), false)
  assert.equal(oneSided(rows(true, true, true, true, true, true), tasks.map(() => ({ key: true }))), false)
  assert.equal(oneSided(rows("a", "a", "a", "a", "a", "a"), tasks.map(() => ({ key: { match: ["a"] } }))), false)
})

test("model names read like names", () => {
  assert.equal(pretty("claude-haiku-5-5"), "Haiku 5.5")
  assert.equal(pretty("claude-opus-5"), "Opus 5")
  assert.equal(pretty("claude-haiku-4-5-20251001"), "Haiku 4.5")
})

test("no text can break out of the page's data block", () => {
  const html = build({ features: [{ name: "</script><script>alert(1)</script>" }] })
  const block = /<script type="application\/json" id="data">([\s\S]*?)<\/script>/.exec(html)[1]
  assert.equal(JSON.parse(block).features[0].name, "</script><script>alert(1)</script>")
  assert.equal(html.includes("alert(1)</script>"), false)
})

test("every installer can read the skill's name and description", () => {
  const head = /^---\n([\s\S]*?)\n---\n/.exec(fs.readFileSync(new URL("../skills/ai-demand/SKILL.md", import.meta.url), "utf8").replace(/\r\n/g, "\n"))[1]
  for (const line of head.split("\n")) {
    const [, key, value] = /^([a-z-]+): (\S.*)$/.exec(line)
    // Claude Code forgives these; strict YAML readers drop the whole skill.
    assert.ok(!/: | #|:$/.test(value) && !/^["'[{&*!|>%@`-]/.test(value), `"${key}" needs quotes in YAML`)
    if (key === "name") assert.equal(value, "ai-demand")
    if (key === "description") assert.ok([...value].length <= 1024, "the description is longer than 1,024 characters")
  }
})

test("the recorded race still earns the stamps the README reports", () => {
  const { runs, rows } = JSON.parse(fs.readFileSync(new URL("../examples/time-rule/race.results.json", import.meta.url), "utf8"))
  const { tasks } = JSON.parse(fs.readFileSync(new URL("../examples/time-rule/race.json", import.meta.url), "utf8"))
  assert.deepEqual(runs.map((r) => [r.model, judge(r).stamp]), [["Haiku 5.5", "sentence"], ["Sonnet 5.5", "sentence"], ["Opus 5.5", "alone"]])
  // The key is arithmetic: a page shows the event only if it was written after it.
  for (const task of tasks) assert.equal(task.key, task.hours >= 0)
  assert.equal(rows.length, 216)
})
