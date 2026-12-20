#!/usr/bin/env node
// Runs a race and builds the page. No packages to install; needs Node 18 or later.
//
//   node race.mjs run race.json [--models haiku,opus] [--into features.json] [--max-usd 2] [--parallel 6] [--timeout 300] [--full yes] [--lanes alone,feature] [--fresh yes]
//       puts every task to a fresh AI, checks the answers against the key, and writes down which were right. It climbs a
//       ladder: the smallest model alone, then with one sentence, then the next model the same way, last the feature, and
//       it ends as soon as a rival gets everything right. --full yes runs every lane and every model; --lanes runs the
//       lanes you name. Run again on the same day, it asks only what is missing or has changed. --fresh yes asks all anew.
//   node race.mjs page features.json [--out index.html]
//       builds the page from the data and prints the stamps
//
// "{{here}}" in a race file is the folder the race file is in. The stamps are worked out by the code inside assets/page.html. This script reads that same code, so the page and
// the command line can never disagree.
import { execFileSync, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const template = path.join(here, "..", "assets", "page.html")
export const LANES = ["alone", "sentence", "feature"]

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, ""))
/** The race can't start or go on. The command line prints the reason and ends. */
export class Halt extends Error {}
const stop = (message) => {
  throw new Halt(message)
}

/** The stamp rules, taken from the page. */
export function rules(html = fs.readFileSync(template, "utf8")) {
  const code = /\/\* stamps:start \*\/([\s\S]*?)\/\* stamps:end \*\//.exec(html)?.[1]
  if (!code) throw new Error("assets/page.html has lost its stamp rules")
  return new Function(`${code}\nreturn { luck, judge, stampOf, flawless, holds }`)()
}

/** "{{page}}" in a text becomes the task's own "page". */
export const fill = (text, task) => text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (!(name in task)) throw new Error(`task "${task.id}" has no "${name}"`)
  return String(task[name])
})

/**
 * What one AI gets to read. The form of the answer ("form") comes last in every lane: where a lane's own words stood behind
 * it, the AI followed them and forgot the form, and that lane lost answers through no fault of its own.
 */
export const question = (race, rule, task) => [race.ask, rule.add, race.form].filter(Boolean).map((text) => fill(text, task)).join("\n\n")

/** The first JSON object in a reply, or null. */
export function readReply(text) {
  const source = String(text ?? "")
  for (let at = source.indexOf("{"); at >= 0; at = source.indexOf("{", at + 1)) {
    for (let end = source.lastIndexOf("}"); end > at; end = source.lastIndexOf("}", end - 1)) {
      try {
        return JSON.parse(source.slice(at, end + 1))
      } catch {}
    }
  }
  return null
}

const plain = (value) => String(value).trim().toLowerCase()

const SCALE = { 百: 1e2, 千: 1e3, 万: 1e4, 百万: 1e6, 千万: 1e7, 亿: 1e8, 万亿: 1e12, k: 1e3, thousand: 1e3, million: 1e6, bn: 1e9, billion: 1e9 }
/**
 * "¥12,816.46元" is 12816.46 and "-¥10" is -10; a unit around a number doesn't matter. "100万" isn't 100, though, and "at most
 * 100" is no amount, nor are two numbers.
 */
export const amount = (value) => {
  if (typeof value === "number") return value
  const text = String(value).replace(/(\d)[,，\s](?=\d{3}(\D|$))/g, "$1")
  if (/不到|不是|至少|至多|最多|最少|超过|少于|多于|以上|以下|以内|[<>≤≥＜＞]|\d\s*\+|\b(not|at least|at most|(more|less|fewer) than|over|under|up to)\b/i.test(text)) return NaN
  const found = [...text.matchAll(/(minus\s|[-−–负])?\s*[¥￥$€£]?\s*([-−–])?(\d+(?:\.\d+)?)\s*(万亿|千万|百万|亿|万|千(?![瓦克米卡伏赫])|百(?!分)|(?:thousand|million|billion|bn|k)(?![a-z]))?/gi)]
  if (found.length !== 1) return NaN
  const [, minus, dash, digits, scale] = found[0]
  return (minus || dash ? -1 : 1) * Number(digits) * (SCALE[scale?.toLowerCase()] ?? 1)
}
const items = (answer) => (Array.isArray(answer) ? answer : String(answer).split(/[,，、;；\n]/)).filter((item) => plain(item) !== "")

/** Gives each wanted item one of its own among the given ones. What is left over is missing on one side, too many on the other. */
function pair(wanted, given) {
  const taken = new Map()
  const seat = (w, tried) => given.some((item, g) => {
    if (tried.has(g) || check(wanted[w], item) !== true) return false
    tried.add(g)
    if (taken.has(g) && !seat(taken.get(g), tried)) return false
    taken.set(g, w)
    return true
  })
  return { missing: wanted.filter((_, w) => !seat(w, new Set())), extra: given.filter((_, g) => !taken.has(g)) }
}

/**
 * Right, wrong, or null when there is nothing to judge. A key is a value; a list (the same items in any order, each as often
 * as in the key); { inOrder: [...] }; { fields: { name: key } } for an answer with several parts, all of which must be right
 * and none too many ("more": true allows others); { anyOf: [keys] } where more than one form is allowed; or
 * { match: [patterns], not: [patterns] }.
 */
