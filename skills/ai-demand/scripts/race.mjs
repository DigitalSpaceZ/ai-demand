#!/usr/bin/env node
// Runs a race and builds the page. No packages to install; needs Node 18 or later.
//
//   node race.mjs run race.json [--models haiku,opus] [--into features.json] [--max-usd 2] [--parallel 6] [--lanes alone,feature]
//       puts every task to a fresh AI in every lane, checks the answers against the key, and writes down which were right
//   node race.mjs page features.json [--out index.html]
//       builds the page from the data and prints the stamps
//
// "{{here}}" in a race file is the folder the race file is in. The stamps are worked out by the code inside assets/page.html. This script reads that same code, so the page and
// the command line can never disagree.
import { execFileSync, spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const template = path.join(here, "..", "assets", "page.html")
export const LANES = ["alone", "sentence", "feature"]

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^﻿/, ""))
const stop = (message) => {
  console.error(message)
  process.exit(1)
}

/** The stamp rules, taken from the page. */
export function rules(html = fs.readFileSync(template, "utf8")) {
  const code = /\/\* stamps:start \*\/([\s\S]*?)\/\* stamps:end \*\//.exec(html)?.[1]
  if (!code) throw new Error("assets/page.html has lost its stamp rules")
  return new Function(`${code}\nreturn { luck, judge, stampOf }`)()
}

/** "{{page}}" in a text becomes the task's own "page". */
export const fill = (text, task) => text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (!(name in task)) throw new Error(`task "${task.id}" has no "${name}"`)
  return String(task[name])
})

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

/** Right, wrong, or null when there is nothing to judge. A key is a value, or { match: [patterns], not: [patterns] }. */
export function check(key, answer) {
  if (answer === undefined || answer === null) return null
  if (key !== null && typeof key === "object") {
    const has = (pattern) => new RegExp(pattern, "i").test(String(answer))
    return (key.match ?? []).every(has) && !(key.not ?? []).some(has)
  }
  if (typeof key === "number") return Math.abs(Number(answer) - key) <= Math.abs(key) * 1e-9
  return String(answer).trim().toLowerCase() === String(key).trim().toLowerCase()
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

/** The environment without what this session set for itself (its effort level, for one). Sign-in stays. */
const keep = /^CLAUDE_(CONFIG_DIR$|CODE_(OAUTH_TOKEN$|USE_|SKIP_|CLIENT_|GIT_BASH_PATH$))/
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("CLAUDE") || keep.test(name)))

/**
 * One fresh AI: no memory, no settings, no connectors, only the tools the lane names. Connectors matter: with all of a
 * person's connectors switched on, one small question was measured at 447,815 tokens; like this it takes about 700.
 */
function ask({ bin, model, system, prompt, tools = [], allow = [], mcp, cwd }) {
  const flags = ["-p", "--model", model, "--output-format", "stream-json", "--verbose", "--no-session-persistence", "--strict-mcp-config", "--setting-sources", "", "--tools", tools.join(","), "--system-prompt", system]
  if (allow.length || tools.length) flags.push("--allowedTools", [...tools, ...allow].join(","))
  if (mcp) flags.push("--mcp-config", JSON.stringify({ mcpServers: mcp }))
  return new Promise((done) => {
    const child = spawn(bin, flags, { env: cleanEnv(), cwd: cwd ?? os.tmpdir(), windowsHide: true })
    let out = ""
    let err = ""
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (err += d))
    child.on("error", (error) => done({ failed: String(error.message) }))
    child.on("close", () => {
      const events = out.split("\n").filter((line) => line.startsWith("{")).flatMap((line) => {
        try {
          return [JSON.parse(line)]
        } catch {
          return []
        }
      })
      const end = events.find((event) => event.type === "result")
      if (!end || end.is_error) return done({ failed: String(end?.result ?? (err || "no answer")).slice(0, 300), usd: end?.total_cost_usd ?? 0 })
      const use = end.usage ?? {}
      done({
        text: end.result,
        used: events.filter((e) => e.type === "assistant").flatMap((e) => e.message?.content ?? []).filter((b) => b.type === "tool_use").map((b) => ({ name: b.name, command: b.input?.command })),
        tokens: ["input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens"].reduce((sum, name) => sum + (use[name] ?? 0), 0),
        seconds: (end.duration_ms ?? 0) / 1000,
        usd: end.total_cost_usd ?? 0,
        model: Object.keys(end.modelUsage ?? {}).find((name) => name.includes(model.replace(/^claude-/, "").split("-")[0])) ?? model,
      })
    })
    child.stdin.on("error", () => {})
    child.stdin.end(prompt)
  })
}

