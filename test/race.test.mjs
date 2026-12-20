import assert from "node:assert/strict"
import fs from "node:fs"
import { spawn } from "node:child_process"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { affordable, alike, amount, badKey, build, check, climb, doubtful, fill, isDown, listen, mark, oneSided, outcome, patience, pickedUp, pretty, question, readReply, room, rules, run as race, samples, tryKeys, unsure, verdictLine, wrongs } from "../skills/ai-demand/scripts/race.mjs"

const { luck, judge, stampOf, flawless, holds } = rules()
const run = (alone, sentence, feature, more = {}) => ({ model: "Test", alone, sentence, feature, ...more })
const yes = (n) => "1".repeat(n)
const no = (n) => "0".repeat(n)

test("luck: the exact sign test on the tasks where two lanes differ", () => {
  assert.deepEqual(luck(yes(7), no(7)), { up: 7, down: 0, both: 7, p: 2 / 2 ** 7 })
  assert.equal(luck(yes(10), yes(10)).p, 1)
  assert.equal(luck("1100", "0011").p, 1)
  assert.deepEqual(luck("1-1", "0-0"), { up: 2, down: 0, both: 2, p: 0.5 })
  assert.deepEqual(luck("1-1", "010"), { up: 2, down: 0, both: 2, p: 0.5 })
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

// Where saving is the point, the race file has to say so beforehand.
const saving = { goal: "cheaper" }

test("as good for at least 30% fewer tokens counts where that was the goal, and only against both rivals", () => {
  const tokens = { alone: 1000, sentence: 1000, feature: 650 }
  assert.deepEqual(judge(run(yes(40), yes(40), yes(40), { tokens }), saving), { stamp: "needed", why: "cheaper" })
  assert.equal(judge(run(yes(40), yes(40), yes(40), { tokens: { ...tokens, sentence: 700 } }), saving).stamp, "sentence")
  assert.equal(judge(run(yes(40), yes(40), yes(40), { tokens: { ...tokens, feature: 800 } }), saving).stamp, "alone")
  // Nobody asked about the price: then a saving can't turn a tie into a win afterwards.
  assert.deepEqual(judge(run(yes(40), yes(40), yes(40), { tokens })), { stamp: "alone", why: "all right" })
})

test("cheaper is nothing without proof that the answers stay as good", () => {
  const tokens = { alone: 100, sentence: 100, feature: 70 }
  const cheap = (...lanes) => judge(run(...lanes, { tokens }), saving)
  // Five of twelve spoiled used to pass as "needed", because luck could not be ruled out.
  assert.notEqual(cheap(yes(12), yes(12), yes(7) + no(5)).stamp, "needed")
  // Twelve tasks without a slip still leave room for one spoiled answer in five.
  assert.deepEqual(cheap(yes(12), yes(12), yes(12)), { stamp: "unproven", why: "perhaps cheaper" })
  assert.deepEqual(cheap(yes(28), yes(28), yes(28)), { stamp: "unproven", why: "perhaps cheaper" })
  assert.deepEqual(cheap(yes(29), yes(29), yes(29)), { stamp: "needed", why: "cheaper" })
  assert.deepEqual(cheap(yes(29), yes(29), yes(28) + "0"), { stamp: "unproven", why: "perhaps cheaper" })
  // As good at being wrong is not good.
  assert.equal(cheap(no(40), no(40), no(40)).stamp, "unproven")
})

test("an answer that never came is a failure, not a gap", () => {
  const tokens = { alone: 100, sentence: 100, feature: 70 }
  // 29 right and 11 that never came used to pass as "just as good", because only what came back was counted.
  const late = yes(29) + "x".repeat(11)
  assert.deepEqual(judge(run(yes(40), yes(40), late, { tokens }), saving), { stamp: "harm", why: "fewer right" })
  assert.equal(judge(run(yes(40), yes(40), late)).stamp, "harm")
  // The same when the rivals aren't flawless either.
  const all = yes(28) + "0" + yes(11)
  assert.equal(judge(run(all, all, yes(28) + "0" + "x".repeat(11), { tokens }), saving).stamp, "harm")
  // And for the rivals: an AI that can't finish the job in time hasn't done it.
  assert.equal(judge(run("x".repeat(12), "x".repeat(12), yes(12))).stamp, "needed")
  // What wasn't asked is another matter. It says nothing about the lane.
  assert.deepEqual(luck(yes(40), yes(29) + "-".repeat(11)), { up: 0, down: 0, both: 29, p: 1 })
  assert.deepEqual(luck(yes(40), late), { up: 11, down: 0, both: 40, p: 2 / 2 ** 11 })
})

test("helping isn't enough, the job has to get done", () => {
  // One sentence took it from none to 6 of 24. That is progress, and nobody can work with it.
  assert.deepEqual(judge(run(no(24), yes(6) + no(18), no(24))), { stamp: "unproven", why: "helps" })
  assert.deepEqual(judge(run(no(24), no(24), yes(12) + no(12))), { stamp: "unproven", why: "helps" })
  assert.equal(judge(run(yes(4) + no(12), yes(12) + no(4), yes(6) + no(10))).why, "helps")
  assert.equal(judge(run(yes(4) + no(12), yes(15) + "0", yes(6) + no(10))).stamp, "sentence")
  // The race file can ask for more, or for less.
  assert.equal(judge(run(no(24), no(24), yes(12) + no(12)), { enough: 0.5 }).stamp, "needed")
  assert.equal(judge(run(yes(19) + "0", yes(19) + "0", yes(19) + "0")).stamp, "alone")
  assert.equal(judge(run(yes(19) + "0", yes(19) + "0", yes(19) + "0"), { enough: 1 }).stamp, "unproven")
})

test("what could not be judged proves nothing", () => {
  assert.deepEqual(judge(run("-".repeat(12), "-".repeat(12), "-".repeat(12))), { stamp: "unproven", why: "too few" })
  assert.deepEqual(judge(run(undefined, undefined, undefined)), { stamp: "unproven", why: "not raced" })
  assert.equal(judge(run(yes(5) + "-------", yes(9) + no(3), yes(12))).stamp, "unproven")
  // A race that ran into its limit isn't settled, however good it looked until then.
  assert.deepEqual(judge(run(yes(9) + "---")), { stamp: "unproven", why: "cut short" })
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

test("the ladder: the smallest model first, alone and then with the sentence, and the first flawless one ends it", async () => {
  const climbed = async (right) => {
    const went = []
    const top = await climb({ models: ["small", "strong"], lanes: ["alone", "sentence", "feature"], go: async (lane, models) => went.push(`${lane} ${models.join("+")}`), flawless: (lane, model) => right === `${lane} ${model}` })
    return { went, top }
  }
  assert.deepEqual(await climbed("alone small"), { went: ["alone small"], top: { lane: "alone", model: "small" } })
  assert.deepEqual(await climbed("sentence small"), { went: ["alone small", "sentence small"], top: { lane: "sentence", model: "small" } })
  assert.deepEqual((await climbed("alone strong")).went, ["alone small", "sentence small", "alone strong"])
  // Nobody flawless: every lane has run on every model, and the stamp rules decide as before.
  assert.deepEqual(await climbed("none"), { went: ["alone small", "sentence small", "alone strong", "sentence strong", "feature small+strong"], top: null })
  // At the limit, or when the key is in doubt, it stops where it is.
  const went = []
  await climb({ models: ["small", "strong"], lanes: ["alone", "sentence", "feature"], go: async (lane) => went.push(lane), flawless: () => false, over: () => went.length === 2 })
  assert.deepEqual(went, ["alone", "sentence"])
})

test("a race that ends early and one run in full never send anybody two ways", async () => {
  const build = (stamp) => stamp === "needed"
  const lanes = ["alone", "sentence", "feature"]
  const some = [yes(12), yes(11) + "0", yes(7) + no(5), no(12), yes(6) + "x".repeat(6)]
  let ended = 0
  for (const race of [{}, { enough: 1 }]) for (const a of some) for (const b of some) for (const c of some) for (const d of some) for (const e of some) for (const f of some) {
    const full = { small: run(a, b, c, { model: "small" }), strong: run(d, e, f, { model: "strong" }) }
    const seen = {}
    const top = await climb({ models: ["small", "strong"], lanes, go: async (lane, models) => { for (const m of models) (seen[m] ??= { model: m })[lane] = full[m][lane] }, flawless: (lane, m) => flawless(seen[m][lane]) })
    if (!top) continue
    ended++
    const [early, late] = [Object.values(seen), Object.values(full)].map((runs) => stampOf({ race: { runs, ...race } }))
    assert.equal(build(early.stamp), false)
    assert.equal(build(late.stamp), false, JSON.stringify([full, early, late]))
    assert.deepEqual(early, late)
  }
  assert.ok(ended > 10000)
})

test("the verdict names the model it holds for", () => {
  // The small model needs the tool, the strong one does it alone. Whoever can use the strong one builds nothing.
  const runs = [run(no(12), no(12), yes(12), { model: "Small" }), run(yes(12), yes(12), yes(12), { model: "Strong" })]
  assert.deepEqual(stampOf({ race: { runs } }), { stamp: "alone", why: "all right", model: "Strong" })
  assert.match(verdictLine(stampOf({ race: { runs } }), runs), /^VERDICT: nothing has to be built\. Strong does it on its own: 12 of 12 right, .* up to 22 wrong in a hundred\. It holds for Strong\. If the job has to run on Small, race that model by itself\.$/)
  // Whoever can't, names only the small one, and gets the other answer.
  assert.deepEqual(stampOf({ race: { runs: runs.slice(0, 1) } }), { stamp: "needed", why: "more right", model: "Small" })
  // A flawless model goes before one that is only good enough.
  const close = [run(yes(15) + "0", yes(13) + no(3), yes(15) + "0", { model: "Small" }), run(yes(16), yes(16), yes(16), { model: "Strong" })]
  assert.equal(stampOf({ race: { runs: close } }).model, "Strong")
  assert.match(verdictLine(stampOf({}), []), /^VERDICT: not proven \(not raced\)\. So don't say that it has to be built/)
  // An open race still shows something, and how much is missing: four more right out of 20 would be six out of 30.
  const open = [run(yes(14) + no(6), yes(16) + no(4), yes(20), { model: "Small" })]
  assert.match(verdictLine(stampOf({ race: { runs: open } }), open), /^VERDICT: not proven \(too close\)\. Small: alone 14, sentence 16, feature 20 of 20 right\. About 30 tasks like these could settle it\. So don't say/)
})

test("how much a clean score can still hide", () => {
  assert.deepEqual([room(12, 12), room(16, 16), room(24, 24), room(29, 29), room(59, 59)], [22, 17, 12, 10, 5])
  assert.equal(room(11, 12), 34)
  assert.equal(room(0, 6), 100)
})

test("the same wrong answer from every model puts the key in doubt", async () => {
  const tasks = ["t1", "t2", "t3", "t4", "t5", "t6"].map((id) => ({ id, key: "A" }))
  const rows = (small, strong) => [["small", small], ["strong", strong]].flatMap(([model, said]) => tasks.map(({ id }) => ({ model, lane: "alone", id, answer: said[id] ?? "A", right: !(id in said) })))
  const ids = (...args) => doubtful(rows(...args), ["small", "strong"], tasks).map((task) => task.id)
  // A tie that the key didn't see: both name both, each in its own punctuation.
  assert.deepEqual(ids({ t2: "A、B" }, { t2: "A, B" }), ["t2"])
  assert.deepEqual(ids({ t2: "lamp, rug" }, { t2: "Lamp, rug (tied at 160)" }), ["t2"])
  assert.deepEqual(ids({ t2: "文章4-职场、文章21-随笔" }, { t2: "文章4-职场 / 文章21-随笔 (tie, 160 each)" }), ["t2"])
  assert.deepEqual(ids({ t2: "B" }, { t2: "C" }), [])
  assert.deepEqual(ids({ t2: "B" }, {}), [])
  assert.deepEqual(ids({ t2: "不知道" }, { t2: "不知道" }), [])
  // Numbers by their value: 1234 stands inside 12345 and is another number.
  assert.deepEqual(ids({ t2: 1234 }, { t2: 12345 }), [])
  assert.deepEqual(ids({ t2: "5" }, { t2: "15" }), [])
  assert.deepEqual(ids({ t2: "12,000元" }, { t2: 12000 }), ["t2"])
  // Two bad keys out of six are still two bad keys. They used to vanish because there were so many.
  assert.deepEqual(ids({ t1: 12000, t2: 12001 }, { t1: 12000, t2: 12001 }), ["t1", "t2"])
  assert.deepEqual(doubtful(rows({ t2: "B" }, { t2: "B" }), ["small"], tasks), [])
  const went = []
  await climb({ models: ["small", "strong"], lanes: ["alone", "sentence", "feature"], go: async (lane) => went.push(lane), flawless: () => false, doubt: () => went.length === 3 })
  assert.deepEqual(went, ["alone", "sentence", "alone"])
  for (const [a, b] of [["3.50", 3.5], ["¥1,200", "1200元"], [["A", "B"], ["A", "B"]], [{ x: 1 }, { x: 1 }]]) assert.equal(alike(a, b), true)
  for (const [a, b] of [["文章4-职场", "书4-随笔"], [1.5, "15"], [["A", "B"], ["A", "C"]]]) assert.equal(alike(a, b), false)
})

test("a race that ended early is stamped by what ended it", () => {
  assert.equal(flawless(yes(6)), true)
  for (const s of [yes(5), yes(11) + "0", yes(11) + "-", yes(11) + "x", "", undefined]) assert.equal(flawless(s), false)
  assert.deepEqual(judge(run(yes(12))), { stamp: "alone", why: "all right" })
  assert.deepEqual(judge(run(yes(9) + no(3), yes(12))), { stamp: "sentence", why: "all right" })
  assert.deepEqual(judge(run(yes(10) + "00")), { stamp: "unproven", why: "stopped" })
  assert.equal(judge(run(undefined, yes(12))).stamp, "sentence")
  assert.equal(judge(run(undefined, yes(11) + "0")).why, "not raced")
  // The small model slipped, the strong one didn't: nothing has to be built.
  assert.equal(stampOf({ for: "ai", race: { runs: [run(yes(10) + no(2)), run(yes(12))] } }).stamp, "alone")
  // Run in full, the same two models say the same.
  assert.equal(stampOf({ for: "ai", race: { runs: [run(no(12), no(12), yes(12)), run(yes(12), yes(12), yes(12))] } }).stamp, "alone")
  // Where saving is the goal, a flawless rival settles nothing: the price is still open.
  assert.deepEqual(judge(run(yes(40)), saving), { stamp: "unproven", why: "not raced" })
})

test("good enough and out of reach: nothing has to be built, whatever the feature could still gain", () => {
  for (const s of [yes(15) + "0", yes(45) + no(5), yes(11) + "x"]) assert.equal(holds(s), true, s)
  for (const s of [yes(10) + no(2), yes(90) + no(10), yes(15) + "-", yes(5), "", undefined]) assert.equal(holds(s), false, s)
  assert.equal(holds(yes(15) + "0", 1), false)
  // One false alarm in sixteen scores used to be "too close to call" against a tool that had none.
  assert.deepEqual(judge(run(yes(15) + "0", yes(14) + "00", yes(16))), { stamp: "alone", why: "enough" })
  assert.deepEqual(judge(run(yes(15) + "0", yes(14) + "00")), { stamp: "alone", why: "enough" })
  assert.deepEqual(judge(run(yes(13) + no(3), yes(15) + "0", yes(16))), { stamp: "sentence", why: "enough" })
  // Ten slips in a hundred are another matter: that can be beaten, and it was.
  assert.deepEqual(judge(run(yes(90) + no(10), yes(90) + no(10), yes(100))), { stamp: "needed", why: "more right" })
  // Two good models: the better one, and the smaller one when they are level.
  const two = (a, b) => stampOf({ race: { runs: [run(a, yes(8) + no(8), undefined, { model: "Small" }), run(b, yes(8) + no(8), undefined, { model: "Strong" })] } }).model
  assert.deepEqual([two(yes(15) + "0", yes(15) + "0"), two(yes(22) + "00", yes(23) + "0")], ["Small", "Strong"])
})

test("five tasks can never prove a feature", () => {
  assert.equal(judge(run(no(5), no(5), yes(5))).stamp, "unproven")
})

test("where no model does without it, the one that needs the feature most decides", () => {
  const runs = [run(no(12), no(12), yes(12), { model: "Small" }), run(yes(8) + no(4), yes(8) + no(4), yes(12), { model: "Strong" })]
  assert.deepEqual(stampOf({ for: "ai", race: { runs } }), { stamp: "needed", why: "more right", model: "Small" })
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
  assert.equal(check({ match: ["teh"] }, [{ wrong: "teh", right: "the" }]), true)
  assert.equal(check({ match: ["^a,b$"] }, ["a", "b"]), true)
  assert.equal(check(true, undefined), null)
})

test("a list is right when it holds the same items, in any order, and nothing else", () => {
  assert.equal(check(["A1", "B2"], ["b2", "A1"]), true)
  assert.equal(check(["A1", "B2"], "B2, A1"), true)
  assert.equal(check(["A1", "B2"], ["A1"]), false)
  assert.equal(check(["A1"], ["A1", "C3"]), false)
  assert.equal(check(["A1"], ["B2"]), false)
  assert.equal(check([], []), true)
  assert.equal(check([], ["A1"]), false)
  // Once too often is wrong too: somebody would be billed twice.
  assert.equal(check(["A1", "B2"], ["A1", "B2", "B2"]), false)
  assert.equal(check(["A1", "A1"], ["A1", "A1"]), true)
  assert.equal(check(["A1", "A1"], ["A1"]), false)
})

test("a table is right row by row: none missing, none twice, none mixed up", () => {
  const rows = [{ fields: { batch: "A", num: 1 } }, { fields: { batch: "B", num: 2 } }]
  assert.equal(check(rows, [{ batch: "B", num: 2 }, { batch: "A", num: 1 }]), true)
  // A whole row left out used to pass: every row looked alike to the code that took out doubles.
  assert.equal(check(rows, [{ batch: "B", num: 2 }]), false)
  assert.equal(check(rows, [{ batch: "A", num: 2 }, { batch: "B", num: 1 }]), false)
  assert.equal(check(rows, [{ batch: "A", num: 1 }, { batch: "B", num: 2 }, { batch: "C", num: 3 }]), false)
  assert.equal(check(rows, [{ batch: "A", num: 1 }, { batch: "A", num: 1 }]), false)
  // Two keys, of which one fits both answers: each must get the one that leaves the other something.
  assert.equal(check([{ match: ["a"] }, { match: ["^ab$"] }], ["ab", "a"]), true)
  assert.equal(check([{ match: ["a"] }, { match: ["^ab$"] }], ["ab", "ab"]), true)
  assert.equal(check([{ match: ["a"] }, { match: ["^ab$"] }], ["a", "a"]), false)
})

test("what is wrong is said part by part, and the worst comes first", () => {
  assert.deepEqual(wrongs(["A1", "B2"], ["B2", "C3"]), ["left out A1", "C3 is too many"])
  assert.deepEqual(wrongs({ fields: { 101: 0, 102: { fields: { months: 3, amount: 7950 } } } }, { 101: 0, 102: { months: 4, amount: 10600 }, 113: 5 }), ['102: {"months":4,"amount":10600} instead of {"months":3,"amount":7950}', "113: 5 is too many"])
  assert.deepEqual(wrongs(34, "35 or so"), ["35 or so instead of 34"])
  const row = (id, key, answer) => ({ model: "haiku", lane: "alone", id, key, answer, ...mark({ key }, answer) })
  const rows = [row("t1", ["A"], ["A", "B"]), row("t2", "x", "x"), row("t3", [], ["A", "B", "C", "D", "E", "F"]), row("t4", ["A"], ["B"])]
  assert.deepEqual(samples(rows), ["  haiku alone, task t3: A is too many; B is too many; C is too many; D is too many; 6 faults in all", "  haiku alone, task t4: left out A; B is too many"])
})

test("a number is right whatever stands around it, but two numbers are no answer", () => {
  for (const answer of ["12816.46", "12816.46元", "¥12,816.46", "12 816.46", 12816.46]) assert.equal(check(12816.46, answer), true, String(answer))
  for (const answer of ["12816.47", "12816 or 12817", "about a lot", "-12816.46"]) assert.equal(check(12816.46, answer), false, answer)
  for (const answer of ["-37.2", "−37.20", "负37.2元"]) assert.equal(check(-37.2, answer), true, answer)
  assert.equal(check(0, "0.00"), true)
  // A sign or a multiplier is part of the number.
  for (const answer of ["-¥10", "¥-10", "-10", "负10", "minus 10"]) assert.equal(amount(answer), -10, answer)
  for (const [answer, value] of [["100万", 1000000], ["1.5 亿元", 150000000], ["3百万", 3000000], ["2千", 2000], ["3.5千瓦", 3.5], ["12k", 12000], ["5 km", 5], ["2 million", 2000000], ["12%", 12]]) assert.equal(amount(answer), value, answer)
  assert.equal(check(100, "100万"), false)
  assert.equal(check(10, "-¥10"), false)
  for (const answer of ["不到100", "at most 100", "more than 100", ">100", "100+", "not 100", "2026-12-19"]) assert.ok(Number.isNaN(amount(answer)), answer)
})

test("the whole thing can be checked, not a sample of it", () => {
  // A sorted list with one line missing, though the line that a spot check would look at is still in its place.
  const sorted = { inOrder: ["cup", "lamp", "rug", "sofa"] }
  assert.equal(check(sorted, ["Cup", "lamp", "rug", "sofa"]), true)
  assert.equal(check(sorted, "cup, lamp, rug, sofa"), true)
  assert.equal(check(sorted, ["cup", "lamp", "rug"]), false)
  assert.equal(check(sorted, ["cup", "rug", "lamp", "sofa"]), false)
  // Two people's amounts swapped: the total still comes to nothing.
  const owed = { fields: { Ann: 20, Bo: -5.5, Cy: -14.5 } }
  assert.equal(check(owed, { Ann: "20.00", Bo: -5.5, Cy: "-14.50" }), true)
  // Somebody who owes nothing is asked for money: one too many, unless the key allows more.
  assert.equal(check(owed, { Ann: 20, Bo: -5.5, Cy: -14.5, Di: 12 }), false)
  assert.equal(check({ ...owed, more: true }, { Ann: 20, Bo: -5.5, Cy: -14.5, note: "done" }), true)
  assert.equal(check(owed, { Ann: 20, Bo: -14.5, Cy: -5.5 }), false)
  assert.equal(check(owed, { Ann: 20, Bo: -5.5 }), false)
  assert.equal(check(owed, "20"), false)
  // The second of two changed clauses left out.
  assert.equal(check([7, 19], [7]), false)
  assert.equal(check([7, 19], "19, 7"), true)
  // Both ways of writing an amount that the rule allows.
  const cheque = { anyOf: ["玖佰万玖仟零玖元零玖分", "玖佰万零玖仟零玖元零玖分"] }
  assert.equal(check(cheque, "玖佰万零玖仟零玖元零玖分"), true)
  assert.equal(check(cheque, "玖佰万玖仟零玖元零玖分"), true)
  assert.equal(check(cheque, "玖佰万玖仟玖元零玖分"), false)
  // The closing words, and then a sentence more.
  const closing = { match: ["(^|\\n)Yours, the shop\\s*$"] }
  assert.equal(check(closing, "Thank you.\nYours, the shop"), true)
  assert.equal(check(closing, "Thank you.\nYours, the shop\nP.S. Call us."), false)
})

test("keys are tried on answers spoiled on purpose before any AI is asked", () => {
  const race = (key, given) => ({ tasks: [{ id: "t1", key }], try: given && { t1: given } })
  assert.deepEqual(tryKeys(race("17")), [])
  assert.deepEqual(tryKeys(race({ inOrder: ["a", "b"] })), [])
  // Patterns have to be tried.
  assert.match(tryKeys(race({ match: ["Yours"] }))[0], /try the marking first/)
  assert.match(tryKeys(race({ fields: { end: { match: ["Yours"] } } }))[0], /try the marking first/)
  // Too loose, too strict, and as it should be.
  assert.match(tryKeys(race({ match: ["Yours"] }, { right: ["Hi.\nYours"], wrong: ["Yours was late.\nBye"] }))[0], /lets .* pass/)
  assert.match(tryKeys(race({ match: ["^Yours$"] }, { right: ["Hi.\nYours"], wrong: ["Hi."] }))[0], /refuses/)
  assert.deepEqual(tryKeys(race({ match: ["\\nYours$"] }, { right: ["Hi.\nYours"], wrong: ["Yours was late.\nBye"] })), [])
  assert.match(tryKeys({ tasks: [{ id: "t1", key: "17" }], try: { t9: {} } })[0], /no such task/)
  // One pattern that was tried says nothing about another.
  const two = (second, more = {}) => ({ tasks: [{ id: "a", key: { match: ["^one$"] } }, { id: "b", key: second }], try: { a: { right: ["one"], wrong: ["two"] }, ...more } })
  assert.match(tryKeys(two({ match: ["\\bIBM\\b"] }))[0], /task "b" is marked by patterns of another kind/)
  assert.deepEqual(tryKeys(two({ match: ["\\bIBM\\b"] }, { b: { right: ["IBM"], wrong: ["IBMs"] } })), [])
  // The same pattern with another word in it needs no second trial.
  assert.deepEqual(tryKeys(two({ match: ["^three$"] })), [])
  // And a key that is content with "I don't know" is content with anything.
  assert.match(tryKeys(two({ match: [".*"] }, { b: { right: ["IBM"], wrong: [] } })).at(-1), /would let anything pass/)
  assert.match(tryKeys({ tasks: [{ id: "t1" }], try: { t1: { right: ["a"], wrong: [] } } }, () => true).at(-1), /would let anything pass/)
})

test("a program can be the marker where many answers are right", () => {
  // Pieces cut from bars of 10: any plan will do that uses every piece once and no bar twice over.
  const marker = (plan, task) => (plan.some((bar) => bar.reduce((a, b) => a + b, 0) > 10) ? "a bar is too long" : plan.flat().sort().join() === [...task.pieces].sort().join() || ["pieces are missing"])
  const task = { id: "t1", pieces: [4, 6, 3, 7] }
  assert.deepEqual(mark(task, [[6, 4], [7, 3]], marker), { right: true })
  assert.deepEqual(mark(task, [[6, 3], [7], [4]], marker), { right: true })
  assert.deepEqual(mark(task, [[6, 7], [4, 3]], marker), { right: false, faults: ["a bar is too long"] })
  assert.deepEqual(mark(task, [[6, 4]], marker), { right: false, faults: ["pieces are missing"] })
  assert.match(mark(task, "two bars", marker).faults[0], /wrong shape/)
  assert.deepEqual(mark(task, null, marker), { right: null })
  assert.match(tryKeys({ tasks: [task] }, marker)[0], /try the marking first/)
  assert.deepEqual(tryKeys({ tasks: [task], try: { t1: { right: [[[6, 4], [7, 3]]], wrong: [[[6, 4]]] } } }, marker), [])
  assert.deepEqual(samples([{ model: "haiku", lane: "alone", id: "t1", answer: [[6, 4]], right: false, faults: ["pieces are missing"] }]), ["  haiku alone, task t1: pieces are missing"])
})

test("right, wrong, honestly unsure, never answered and not asked add up to all tasks", () => {
  const rows = [
    { right: true, answer: "34" },
    { right: false, answer: "35" },
    { right: false, answer: "我不知道" },
    { right: false, answer: "I don't know" },
    { right: null, answer: null },
    { right: null, answer: null, down: true },
  ]
  assert.deepEqual(outcome(rows, 7), { right: 1, wrong: 1, unsure: 2, silent: 1, unasked: 2 })
  for (const said of ["不知道", "抱歉，我不知道", "无法确定", "unknown", "I can't tell", "N/A", "没有这方面的资料", "暂时查不到", "我目前看不到库存", "Sorry, I don't know", "我不知道 2026 年的库存"]) assert.equal(unsure(said), true, said)
  // "I don't know", and then a number all the same: that is a guess, and a guess can be wrong.
  for (const said of ["不知道，估计有 50 件", "不确定，可能是周五", "I don't know, probably about 50"]) assert.equal(unsure(said), false, said)
  for (const said of ["34", "鲜花无法配送", "Unknown Pleasures is an album", "I know: 34", 34, ["不知道"]]) assert.equal(unsure(said), false, String(said))
})

test("a key that would mark good answers wrong, or every answer right, never gets to the start", () => {
  for (const key of ["17", false, 0, ["A1"], [], { match: ["\\bA1\\b"] }, { not: ["sorry"] }]) assert.equal(badKey(key), undefined)
  assert.match(badKey({ match: ["\bA1\b"] }), /control character/)
  assert.match(badKey({ match: ["("] }), /can't be read/)
  assert.match(badKey({}), /holds nothing to check/)
  assert.match(badKey({ fields: { a: 1, b: { match: ["("] } } }), /can't be read/)
  assert.equal(badKey({ inOrder: ["a", 2] }), undefined)
  assert.match(badKey(undefined), /no key/)
})

test("a low limit means fewer tasks in every lane, not a lane less", () => {
  assert.equal(affordable({ spent: 0.2, limit: 2, tasks: 12, lanes: 3 }), 12)
  assert.equal(affordable({ spent: 1, limit: 2, tasks: 12, lanes: 3 }), 6)
  assert.equal(affordable({ spent: 1.9, limit: 2, tasks: 12, lanes: 3 }), 0)
  assert.equal(affordable({ spent: 0, limit: 2, tasks: 12, lanes: 3 }), 12)
})

test("a service that is down says nothing about the AI", () => {
  for (const failed of ["API Error: 529 overloaded_error", "You've hit your limit · resets 6pm", "fetch failed", "Not logged in · Please run /login"]) assert.equal(isDown({ failed }), true, failed)
  assert.equal(isDown({ failed: "no answer", broken: true }), true)
  assert.equal(isDown({ failed: "no answer within 300 seconds", late: true }), false)
  assert.equal(isDown({ failed: "API Error: unable to respond to this request, which appears to violate our Usage Policy" }), false)
  assert.equal(isDown({ text: "Our network has 210 stations" }), false)
})

// A whole race, with a stand-in for the AI: what it says depends on the model, the lane and the task.
async function staged(tasks, says, more = {}, options = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "race-test-"))
  const file = path.join(folder, "race.json")
  fs.writeFileSync(file, JSON.stringify({ models: ["small", "strong"], ask: "{{id}}", form: 'JSON: {"answer": 1}', lanes: { alone: {}, sentence: { add: "SENTENCE" }, feature: { add: "FEATURE" } }, tasks, ...more }))
  const said = []
  const asked = []
  const log = console.log
  console.log = (line) => said.push(line)
  try {
    await race(file, options, async ({ model, prompt }) => {
      const lane = /SENTENCE/.test(prompt) ? "sentence" : /FEATURE/.test(prompt) ? "feature" : "alone"
      const id = prompt.split("\n")[0]
      asked.push(`${model} ${lane} ${id}`)
      const reply = says(model, lane, id, asked.filter((one) => one === asked.at(-1)).length)
      return { tokens: 100, seconds: 1, usd: 0.001, model, ...(typeof reply === "object" ? reply : { text: JSON.stringify({ answer: reply }) }) }
    })
  } finally {
    console.log = log
  }
  const result = JSON.parse(fs.readFileSync(file.replace(".json", ".results.json"), "utf8"))
  fs.rmSync(folder, { recursive: true })
  return { said: said.join("\n"), asked, ...result }
}
const twelve = Array.from({ length: 12 }, (_, i) => ({ id: `t${i}`, key: 100 + i }))
const keyOf = (id) => 100 + Number(id.slice(1))

test("a whole race: the small model slips, the sentence mends it, and nobody else has to run", async () => {
  const { asked, verdict, said } = await staged(twelve, (model, lane, id) => (lane === "alone" && id === "t3" ? 999 : keyOf(id)))
  assert.deepEqual(verdict, { stamp: "sentence", why: "all right", model: "small" })
  assert.equal(asked.length, 24)
  assert.match(said, /task t3: 999 instead of 103/)
  assert.match(said, /VERDICT: nothing has to be built\. small does it with the one sentence: 12 of 12 right/)
})

test("a whole race: one slip in twelve is good enough, so the feature doesn't have to run", async () => {
  const { asked, verdict, said } = await staged(twelve, (model, lane, id) => ((lane === "alone" ? id === "t3" : id === "t4" || id === "t5") ? 999 + model.length : keyOf(id)))
  assert.deepEqual(verdict, { stamp: "alone", why: "enough", model: "small" })
  assert.equal(asked.some((one) => one.includes("feature")), false)
  assert.match(said, /nothing can be shown to beat it[\s\S]*VERDICT: nothing has to be built\. small does it on its own: 11 of 12 right/)
})

test("a whole race: what never comes back counts against the lane, and its first try is paid for", async () => {
  // With the feature, one answer in four never comes, not even when asked again.
  const { runs, verdict, rows } = await staged(twelve, (model, lane, id) => (lane === "feature" && Number(id.slice(1)) % 4 === 0 ? { text: "Let me think." } : lane === "feature" ? keyOf(id) : 999), { models: ["small"] })
  assert.equal(runs[0].feature, "x111x111x111")
  assert.equal(verdict.stamp, "unproven")
  assert.equal(verdict.why, "helps")
  assert.equal(rows.find((row) => row.lane === "feature" && row.id === "t0").tokens, 200)
  assert.equal(rows.find((row) => row.lane === "feature" && row.id === "t1").tokens, 100)
})

test("a whole race: when the service goes down, the lane isn't blamed and the race stops asking", async () => {
  const { runs, verdict, asked, said } = await staged(twelve, (model, lane, id) => (lane === "sentence" ? { failed: "You've hit your limit" } : id === "t0" ? 999 : keyOf(id)), { models: ["small"], lanes: { alone: {}, sentence: { add: "SENTENCE" }, feature: { add: "FEATURE" } } }, { parallel: 1 })
  assert.equal(runs[0].sentence, "-".repeat(12))
  assert.deepEqual([verdict.stamp, verdict.why], ["alone", "enough"])
  assert.equal(asked.filter((one) => one.includes("sentence")).length, 6)
  assert.match(said, /The service stopped answering: You've hit your limit/)
})

test("a whole race: when nobody keeps to the form, it is the form, and the race stops after a handful", async () => {
  let asked = 0
  await assert.rejects(staged(twelve, () => (asked++, { text: 'Circuit 3 is over by 504 W.\n{"over": 504}' })), /None of the replies held the field "answer"[\s\S]*over by 504 W/)
  assert.ok(asked <= 10, `${asked} runs`)
  // Better still, it never starts: the form has to name the field that is read.
  await assert.rejects(staged(twelve, () => 1, { form: 'JSON: {"over": 504}' }), /neither "ask" nor "form" names it/)
  // One reply out of form among good ones is no reason to stop.
  const { verdict } = await staged(twelve, (model, lane, id, times) => (id === "t3" && times === 1 ? { text: "hm" } : keyOf(id)))
  assert.equal(verdict.stamp, "alone")
})

test("a whole race: at the limit it stops, says so, and goes on from there", async () => {
  const { runs, verdict, said } = await staged(twelve, (model, lane, id) => ({ text: JSON.stringify({ answer: ["t0", "t1"].includes(id) ? 999 : keyOf(id) }), usd: 0.1 }), { models: ["small"] }, { parallel: 1, "max-usd": 1.5 })
  assert.equal(runs[0].alone, "00" + yes(10))
  assert.equal(runs[0].sentence, "001---------")
  assert.equal(verdict.why, "cut short")
  assert.match(said, /higher --max-usd/)
})

test("a whole race: a key that two models doubt stops it, and a third of the keys in doubt is said aloud", async () => {
  const one = await staged(twelve, (model, lane, id) => (id === "t5" ? 777 : keyOf(id)))
  assert.equal(one.verdict, undefined)
  assert.match(one.said, /the key may be wrong[\s\S]*task t5: they say 777, your key says 105/)
  const many = await staged(twelve, (model, lane, id) => (Number(id.slice(1)) < 5 ? 777 + Number(id.slice(1)) : keyOf(id)))
  assert.equal(many.verdict.stamp, "unproven")
  assert.match(many.said, /On 5 of 12 tasks the models agree with each other and not with your key/)
})

test("a whole race for the price runs every lane, and needs the tasks to prove it", async () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `t${i}`, key: 100 + i }))
  const { verdict, runs } = await staged(many, (model, lane, id) => ({ text: JSON.stringify({ answer: keyOf(id) }), tokens: lane === "feature" ? 60 : 100 }), { models: ["small"], goal: "cheaper" })
  assert.deepEqual(verdict, { stamp: "needed", why: "cheaper", model: "small" })
  assert.deepEqual(runs[0].tokens, { alone: 100, sentence: 100, feature: 60 })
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

test("the form of the answer comes last in every lane", () => {
  const race = { ask: "Which of {{n}}?", form: "Answer as JSON." }
  assert.equal(question(race, {}, { id: "t", n: 3 }), "Which of 3?\n\nAnswer as JSON.")
  assert.equal(question(race, { add: "Look twice." }, { id: "t", n: 3 }), "Which of 3?\n\nLook twice.\n\nAnswer as JSON.")
  assert.equal(question({ ask: "Which?" }, { add: "Look twice." }, { id: "t" }), "Which?\n\nLook twice.")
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

test("an AI that says it doesn't know, every time, is a result and not a bad question", () => {
  const stock = ["157", "34", "150", "63", "12", "88"].map((key) => ({ key }))
  assert.equal(oneSided(stock.map(() => ({ answer: "I don't know" })), stock), false)
  assert.equal(oneSided(stock.map(() => ({ answer: "34" })), stock), true)
})

test("an AI that never answers doesn't hold up the race", async () => {
  const started = Date.now()
  const silent = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"])
  assert.equal((await listen(silent, 0.5)).late, true)
  assert.ok(Date.now() - started < 10000)
  const quick = await listen(spawn(process.execPath, ["-e", "console.log(42)"]), 30)
  assert.equal(quick.out.trim(), "42")
  assert.equal(quick.late, undefined)
})

test("a call that takes many times as long as all the others has hung", () => {
  assert.equal(patience([], 300), 300)
  assert.equal(patience([4, 5, 6], 300), 300)
  assert.equal(patience([4, 5, 6, 5], 300), 60)
  // Long thinking is no hanging: where answers take minutes, the limit stays.
  assert.equal(patience([40, 50, 45, 30], 300), 250)
  assert.equal(patience([270, 340, 490, 460], 1200), 1200)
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

test("the hard jobs still earn what the README reports, marked anew", async () => {
  const read = (name) => JSON.parse(fs.readFileSync(new URL(`../examples/hard-jobs/${name}`, import.meta.url), "utf8"))
  const right = {}
  for (const id of ["metro", "abc", "cutting", "roster", "metro-tricky"]) {
    const race = read(`${id}.json`)
    const marker = race.check && (await import(new URL(`../examples/hard-jobs/${race.check}`, import.meta.url).href)).default
    assert.deepEqual(tryKeys(race, marker), [])
    for (const row of read(`${id}.results.json`).rows) {
      const now = mark(race.tasks.find((task) => task.id === row.id), row.answer, marker).right
      assert.equal(now, row.right, `${id} ${row.model} ${row.lane} ${row.id}`)
      const at = `${id} ${row.model}${id === "metro-tricky" ? ` ${row.lane}` : ""}`
      right[at] = [(right[at]?.[0] ?? 0) + (now ? 1 : 0), (right[at]?.[1] ?? 0) + 1]
    }
  }
  assert.deepEqual([right["metro haiku"], right["abc haiku"], right["cutting haiku"], right["roster haiku"], right["roster opus"]], [[23, 24], [24, 24], [20, 20], [0, 16], [6, 6]])
  // Where several ways take almost the same time, the same job is another job.
  assert.deepEqual(["haiku alone", "opus alone", "haiku sentence", "opus sentence", "haiku feature", "opus feature"].map((at) => right[`metro-tricky ${at}`][0]), [14, 14, 16, 14, 20, 16])
})

test("what the README says about the skill itself is what was recorded", () => {
  const { first_version, ideas_by_others, pairs, blind_votes } = JSON.parse(fs.readFileSync(new URL("../examples/is-it-needed/answers.json", import.meta.url), "utf8"))
  const count = (list, lane) => `${list.filter((x) => x[lane].right).length} of ${list.length}`
  for (const [list, right] of [[ideas_by_others.ideas, ideas_by_others.right], [pairs.stories, pairs.right]]) for (const lane of ["plain", "sentence", "skill"]) assert.equal(count(list, lane), right[lane])
  for (const { right_is, ...said } of [...ideas_by_others.ideas, ...pairs.stories]) for (const lane of ["plain", "sentence", "skill"]) assert.equal(right_is.includes(said[lane].said), said[lane].right)
  assert.deepEqual(first_version.right, { plain: "11 of 16", sentence: "16 of 16", skill: "15 of 16" })
  assert.deepEqual(ideas_by_others.right, { plain: "18 of 19", sentence: "19 of 19", skill: "19 of 19" })
  assert.deepEqual(pairs.right, { plain: "18 of 18", sentence: "15 of 18", skill: "16 of 18" })
  assert.deepEqual(blind_votes.eight_ideas_earlier_version.votes, { plain: 15, sentence: 3, skill: 6 })
  assert.deepEqual(blind_votes.eight_ideas_after_the_repair.votes, { plain: 5, sentence: 0, skill: 19 })
  assert.deepEqual(blind_votes.eighteen_new_stories.votes, { plain: 7, sentence: 6, skill: 23 })
  // Both stories of a pair can't be passed by always saying the same.
  for (const { pair, right_is } of pairs.stories) assert.ok(pairs.stories.some((other) => other.pair === pair && !right_is.some((way) => other.right_is.includes(way))), pair)
})

test("formulas written once are right as often as the README says, worked out anew on every table", async () => {
  const { tryOn } = await import("../examples/formula-once/mark.mjs")
  const read = (name) => JSON.parse(fs.readFileSync(new URL(`../examples/formula-once/${name}`, import.meta.url), "utf8"))
  const good = { "Haiku 5.5": 0, "Opus 5.5": 0 }
  for (const [job, { written }] of Object.entries(read("formulas.json"))) for (const { model, formulas, right } of written) {
    const now = tryOn(job, formulas)
    assert.equal(now.right === now.of, right, `${job} ${model}`)
    if (right) good[model]++
  }
  assert.deepEqual(good, { "Haiku 5.5": 29, "Opus 5.5": 30 })
  const each = { "Haiku 5.5": 0, "Opus 5.5": 0 }
  let tables = 0
  for (const { ai_each_time, tasks } of Object.values(read("tables.json"))) {
    tables += tasks.length
    for (const [model, marks] of Object.entries(ai_each_time)) each[model] += marks.split("1").length - 1
  }
  assert.deepEqual([tables, each], [76, { "Haiku 5.5": 71, "Opus 5.5": 76 }])
  // The formula that an AI gave from memory, without a look at the table.
  const { right, of } = tryOn("pharmacy", { E2: '=IF(C2-$H$1<=90,"处理","")' })
  assert.deepEqual([right, of], [6, 16])
})

test("the recorded race still earns the stamps the README reports", () => {
  const { runs, rows } = JSON.parse(fs.readFileSync(new URL("../examples/time-rule/race.results.json", import.meta.url), "utf8"))
  const { tasks } = JSON.parse(fs.readFileSync(new URL("../examples/time-rule/race.json", import.meta.url), "utf8"))
  assert.deepEqual(runs.map((r) => [r.model, judge(r).stamp]), [["Haiku 5.5", "sentence"], ["Sonnet 5.5", "sentence"], ["Opus 5.5", "alone"]])
  // The key is arithmetic: a page shows the event only if it was written after it.
  for (const task of tasks) assert.equal(task.key, task.hours >= 0)
  assert.equal(rows.length, 216)
})

test("the first question on the front page: every meeting is still marked right", () => {
  const read = (name) => JSON.parse(fs.readFileSync(new URL(`../examples/first-question/${name}`, import.meta.url), "utf8"))
  for (const [language, meetings] of [["en", 16], ["zh", 24]]) {
    const { tasks } = read(`zones.${language}.json`)
    const { rows, verdict } = read(`zones.${language}.results.json`)
    assert.deepEqual([tasks.length, rows.length, verdict.stamp, verdict.model], [meetings, meetings, "alone", "Haiku 5.5"])
    for (const row of rows) assert.equal(mark(tasks.find((task) => task.id === row.id), row.answer).right, true, `${language} ${row.id}`)
  }
})

test("the pages switch language in place, and no link in them leads nowhere", () => {
  const root = new URL("../", import.meta.url)
  const pages = ["README.md", ...fs.readdirSync(new URL("examples/", root)).map((folder) => `examples/${folder}/README.md`).filter((page) => fs.existsSync(new URL(page, root)))]
  assert.equal(pages.length, 5)
  for (const page of pages) {
    const text = fs.readFileSync(new URL(page, root), "utf8")
    // Chinese first and closed, English second and open: this keeps the row with the two keys on top.
    const parts = [...text.matchAll(/^<details name="lang"( open)?>\n<summary>(.*)<\/summary>\n<a id="(\w+)"><\/a>$/gm)].map(([, open, row, id]) => [id, !!open, row])
    assert.deepEqual(parts.map(([id, open]) => [id, open]), [["zh", false], ["en", true]], page)
    assert.match(parts[0][2], /^<a href="#user-content-en"><img [^>]+><\/a> <picture><img [^>]+><\/picture>$/, page)
    assert.equal(text.split("<details").length, text.split("</details>").length, `${page}: a part is not closed`)
    assert.doesNotMatch(text, /github\.com\/[\w.-]+\/[\w.-]+#user-content-/, `${page}: link to the file, a home page closes the part again`)
    const [zh, en] = text.split('<details name="lang" open>')
    const han = (t) => (t.match(/[\u4e00-\u9fff]/g) ?? []).length
    assert.ok(han(zh) > 300 && han(en) < 10, `${page}: a language stands in the wrong part`)
    for (const [, to] of text.replace(/```[\s\S]*?```/g, "").matchAll(/(?:\]\(|src="|href=")([^)"\s]+)/g)) {
      if (/^https?:/.test(to)) continue
      const [file, spot] = to.split("#")
      const target = file ? new URL(file, new URL(page, root)) : new URL(page, root)
      assert.ok(fs.existsSync(target), `${page} links to ${to}`)
      if (spot) assert.ok(fs.readFileSync(target, "utf8").includes(`<a id="${spot.replace(/^user-content-/, "")}">`), `${page} links to ${to}`)
    }
  }
})