export function check(key, answer) {
  if (answer === undefined || answer === null) return null
  const fits = (one, given) => check(one, given) === true
  if (Array.isArray(key)) {
    const given = items(answer)
    return given.length === key.length && pair(key, given).missing.length === 0
  }
  if (key !== null && typeof key === "object") {
    const nested = typeof answer === "object" && !(Array.isArray(answer) && answer.every((item) => typeof item !== "object"))
    const text = nested ? JSON.stringify(answer) : String(answer)
    const has = (pattern) => new RegExp(pattern, "i").test(text)
    const parts = []
    if (key.anyOf) parts.push(key.anyOf.some((one) => fits(one, answer)))
    if (key.inOrder) parts.push(items(answer).length === key.inOrder.length && items(answer).every((item, i) => fits(key.inOrder[i], item)))
    if (key.fields) parts.push(typeof answer === "object" && Object.entries(key.fields).every(([name, one]) => fits(one, answer[name])) && (key.more === true || Object.keys(answer).every((name) => name in key.fields)))
    if (key.match || key.not) parts.push((key.match ?? []).every(has) && !(key.not ?? []).some(has))
    return parts.length > 0 && parts.every(Boolean)
  }
  if (typeof key === "number") return Math.abs(amount(answer) - key) <= Math.abs(key) * 1e-9
  return plain(answer) === plain(key)
}

/** What is wrong with an answer, part by part. The length of the list says how far off it is. */
export function wrongs(key, answer) {
  const say = (value) => (value === undefined ? "nothing" : typeof value === "string" ? value : JSON.stringify(value))
  const bare = (one) => (one?.fields ? Object.fromEntries(Object.entries(one.fields).map(([name, inner]) => [name, bare(inner)])) : (one?.inOrder ?? one))
  if (Array.isArray(key)) {
    const { missing, extra } = pair(key, items(answer))
    return [...missing.map((item) => `left out ${say(bare(item))}`), ...extra.map((item) => `${say(item)} is too many`)]
  }
  if (key?.fields && answer !== null && typeof answer === "object") {
    const bad = Object.entries(key.fields).filter(([name, one]) => check(one, answer[name]) !== true).map(([name, one]) => `${name}: ${say(answer[name])} instead of ${say(bare(one))}`)
    return [...bad, ...(key.more === true ? [] : Object.keys(answer).filter((name) => !(name in key.fields)).map((name) => `${name}: ${say(answer[name])} is too many`))]
  }
  return [`${say(answer)} instead of ${say(bare(key))}`]
}

/** What is wrong with a key, or undefined. A bad key marks good answers wrong, and the score looks like any other. */
export function badKey(key) {
  if (key === undefined) return "has no key; write the answers before the race"
  if (key === null || typeof key !== "object") return undefined
  const inside = Array.isArray(key) ? key : [...(key.anyOf ?? []), ...(key.inOrder ?? []), ...Object.values(key.fields ?? {})]
  const patterns = [...(key.match ?? []), ...(key.not ?? [])]
  if (!Array.isArray(key) && !inside.length && !patterns.length) return 'has a key that holds nothing to check; give a value, a list, or "inOrder", "fields", "anyOf", "match" and "not"'
  for (const pattern of patterns) {
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(pattern)) return `has a pattern with a control character in it: ${JSON.stringify(pattern)}. A backslash was lost on the way. Give the plain value or a list instead, or write the backslash twice`
    try {
      new RegExp(pattern, "i")
    } catch (error) {
      return `has a pattern that can't be read: ${error.message}`
    }
  }
  return inside.map(badKey).find(Boolean)
}

/** The patterns in a key, each with its words taken out: keys that differ only in the words they look for are of one kind. */
const kinds = (key) => {
  if (key === null || typeof key !== "object") return []
  const inside = [...(Array.isArray(key) ? key : []), ...(key.anyOf ?? []), ...(key.inOrder ?? []), ...Object.values(key.fields ?? {})].flatMap(kinds)
  const bare = (list) => (list ?? []).map((pattern) => String(pattern).replace(/\\[a-z]|[\p{L}\p{N}_]+/giu, (part) => (part[0] === "\\" ? part : "w")))
  return key.match || key.not ? [...inside, JSON.stringify([bare(key.match), bare(key.not)])] : inside
}

/**
 * One answer, marked. With a marker, a small program for jobs that have many right answers (a roster, a route, working
 * code), it is right when the program returns true; anything else it returns says what is wrong.
 */
export function mark(task, answer, marker) {
  if (answer === undefined || answer === null) return { right: null }
  if (!marker) return check(task.key, answer) ? { right: true } : { right: false, faults: wrongs(task.key, answer) }
  let said
  try {
    said = marker(answer, task)
  } catch (error) {
    said = `the answer has the wrong shape: ${error.message}`
  }
  return said === true || (Array.isArray(said) && !said.length) ? { right: true } : { right: false, faults: [said].flat().map(String) }
}

/**
 * The marking, tried on answers whose worth is known, before any AI is asked. "try" in the race file names them by task:
 * the right ones must pass, the ones spoiled on purpose must not. Patterns and programs have to be tried, every kind of them:
 * they are the easiest to get wrong, and one that is well written says nothing about the next.
 */