/** Every task got the same answer, though the key holds different ones: the question decided, not the AI. */
export function oneSided(rows, tasks) {
  const keys = new Set(tasks.map((task) => JSON.stringify(task.key)))
  const answers = new Set(rows.filter((row) => row.answer !== null).map((row) => JSON.stringify(row.answer)))
  return keys.size > 1 && tasks.every((task) => typeof task.key !== "object") && rows.length >= 6 && answers.size === 1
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

export function plan(race, lanes) {
  const problems = []
  if (!Array.isArray(race.tasks) || race.tasks.length < 6) problems.push("give at least 6 tasks; with fewer, no difference can be told from luck")
  if (!race.ask) problems.push('"ask" is missing: the question every lane gets')
  if (!race.lanes?.sentence?.add) problems.push('lanes.sentence.add is missing: the one good sentence your feature has to beat')
  for (const task of race.tasks ?? []) if (!("key" in task)) problems.push(`task "${task.id}" has no key; write the answers before the race`)
  if (problems.length) stop(`The race can't start:\n- ${problems.join("\n- ")}`)
  return lanes.filter((lane) => race.lanes[lane] || lane === "alone")
}

async function run(file, options) {
  const folder = path.dirname(path.resolve(file)).replaceAll("\\", "/")
  const race = JSON.parse(JSON.stringify(readJson(file)).replaceAll("{{here}}", folder))
  const lanes = plan(race, (options.lanes ?? LANES.join(",")).split(","))
  const models = (options.models ?? race.models?.join(",") ?? "sonnet").split(",")
  const limit = Number(options["max-usd"] ?? 2)
  const bin = findClaude()
  try {
    execFileSync(bin, ["--version"], { stdio: "ignore" })
  } catch {
    stop("There is no claude command here. Run the lanes with subagents instead: references/design-a-race.md says how.")
  }
  const field = race.answer ?? "answer"
  const jobs = lanes.flatMap((lane) => models.flatMap((model) => race.tasks.map((task, n) => ({ model, lane, task, n }))))
  console.log(`${race.tasks.length} tasks, ${lanes.length} lanes, ${models.length} model(s): ${jobs.length} fresh runs. Stops at $${limit} of API value.`)
  const rows = []
  let spent = 0
  let next = 0
  let end = lanes[0] === "alone" ? models.length * race.tasks.length : jobs.length
  const worker = async () => {
    while (next < end && spent < limit) {
      const { model, lane, task, n } = jobs[next++]
      const rule = race.lanes[lane] ?? {}
      const prompt = [race.ask, rule.add].filter(Boolean).map((text) => fill(text, task)).join("\n\n")
      const reply = await ask({ bin, model, prompt, system: rule.system ?? race.system ?? "You are a careful assistant.", tools: [...(race.tools ?? []), ...(rule.tools ?? [])], allow: rule.allow, mcp: rule.mcp, cwd: race.cwd })
      spent += reply.usd ?? 0
      const answer = readReply(reply.text)?.[field]
      const right = check(task.key, answer)
      rows.push({ model, lane, n, id: task.id, key: task.key, answer: answer ?? null, right, picked: lane === "feature" ? pickedUp(race, reply.used ?? []) : undefined, used: reply.used?.map((call) => call.command ?? call.name), tokens: reply.tokens, seconds: reply.seconds, usd: reply.usd, named: reply.model, failed: reply.failed, said: reply.text?.slice(0, 400) })
    }
  }
  const work = () => Promise.all(Array.from({ length: Number(options.parallel ?? 6) }, worker))
  // The AI alone goes first. If the question pushes it to one answer, nothing after it could be judged.
  await work()
  const stuck = models.filter((model) => oneSided(rows.filter((row) => row.model === model && row.lane === "alone"), race.tasks))
  if (stuck.length === models.length && !("force" in options)) {
    stop(`Stopped after the first lane ($${spent.toFixed(2)} of API value). On its own, the AI gave the same answer to every task: ${JSON.stringify(rows[0].answer)}. The question pushes it one way, so no lane can be judged. Reword "ask" until both answers are natural, then race again, or add --force yes.\nFor example: ${rows[0].said ?? ""}`)
  }
  end = jobs.length
  await work()
  if (next < jobs.length) console.log(`Stopped at the limit after ${next} of ${jobs.length} runs. Tasks that did not run count as "-".`)

  const mean = (list, name) => Math.round((list.reduce((sum, row) => sum + (row[name] ?? 0), 0) / Math.max(1, list.length)) * 10) / 10
  const runs = models.map((model) => {
    const mine = rows.filter((row) => row.model === model)
    const result = { model: pretty(mine.find((row) => row.named)?.named ?? model) }
    for (const lane of lanes) result[lane] = race.tasks.map((_, n) => ({ true: "1", false: "0" })[mine.find((row) => row.lane === lane && row.n === n)?.right] ?? "-").join("")
    const done = (lane) => mine.filter((row) => row.lane === lane && !row.failed)
    result.tokens = Object.fromEntries(lanes.map((lane) => [lane, Math.round(mean(done(lane), "tokens"))]))
    result.seconds = Object.fromEntries(lanes.map((lane) => [lane, mean(done(lane), "seconds")]))
    const offered = done("feature").filter((row) => row.picked !== undefined)
    if (offered.length) result.offered = { times: offered.length, used: offered.filter((row) => row.picked).length }
    return result
  })

  const raw = path.join(path.dirname(file), `${path.basename(file, ".json")}.results.json`)
  fs.writeFileSync(raw, `${JSON.stringify({ race: path.basename(file), ran: today(), usd: Math.round(spent * 1000) / 1000, runs, rows }, null, 1)}\n`)
  const { judge } = rules()
  for (const result of runs) {
    const score = (lane) => (result[lane] ? `${lane} ${[...result[lane]].filter((c) => c === "1").length}/${[...result[lane]].filter((c) => c !== "-").length}` : "")
    const verdict = judge(result)
    console.log(`${result.model}: ${lanes.map(score).join(", ")}${result.offered ? `, picked up ${result.offered.used} of ${result.offered.times}` : ""} -> ${verdict.stamp}${verdict.why ? ` (${verdict.why})` : ""}`)
  }
  const broken = rows.filter((row) => row.failed)
  if (broken.length) console.log(`${broken.length} runs gave no answer, for example: ${broken[0].failed}`)
  console.log(`Spent $${spent.toFixed(2)} of API value. Every answer: ${raw}`)
  if (options.into) {
    // A first race may come before the list: start the list with what the race file knows.
    const data = fs.existsSync(options.into) ? readJson(options.into) : { lang: "en", project: path.basename(process.cwd()), date: today(), features: [] }
    const id = race.feature ?? path.basename(file, ".json")
    let feature = data.features.find((item) => item.id === id)
    if (!feature) data.features.push((feature = { id, name: race.name ?? id, what: race.about ?? "", for: "ai" }))
    const kept = (feature.race?.runs ?? []).filter((old) => !runs.some((fresh) => fresh.model === old.model))
    feature.race = { ...feature.race, date: today(), sentence: race.lanes.sentence.add, runs: [...kept, ...runs] }
    fs.mkdirSync(path.dirname(path.resolve(options.into)), { recursive: true })
    fs.writeFileSync(options.into, `${JSON.stringify(data, null, 2)}\n`)
    console.log(`Written into ${options.into}.`)
  }
}

const today = () => new Date().toLocaleDateString("sv-SE")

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
  if (command === "run" && file) await run(file, options)
  else if (command === "page" && file) page(file, options)
  else stop(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 12).map((line) => line.replace(/^\/\/ ?/, "")).join("\n"))
}