export function tryKeys(race, marker) {
  const problems = []
  for (const [id, given] of Object.entries(race.try ?? {})) {
    const task = race.tasks.find((one) => one.id === id)
    if (!task) problems.push(`"try" names task "${id}", and there is no such task`)
    for (const answer of task ? (given.right ?? []) : []) if (mark(task, answer, marker).right !== true) problems.push(`task "${id}": the key refuses ${JSON.stringify(answer)}, which you say is right`)
    for (const answer of task ? (given.wrong ?? []) : []) if (mark(task, answer, marker).right === true) problems.push(`task "${id}": the key lets ${JSON.stringify(answer)} pass, which you say is wrong`)
  }
  const tried = race.tasks.filter((task) => race.try?.[task.id]?.right?.length && race.try[task.id].wrong?.length)
  const advice = 'Add "try": { "<task id>": { "right": ["…"], "wrong": ["…", "…"] } }, with wrong answers that come close: one thing left out, two things swapped, a word too many'
  if (marker && !tried.length) problems.push(`the answers are marked by a program, so try the marking first. ${advice}`)
  const known = new Set(tried.flatMap((task) => kinds(task.key)))
  const open = marker ? [] : race.tasks.filter((task) => kinds(task.key).some((kind) => !known.has(kind)))
  if (open.length) problems.push(`${open.length === race.tasks.length ? "the answers are" : `task "${open[0].id}" is`} marked by patterns${known.size ? " of another kind than the ones you tried" : ""}, so try the marking first. ${advice}`)
  // No key may be content with this.
  for (const task of race.tasks) for (const nothing of ["?", "I don't know", "不知道"]) if ((marker || kinds(task.key).length) && mark(task, nothing, marker).right === true) return [...problems, `task "${task.id}": the key lets ${JSON.stringify(nothing)} pass, so it would let anything pass`]
  return problems
}

/** "I don't know" isn't what was asked for, but it is honest. A made-up number is worse, and "I don't know, about 50" is one. */
export const unsure = (answer) => typeof answer === "string" && DUNNO.test(answer) && !GUESS.test(answer)
const DUNNO = /^["“'\s]*((sorry,?\s+)?(i\s+)?(don['’]?t|do not|can['’]?t|cannot)\s+(know|tell|say|determine)|unknown[\s.!]*$|not (sure|known|available|given|stated)|n\/?a\b|((抱歉|对不起|不好意思)[，,]?\s*)?我?(目前|暂时|现在|这里|当前)?(也|还)?(不知道|不清楚|不确定|无法|没法|查不到|看不到|查不了|看不了)|未知|(目前|暂时)?没有(相关|这个|这方面)?的?(资料|信息|数据))/i
const GUESS = /(估计|应该|可能|也许|大概)(是|有)|(估计|大概|大约|约|猜)[^。；;\n]*\d|\b(probably|maybe|perhaps|likely|roughly|about|around|approximately|guess|estimate)\b[^.;\n]*\d/i

/** Wrong answers, the worst two of each lane: what to tell the person, and the quickest way to see that a key is wrong. */
export function samples(rows, most = 8) {
  const short = (text) => (text.length > 90 ? `${text.slice(0, 90)}…` : text)
  const seen = {}
  const first = (row) => (seen[row.model + row.lane] = (seen[row.model + row.lane] ?? 0) + 1) <= 2
  const bad = rows.filter((row) => row.right === false).sort((a, b) => b.faults.length - a.faults.length).filter(first)
  return bad.slice(0, most).map((row) => `  ${row.model} ${row.lane}, task ${row.id}: ${row.faults.slice(0, 4).map(short).join("; ")}${row.faults.length > 4 ? `; ${row.faults.length} faults in all` : ""}`)
}

/** How many wrong in a hundred may still hide behind a score, with 95% confidence. 16 right of 16 leaves room for 17. */
export function room(right, of) {
  const chance = (p) => Array.from({ length: of - right + 1 }, (_, k) => k).reduce(([sum, term], k) => [sum + term, (term * (of - k) * p) / ((k + 1) * (1 - p))], [0, (1 - p) ** of])[0]
  let [low, high] = [0, 1]
  for (let i = 0; i < 40; i++) chance((low + high) / 2) > 0.05 ? (low = (low + high) / 2) : (high = (low + high) / 2)
  return Math.round(high * 100)
}

/** What became of a lane's tasks. The five numbers add up to all of them. What wasn't asked says nothing about the AI. */
export function outcome(rows, tasks) {
  const right = rows.filter((row) => row.right === true).length
  const honest = rows.filter((row) => row.right === false && unsure(row.answer)).length
  const wrong = rows.filter((row) => row.right === false).length - honest
  const silent = rows.filter((row) => row.right === null && !row.down).length
  return { right, wrong, unsure: honest, silent, unasked: tasks - right - wrong - honest - silent }
}

/** Did the service fail, rather than the AI? A limit, a lost line or a sign-in says nothing about the lane it happened in. */
export const isDown = (reply) => Boolean(reply.failed) && !reply.late && (reply.broken || /limit|overloaded|too many requests|\b(401|403|429|5\d\d)\b|econn|enotfound|etimedout|socket|network|fetch failed|log ?in|api key|credit|quota/i.test(reply.failed))

/** Do two answers say the same? Numbers by their value, so 1234 isn't 12345. "A, B" and "A, B (tied)" do. */
export function alike(a, b) {
  const isNumber = (value) => typeof value === "number" || /^[^\p{L}\d]*\d[\d,.，\s]*[^\d\s]{0,4}$/u.test(String(value).trim())
  if (isNumber(a) || isNumber(b)) return amount(a) === amount(b)
  const [x, y] = [a, b].map((value) => plain(typeof value === "string" ? value : JSON.stringify(value)).replace(/[\s,，、;；/。'"“”]/g, ""))
  return x === y || (Math.min(x.length, y.length) > 3 && (x.includes(y) || y.includes(x)))
}

/**
 * Tasks on which every model gave the same answer, and it isn't the key's. Different models seldom make the same mistake, so
 * it is often the key: a tie it didn't see, a form it didn't allow, a slip in the code that worked it out. "I don't know"
 * doesn't count. A few such tasks stop the race. When it is a third of them or more, either the AI lacks something, which is
 * what the race is for, or the key is wrong all the way through: the race goes on, and the list is shown at the end.
 */
export function doubtful(rows, models, tasks) {
  return models.length < 2 ? [] : tasks.filter((task) => {
    const said = models.map((model) => rows.find((row) => row.model === model && row.lane === "alone" && row.id === task.id))
    return said.every((row) => row?.right === false && !unsure(row.answer)) && said.every((row) => alike(row.answer, said[0].answer))
  })
}

/** How many tasks the limit pays for in the lanes still to come, judging by what the first lane cost. */
export function affordable({ spent, limit, tasks, lanes }) {
  if (lanes < 2 || spent <= 0) return tasks
  const perTask = (spent / tasks) * (lanes - 1)
  return Math.max(0, Math.min(tasks, Math.floor((limit - spent) / perTask)))
}

/**
 * The ladder. The smallest model goes first, alone and then with the sentence, then the next one, and the first to get
 * everything right ends the race: nothing can beat that, so neither the feature nor anything above it has to run. That is
 * how most races end, for a few cents. The stamp rules look for the same thing in the same order, so a race that ends early
 * and one run in full never send anybody two ways. Returns who ended it, or null when the feature had to run too.
 */
export async function climb({ models, lanes, go, flawless, firm = () => false, doubt = () => false, over = () => false }) {
  for (const model of models) {
    for (const lane of lanes.filter((name) => name !== "feature")) {
      await go(lane, [model])
      if (flawless(lane, model)) return { lane, model }
      if (over() || (lane === "alone" && doubt())) return null
    }
  }
  // A rival that is good enough and can't be shown to lose: the feature has nothing left to win.
  if (lanes.includes("feature") && !firm()) await go("feature", models)
  return null
}

/** Where the claude command lives. On Windows the npm shim is a .cmd, which cannot be started without a shell. */
export function findClaude() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN
  if (process.platform !== "win32") return "claude"
  let found = []
  try {
    found = execFileSync("where.exe", ["claude"], { encoding: "utf8" }).split(/\r?\n/).filter(Boolean)
  } catch {}
  const shims = found.map((file) => path.join(path.dirname(file), "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe"))
  return [...found.filter((file) => file.endsWith(".exe")), ...shims, process.env.CLAUDE_CODE_EXECPATH ?? ""].find((file) => file && fs.existsSync(file)) ?? "claude"
}

/**
 * How long to wait for one answer, in seconds. Now and then a call hangs for good. Once a few others have answered the
 * same kind of question, one that takes many times as long as the slowest of them has hung.
 */
export function patience(finished, most) {
  return finished.length < 4 ? most : Math.min(most, Math.max(60, 5 * Math.max(...finished)))
}

/** Everything a child process says, or { late: true } when it is still silent after so many seconds. The limit may change meanwhile. */
export function listen(child, seconds) {
  const limit = typeof seconds === "function" ? seconds : () => seconds
  return new Promise((done) => {
    let out = ""
    let err = ""
    const started = Date.now()
    const clock = setInterval(() => {
      if (Date.now() - started < limit() * 1000) return
      clearInterval(clock)
      child.kill()
      done({ out, err, late: true, waited: Math.round((Date.now() - started) / 1000) })
    }, 250)
    const end = (more) => {
      clearInterval(clock)
      done({ out, err, ...more })
    }
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (err += d))
    child.on("error", (error) => end({ err: String(error.message) }))
    child.on("close", () => end())
  })
}

/** The environment without what this session set for itself (its effort level, for one). Sign-in stays. */
const keep = /^CLAUDE_(CONFIG_DIR$|CODE_(OAUTH_TOKEN$|USE_|SKIP_|CLIENT_|GIT_BASH_PATH$))/
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("CLAUDE") || keep.test(name)))

/**
 * One fresh AI: no memory, no settings, no connectors, only the tools the lane names. Connectors matter: with all of a
 * person's connectors switched on, one small question was measured at 447,815 tokens; like this it takes about 700.
 */
async function ask({ bin, model, system, prompt, tools = [], allow = [], mcp, cwd, limit }) {
  const flags = ["-p", "--model", model, "--output-format", "stream-json", "--verbose", "--no-session-persistence", "--strict-mcp-config", "--setting-sources", "", "--tools", tools.join(","), "--system-prompt", system]
  if (allow.length || tools.length) flags.push("--allowedTools", [...tools, ...allow].join(","))
  if (mcp) flags.push("--mcp-config", JSON.stringify({ mcpServers: mcp }))
  const child = spawn(bin, flags, { env: cleanEnv(), cwd: cwd ?? os.tmpdir(), windowsHide: true })
  child.stdin.on("error", () => {})
  child.stdin.end(prompt)
  const { out, err, late, waited } = await listen(child, limit)
  if (late) return { failed: `no answer within ${waited} seconds`, late, waited }
  const events = out.split("\n").filter((line) => line.startsWith("{")).flatMap((line) => {
    try {
      return [JSON.parse(line)]
    } catch {
      return []
    }
  })
  const end = events.find((event) => event.type === "result")
  if (!end || end.is_error) return { failed: String(end?.result ?? (err || "no answer")).slice(0, 300), broken: !end, usd: end?.total_cost_usd ?? 0 }
  const use = end.usage ?? {}
  return {
    text: end.result,
    used: events.filter((e) => e.type === "assistant").flatMap((e) => e.message?.content ?? []).filter((b) => b.type === "tool_use").map((b) => ({ name: b.name, command: b.input?.command })),
    tokens: ["input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"].reduce((sum, name) => sum + (use[name] ?? 0), 0),
    seconds: (end.duration_ms ?? 0) / 1000,
    usd: end.total_cost_usd ?? 0,
    model: Object.keys(end.modelUsage ?? {}).find((name) => name.includes(model.replace(/^claude-/, "").split("-")[0])) ?? model,
  }
}

/**
 * Every task got the same answer, though the key holds different ones: the question decided, not the AI. An answer that
 * is in no key ("I don't know", every time) is different: the AI can't see what it would need, and that is a result.
 */
export function oneSided(rows, tasks) {
  const keys = new Set(tasks.map((task) => JSON.stringify(task.key)))
  const answers = new Set(rows.filter((row) => row.answer !== null).map((row) => JSON.stringify(row.answer)))
  return keys.size > 1 && tasks.every((task) => typeof task.key !== "object") && rows.length >= 6 && answers.size === 1 && rows.some((row) => row.answer !== null && tasks.some((task) => check(task.key, row.answer)))
}

/**
 * Did the AI use what only the feature lane has? Undefined when that lane adds words and no tool, so there is nothing
 * to pick up. "Bash(node tool.mjs *)" counts a command that holds "node tool.mjs".
 */
export function pickedUp(race, calls) {
  const common = new Set([...(race.tools ?? []), ...(race.lanes.alone?.tools ?? []), ...(race.lanes.alone?.allow ?? [])])
  const rules = [...(race.lanes.feature?.allow ?? []), ...(race.lanes.feature?.tools ?? [])].filter((rule) => !common.has(rule)).map((rule) => /^([^(]+)(?:\((.*)\))?$/.exec(rule)).map(([, name, command]) => ({ name, command: command?.replace(/[\s:]*\*$/, "") }))
  const exact = rules.filter((rule) => rule.command || !rules.some((other) => other.name === rule.name && other.command))
  return exact.length ? calls.some((call) => exact.some((rule) => rule.name === call.name && (!rule.command || (call.command ?? "").includes(rule.command)))) : undefined
}

/** claude-haiku-5-5 → Haiku 5.5 */
export const pretty = (id) => id.replace(/^claude-/, "").replace(/-\d{8}$/, "").replace(/^([a-z]+)-(\d+)(?:-(\d+))?$/, (_, name, a, b) => `${name[0].toUpperCase()}${name.slice(1)} ${b ? `${a}.${b}` : a}`)

export function plan(race, lanes, marker) {
  const problems = []
  if (!Array.isArray(race.tasks) || race.tasks.length < 6) problems.push("give at least 6 tasks; with fewer, no difference can be told from luck")
  if (!race.ask) problems.push('"ask" is missing: the question every lane gets')
  const field = race.answer ?? "answer"
  if (race.ask && ![race.ask, race.form].join(" ").includes(`"${field}"`)) problems.push(`the answer is read from the field "${field}" ("answer" in the race file), but neither "ask" nor "form" names it. Show the whole form, for example: End with one line of JSON: {"${field}": …}`)
  if (!race.lanes?.sentence?.add) problems.push('lanes.sentence.add is missing: the one good sentence your feature has to beat')
  if (![undefined, "right", "cheaper"].includes(race.goal)) problems.push('"goal" is "right" (the default: does the job get done?) or "cheaper" (does the feature do it for less?)')
  if (race.goal === "cheaper" && race.tasks?.length < 29) problems.push(`to show that something cheaper is just as good takes 29 tasks without a slip, and here are ${race.tasks.length}`)
  if (race.enough !== undefined && !(race.enough > 0 && race.enough <= 1)) problems.push('"enough" is the share of tasks that has to come out right, between 0 and 1; 0.9 unless you say otherwise')
  const bad = marker ? [] : (race.tasks ?? []).map((task) => ({ id: task.id, why: badKey(task.key) })).filter((task) => task.why)
  for (const task of bad.slice(0, 3)) problems.push(`task "${task.id}" ${task.why}`)
  if (bad.length > 3) problems.push(`and ${bad.length - 3} more tasks with a bad key`)
  if (!bad.length) problems.push(...tryKeys({ ...race, tasks: race.tasks ?? [] }, marker).slice(0, 5))
  if (problems.length) stop(`The race can't start:\n- ${problems.join("\n- ")}`)
  return lanes.filter((lane) => race.lanes[lane] || lane === "alone")
}

/** One race, from the file to the verdict. "by" answers the questions: a fresh claude each time, or a stand-in in the tests. */
export async function run(file, options = {}, by) {
  if (!fs.existsSync(file)) stop(`There is no file ${path.resolve(file)}`)
  const folder = path.dirname(path.resolve(file)).replaceAll("\\", "/")
  const race = JSON.parse(JSON.stringify(readJson(file)).replaceAll("{{here}}", folder))
  const marker = race.check ? (await import(pathToFileURL(path.resolve(folder, race.check)).href)).default : undefined
  const lanes = plan(race, (options.lanes ?? LANES.join(",")).split(","), marker)
  const models = (options.models ?? race.models?.join(",") ?? "sonnet").split(",")
  const limit = Number(options["max-usd"] ?? 2)
  const bin = by ? "" : findClaude()
  try {
    if (!by) execFileSync(bin, ["--version"], { stdio: "ignore" })
  } catch {
    stop("There is no claude command here. Run the lanes with subagents instead: references/design-a-race.md says how.")
  }
  const field = race.answer ?? "answer"
  const { judge, stampOf, flawless, holds } = rules()
  // Whether something saves tokens can only be seen when every lane has run.
  const ladder = !options.lanes && !("full" in options) && race.goal !== "cheaper"
  const most = race.tasks.length * lanes.length * models.length
  console.log(`${race.tasks.length} tasks, ${lanes.length} lanes, ${models.length} model(s): ${ladder ? `at most ${most} fresh runs, fewer if the AI gets everything right before the feature's turn` : `${most} fresh runs`}. Stops at $${limit} of API value.`)
  const rows = []
  let spent = 0
  let fit = race.tasks.length
  // What was asked today, in the same words, of the same model, needn't be asked again: only the marking may have changed.
  const raw = path.join(path.dirname(file), `${path.basename(file, ".json")}.results.json`)
  const before = !("fresh" in options) && fs.existsSync(raw) ? readJson(raw) : {}
  const known = new Map((before.ran === today() ? before.rows : []).filter((row) => row.asked && row.answer !== null).map((row) => [row.asked, row]))
  let reused = 0
  let [shown, cut] = [false, false]
  let [failures, down] = [0, ""]
  let [read, blank, halted] = [0, 0, false]
  const result = (model, lane) => race.tasks.map((_, n) => {
    const row = rows.find((one) => one.model === model && one.lane === lane && one.n === n)
    return !row || row.down ? "-" : row.right === null ? "x" : row.right ? "1" : "0"
  }).join("")
  const ran = (model, lane) => rows.some((row) => row.model === model && (!lane || row.lane === lane))
  const over = () => spent >= limit || down !== "" || halted
  const go = async (lane, some) => {
    if (!shown && lane !== "alone" && lanes[0] === "alone" && models.every((model) => ran(model, "alone"))) {
      shown = true
      // If the question pushes the AI to one answer, nothing after it could be judged.
      if (!("force" in options) && models.every((model) => oneSided(rows.filter((row) => row.model === model && row.lane === "alone"), race.tasks))) {
        stop(`Stopped after the first lane ($${spent.toFixed(2)} of API value). On its own, the AI gave the same answer to every task: ${JSON.stringify(rows[0].answer)}. The question pushes it one way, so no lane can be judged. Reword "ask" until both answers are natural, then race again, or add --force yes.\nFor example: ${rows[0].said ?? ""}`)
      }
    }
    if (!ladder && lane !== "alone" && lanes[0] === "alone" && !cut) {
      cut = true
      // The first lane shows what a task costs. When the limit is too low for all of them, run fewer tasks, not fewer lanes.
      fit = affordable({ spent, limit, tasks: race.tasks.length, lanes: lanes.length })
      if (fit < Math.min(6, race.tasks.length)) {
        stop(`Stopped after the first lane. It cost $${spent.toFixed(2)} of API value, so the whole race needs about $${(spent * lanes.length * 1.2).toFixed(2)}; the limit is $${limit}. Make the tasks shorter, race one model, or raise --max-usd.`)
      }
      if (fit < race.tasks.length) console.log(`The limit of $${limit} pays for ${fit} of the ${race.tasks.length} tasks in every lane. The others aren't asked.`)
    }
    const jobs = race.tasks.slice(0, fit).flatMap((task, n) => some.map((model) => ({ model, lane, task, n })))
    const longest = Number(options.timeout ?? 300)
    let next = 0
    const worker = async () => {
      while (next < jobs.length && !over()) {
        const { model, lane, task, n } = jobs[next++]
        const rule = race.lanes[lane] ?? {}
        const prompt = question(race, rule, task)
        const wait = () => patience(rows.filter((row) => row.model === model && row.lane === lane && row.seconds).map((row) => row.seconds), longest)
        const how = { system: rule.system ?? race.system ?? "You are a careful assistant.", tools: [...(race.tools ?? []), ...(rule.tools ?? [])], allow: rule.allow, mcp: rule.mcp, cwd: race.cwd }
        const asked = createHash("sha1").update(JSON.stringify([model, prompt, how])).digest("hex")
        const old = known.get(asked)
        if (old) {
          reused++
          rows.push({ ...old, lane, n, id: task.id, key: task.key, faults: undefined, ...mark(task, old.answer, marker), usd: 0 })
          continue
        }
        const put = async () => {
          const reply = await (by ?? ask)({ bin, model, prompt, ...how, limit: wait })
          spent += reply.usd ?? 0
          return { ...reply, answer: readReply(reply.text)?.[field] ?? null }
        }
        // No answer that can be read: a safety filter that misfired, a reply in another form, a call that hung. Ask once
        // more, a fresh AI again. Not after a silence that lasted the whole time limit. What the first try cost counts too.
        let reply = await put()
        // Nobody keeps to the form, so it is the form. Better to stop after a handful than to pay for the whole race.
        if (reply.answer !== null) read++
        else if (reply.text) blank++
        if (!read && blank >= 4 && (halted = true)) stop(`Stopped after ${rows.length + blank} runs ($${spent.toFixed(2)} of API value). None of the replies held the field "${field}" in a line of JSON, so nothing could be marked. The AI may well have answered. Show the whole form in "form", with "${field}" in it, then race again. One of the replies ended like this:\n${String(reply.text).slice(-300)}`)
        const lost = reply.answer === null && !(reply.waited >= longest) && !over() ? String(reply.failed ?? reply.text ?? "").slice(0, 200) : undefined
        if (lost !== undefined) {
          const first = reply
          if (isDown(first) && !by) await new Promise((done) => setTimeout(done, 5000))
          reply = await put()
          for (const name of ["tokens", "seconds", "usd"]) if (first[name]) reply[name] = (reply[name] ?? 0) + first[name]
        }
        const gone = reply.answer === null && isDown(reply)
        failures = gone ? failures + 1 : 0
        if (failures >= 3) down = reply.failed
        rows.push({ model, lane, n, asked, id: task.id, key: task.key, answer: reply.answer, ...mark(task, reply.answer, marker), down: gone || undefined, picked: lane === "feature" ? pickedUp(race, reply.used ?? []) : undefined, used: reply.used?.map((call) => call.command ?? call.name), tokens: reply.tokens, seconds: reply.seconds, usd: reply.usd, named: reply.model, lost, failed: reply.failed, said: reply.text?.slice(0, 400) })
      }
    }
    await Promise.all(Array.from({ length: Number(options.parallel ?? 6) }, worker))
  }
  let doubts = []
  // A few such tasks stop the race. Many of them don't: see doubtful().
  const few = () => doubts.length > 0 && doubts.length < race.tasks.length / 3
  const doubt = () => {
    doubts = options.keys ? [] : doubtful(rows, models.filter((model) => ran(model, "alone")), race.tasks)
    return few()
  }
  const top = ladder ? await climb({ models, lanes, go, doubt, over, flawless: (lane, model) => flawless(result(model, lane)), firm: () => models.some((model) => ["alone", "sentence"].some((lane) => holds(result(model, lane), race.enough))) }) : null
  if (!ladder) {
    for (const lane of lanes) {
      await go(lane, models)
      if (over() || (lane === "alone" && doubt())) break
    }
  }
  if (reused) console.log(`${reused} answers from earlier today were used again. --fresh yes asks everything anew.`)

  const mean = (list, name) => Math.round((list.reduce((sum, row) => sum + (row[name] ?? 0), 0) / Math.max(1, list.length)) * 10) / 10
  const label = (model) => pretty(rows.find((row) => row.model === model && row.named)?.named ?? model)
  const runs = models.filter((model) => ran(model)).map((model) => {
    const mine = rows.filter((row) => row.model === model)
    const raced = lanes.filter((lane) => ran(model, lane))
    const run = { model: label(model) }
    for (const lane of raced) run[lane] = result(model, lane)
    // Costs are compared on the same tasks: those that were asked in every lane.
    const shared = race.tasks.map((_, n) => n).filter((n) => raced.every((lane) => run[lane][n] !== "-"))
    const done = (lane) => mine.filter((row) => row.lane === lane && row.tokens && (!shared.length || shared.includes(row.n)))
    run.tokens = Object.fromEntries(raced.map((lane) => [lane, Math.round(mean(done(lane), "tokens"))]))
    run.seconds = Object.fromEntries(raced.map((lane) => [lane, mean(done(lane), "seconds")]))
    const offered = done("feature").filter((row) => row.picked !== undefined)
    if (offered.length) run.offered = { times: offered.length, used: offered.filter((row) => row.picked).length }
    const honest = Object.fromEntries(raced.map((lane) => [lane, outcome(mine.filter((row) => row.lane === lane), race.tasks.length).unsure]).filter(([, n]) => n))
    if (Object.keys(honest).length) run.unsure = honest
    return run
  })

  const verdict = few() ? undefined : stampOf({ race: { runs, goal: race.goal, enough: race.enough } })
  fs.writeFileSync(raw, `${JSON.stringify({ race: path.basename(file), ran: today(), usd: Math.round(spent * 1000) / 1000, goal: race.goal, enough: race.enough, verdict, runs, rows }, null, 1)}\n`)
  const agreed = () => {
    const said = (task) => JSON.stringify(rows.find((row) => row.id === task.id && row.lane === "alone").answer)
    return doubts.slice(0, 5).map((task) => `  task ${task.id}: they say ${said(task)}${task.key === undefined ? "" : `, your key says ${JSON.stringify(task.key)}`}`).join("\n")
  }
  if (few()) {
    console.log(`Stopped, because the key may be wrong. ${models.length === 2 ? "Both" : "All"} models gave the same answer, and it isn't yours:\n${agreed()}\nLook at these tasks by hand. A tie? A second right answer? Another form? Mend the key and run the same command again; what is already answered isn't asked again. If your key is right after all, add --keys checked.`)
    return
  }
  const lines = runs.map((run) => {
    const model = models.find((name) => label(name) === run.model)
    const score = (lane) => {
      const { right, wrong, unsure: honest, silent, unasked } = outcome(rows.filter((row) => row.model === model && row.lane === lane), race.tasks.length)
      const rest = [wrong && `${wrong} wrong`, honest && `${honest} didn't know`, silent && `${silent} never answered`, unasked && `${unasked} not asked`].filter(Boolean).join(", ")
      return `${lane} ${right} of ${race.tasks.length} right${rest ? ` (${rest})` : ""}`
    }
    const own = judge(run, race)
    return `${run.model}: ${lanes.filter((lane) => run[lane]).map(score).join("; ")}${run.offered ? `, picked up ${run.offered.used} of ${run.offered.times}` : ""} -> ${own.stamp}${own.why ? ` (${own.why})` : ""}`
  })
  console.log(lines.join("\n"))
  if (top) console.log(`The race ended early, after ${rows.length} of ${most} runs: nothing can beat a rival that gets every task right.`)
  else if (ladder && !over() && lanes.includes("feature") && !rows.some((row) => row.lane === "feature")) console.log("The feature didn't run. A rival is good enough, and with fewer than six slips nothing can be shown to beat it.")
  const wrong = samples(rows)
  if (wrong.length) console.log(`Wrong answers, the worst of each lane. Read them before you believe the score; now and then it is the key that is wrong:\n${wrong.join("\n")}`)
  if (doubts.length && new Set(race.tasks.map((task) => JSON.stringify(task.key))).size > 2) console.log(`On ${doubts.length} of ${race.tasks.length} tasks the models agree with each other and not with your key:\n${agreed()}\nEither the AI lacks something, or the key is wrong all the way through. Work one of them out by hand before you report anything.`)
  const helped = rows.filter((row) => row.lane === "feature" && row.right !== null)
  if (helped.length >= 6 && helped.filter((row) => row.right).length < helped.length * 0.8) console.log("Even with the feature the AI was often marked wrong. Usually that is a bad key, or a question that leaves the form of the answer open. Settle it before you report anything.")
  const again = rows.filter((row) => row.lost !== undefined)
  const broken = rows.filter((row) => row.answer === null)
  if (again.length || broken.length) console.log(`${again.length ? `${again.length} replies held no answer and were asked for once more; ` : ""}${broken.length} of all answers are missing${broken.length ? `, for example: ${broken[0].failed ?? broken[0].said}` : ""}`)
  if (down) console.log(`The service stopped answering: ${down}. That says nothing about the feature. Run the same command again later; what is answered isn't asked again.`)
  else if (spent >= limit) console.log(`Stopped at the limit of $${limit}. To go on, run the same command with a higher --max-usd; what is answered isn't asked again.`)
  console.log(verdictLine(verdict, runs, race))
  console.log(`Spent $${spent.toFixed(2)} of API value. Every answer: ${raw}`)
  if (options.into) {
    // A first race may come before the list: start the list with what the race file knows.
    const data = fs.existsSync(options.into) ? readJson(options.into) : { lang: "en", project: path.basename(process.cwd()), date: today(), features: [] }
    const id = race.feature ?? path.basename(file, ".json")
    let feature = data.features.find((item) => item.id === id)
    if (!feature) data.features.push((feature = { id, name: race.name ?? id, what: race.about ?? "", for: "ai" }))
    const kept = (feature.race?.runs ?? []).filter((old) => !runs.some((fresh) => fresh.model === old.model))
    feature.race = { ...feature.race, date: today(), goal: race.goal, enough: race.enough, sentence: race.lanes.sentence.add, runs: [...kept, ...runs] }
    fs.mkdirSync(path.dirname(path.resolve(options.into)), { recursive: true })
    fs.writeFileSync(options.into, `${JSON.stringify(data, null, 2)}\n`)
    console.log(`Written into ${options.into}.`)
  }
}

const today = () => new Date().toLocaleDateString("sv-SE")

/** What an open race does show, and how many tasks might settle it: the sign test needs six that go one way and none the other. */
function open(run) {
  if (!run?.alone) return ""
  const count = (s, c) => [...s].filter((x) => x === c).length
  const lanes = LANES.filter((lane) => run[lane]).map((lane) => `${lane} ${count(run[lane], "1")}`).join(", ")
  const asked = run.alone.length - count(run.alone, "-")
  const { luck } = rules()
  const needed = ["alone", "sentence"].filter((lane) => run.feature && run[lane]).map((lane) => luck(run.feature, run[lane])).filter((d) => d.p > 0.05 && d.up >= 2 && !d.down).map((d) => Math.ceil((6 * d.both) / d.up))
  return ` ${run.model}: ${lanes} of ${asked} right.${needed.length ? ` About ${Math.max(...needed)} tasks like these could settle it.` : ""}`
}

/** The line that the answer to the person has to follow: the verdict, the model it holds for, and how much it can bear. */
export function verdictLine({ stamp, why, model }, runs, race = {}) {
  const run = runs.find((one) => one.model === model)
  const score = (lane) => {
    const asked = [...run[lane]].filter((c) => c !== "-").length
    const right = [...run[lane]].filter((c) => c === "1").length
    return `${right} of ${asked} right, which still leaves room for up to ${room(right, asked)} wrong in a hundred`
  }
  const text = {
    alone: () => `nothing has to be built. ${model} does it on its own: ${score("alone")}.`,
    sentence: () => `nothing has to be built. ${model} does it with the one sentence: ${score("sentence")}.`,
    needed: () => `needed, on ${model}, ${why === "cheaper" ? "because it is shown to be as good for less" : "because it gets more right than both rivals"}: ${score("feature")}.`,
    harm: () => `it gets in the way. ${model} does worse with it.`,
    unproven: () => `not proven (${why}).${open(run)} So don't say that it has to be built, nor that the AI or the sentence is enough.`,
  }[stamp]()
  // A smaller model may still need help, and whoever has to use that one mustn't be sent away.
  const others = ["alone", "sentence"].includes(stamp) ? runs.slice(0, runs.findIndex((one) => one.model === model)).map((one) => one.model) : []
  return `VERDICT: ${text}${others.length ? ` It holds for ${model}. If the job has to run on ${others.join(" or ")}, race that model by itself.` : ""}${race.enough ? ` Enough was set to ${race.enough}.` : ""}`
}

/** The page: the template with the data put in. "<" is escaped, so no text can end the script block. */
export function build(data, html = fs.readFileSync(template, "utf8")) {
  const safe = JSON.stringify(data, null, 1).replace(/</g, "\\u003c")
  return html.replace(/(<script type="application\/json" id="data">)[\s\S]*?(<\/script>)/, (_, open, close) => `${open}\n${safe}\n${close}`)
}

function page(file, options) {
  const data = readJson(file)
  const out = options.out ?? path.join(path.dirname(file), "index.html")
  const { stampOf } = rules()
  // Remember each stamp, so the next page can say what changed since.
  data.history ??= []
  for (const feature of data.features) {
    const { stamp, why } = stampOf(feature)
    const last = data.history.findLast((entry) => entry.id === feature.id)
    if (last?.stamp !== stamp) data.history.push({ date: today(), id: feature.id, stamp })
    console.log(`${stamp.padEnd(9)} ${feature.name}${why ? ` (${why})` : ""}`)
  }
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
  fs.writeFileSync(out, build(data))
  console.log(`Page: ${path.resolve(out)}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const [command, file, ...rest] = process.argv.slice(2)
  const options = {}
  for (let i = 0; i < rest.length; i += 2) options[rest[i].replace(/^--/, "")] = rest[i + 1]
  try {
    if (command === "run" && file) await run(file, options)
    else if (command === "page" && file) page(file, options)
    else stop(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 12).map((line) => line.replace(/^\/\/ ?/, "")).join("\n"))
  } catch (error) {
    if (!(error instanceof Halt)) throw error
    console.error(error.message)
    process.exit(1)
  }
}
