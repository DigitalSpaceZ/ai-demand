// Marks a set of formulas by filling them down on every table in tables.json. Right when all of them come out right. If not, it
// says how it went wrong: something left out without a trace, something too many, or an error that everybody can see.
// `node mark.mjs` marks all the formulas in formulas.json again.
import fs from "node:fs"
import { fileURLToPath } from "node:url"
import { Sheet, XlError, dateText, fillDown, serial } from "./calculator.mjs"

const read = (file) => JSON.parse(fs.readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"))
const tables = read("tables.json")
const tasks = (id) => tables[id].tasks
const day = (iso) => serial(...iso.split("-").map(Number))
const near = (a, b) => typeof a === "number" && Math.abs(a - b) < 0.005
const plainKey = (key) => (key.fields ? Object.fromEntries(Object.entries(key.fields).map(([k, v]) => [k, v?.fields ? v.fields : v])) : key)

/** Each job: its tables, how a table lies in the sheet, and what has to come out of it. */
export const JOBS = {
  pharmacy: {
    tables: () => tasks("pharmacy"),
    rows: (t) => t.table.split("\n").slice(1).map((line) => line.split("|").map((x) => x.trim())),
    lay(sheet, t) {
      const rows = this.rows(t)
      sheet.set("H1", day(t.today))
      rows.forEach((r, i) => { sheet.set(`A${i + 2}`, r[0]).set(`B${i + 2}`, r[1]).set(`C${i + 2}`, r[2]).set(`D${i + 2}`, Number(r[3])) })
      return { today: day(t.today), rows: rows.length }
    },
    judge(sheet, t) {
      const out = { missed: 0, extra: 0, shown: 0 }
      this.rows(t).forEach((r, i) => {
        const got = sheet.get(`E${i + 2}`), wanted = t.key.includes(r[1])
        if (got instanceof XlError) out.shown++
        else if (wanted && String(got ?? "").trim() !== "处理") out.missed++
        else if (!wanted && String(got ?? "").trim() === "处理") out.extra++
      })
      return out
    },
  },
  fines: {
    tables: () => tasks("fines"),
    rows: (t) => t.records.split("\n").map((line) => line.split(/[，,]/).map((x) => x.trim())),
    lay(sheet, t) {
      const rows = this.rows(t)
      rows.forEach((r, i) => { sheet.set(`A${i + 2}`, r[0]); ["B", "C", "D"].forEach((c, k) => sheet.set(`${c}${i + 2}`, day(r[k + 1]))) })
      Object.keys(plainKey(t.key)).forEach((name, i) => sheet.set(`H${i + 2}`, name))
      return { today: day("2026-12-31"), rows: rows.length, side: { I: Object.keys(plainKey(t.key)).length } }
    },
    judge(sheet, t) {
      const out = { missed: 0, extra: 0, shown: 0 }
      Object.values(plainKey(t.key)).forEach((due, i) => {
        const got = sheet.get(`I${i + 2}`)
        if (got instanceof XlError) out.shown++
        else if (!near(got, due)) got < due ? out.missed++ : out.extra++
      })
      return out
    },
  },
  absence: {
    tables: () => tasks("absence"),
    rows: (t) => t.table.split("\n").map((line) => { const at = line.indexOf(":"); return at < 0 ? [line.trim(), ""] : [line.slice(0, at).trim(), line.slice(at + 1).trim()] }),
    lay(sheet, t) {
      const rows = this.rows(t)
      sheet.set("H1", day("2026-12-21"))
      rows.forEach((r, i) => { sheet.set(`A${i + 2}`, r[0]); if (/\d/.test(r[1])) sheet.set(`B${i + 2}`, r[1]) })
      return { today: day("2026-12-21"), rows: rows.length }
    },
    judge(sheet, t) {
      const out = { missed: 0, extra: 0, shown: 0 }
      this.rows(t).forEach((r, i) => {
        const got = sheet.get(`C${i + 2}`), wanted = t.key.includes(r[0])
        if (got instanceof XlError) out.shown++
        else if (wanted && String(got ?? "").trim() !== "回访") out.missed++
        else if (!wanted && String(got ?? "").trim() === "回访") out.extra++
      })
      return out
    },
  },
  rent: {
    tables: () => tasks("rent"),
    rows: (t) => t.records.split("\n").map((line) => { const [, room, rent] = /^(\d+)室.*?月租(\d+)元/.exec(line); return [room, Number(rent), ...[...line.matchAll(/\d+月(\d+)/g)].map((m) => Number(m[1]))] }),
    lay(sheet, t) {
      const rows = this.rows(t)
      rows.forEach((r, i) => r.forEach((v, k) => sheet.set(`${String.fromCharCode(65 + k)}${i + 2}`, k ? v : Number(v))))
      return { today: day("2026-12-19"), rows: rows.length }
    },
    judge(sheet, t) {
      const out = { missed: 0, extra: 0, shown: 0 }, key = plainKey(t.key)
      this.rows(t).forEach((r, i) => {
        const [owed, months] = [sheet.get(`N${i + 2}`), sheet.get(`O${i + 2}`)], want = key[r[0]]
        if (owed instanceof XlError || months instanceof XlError) out.shown++
        else if (!near(owed, want.amount) || !near(Math.round(months * 10 + 1e-9) / 10, want.months)) owed < want.amount ? out.missed++ : out.extra++
      })
      return out
    },
  },
  circuit: {
    tables: () => tasks("circuit"),
    rows: (t) => t.table.split("\n").map((line) => { const m = /^\d+\. (\S+) (.*?) → (第\d路)$/.exec(line); return [m[1], m[2], m[3]] }),
    lay(sheet, t) {
      const rows = this.rows(t)
      rows.forEach((r, i) => r.forEach((v, k) => sheet.set(`${"ABC"[k]}${i + 2}`, v)))
      ;[...t.lim.matchAll(/(第\d路) (\d+)A/g)].forEach((m, i) => sheet.set(`G${i + 2}`, m[1]).set(`H${i + 2}`, Number(m[2])))
      return { today: day("2026-12-19"), rows: rows.length, side: { I: 8 } }
    },
    judge(sheet, t) {
      const out = { missed: 0, extra: 0, shown: 0 }
      Object.values(plainKey(t.key)).forEach((over, i) => {
        const got = sheet.get(`I${i + 2}`)
        if (got instanceof XlError) out.shown++
        else if (!near(got, over)) got < over ? out.missed++ : out.extra++
      })
      return out
    },
  },
}

/** Every table with these formulas: { right, of, missed, extra, shown, notes }. */
export function tryOn(job, formulas) {
  const J = JOBS[job], sum = { right: 0, of: 0, missed: 0, extra: 0, shown: 0, silent: 0, notes: [] }
  dateText.year = 2026
  for (const t of J.tables()) {
    sum.of++
    const sheet = new Sheet(0)
    const { today, rows, side = {} } = J.lay(sheet, t)
    sheet.today = today
    for (const [cell, formula] of Object.entries(formulas)) {
      const m = /^\$?([A-Z]{1,2})\$?(\d+)$/.exec(cell)
      if (!m) throw new Error(`"${cell}" is no cell`)
      const [, c, r] = m, last = Number(r) === 1 ? 1 : (side[c] ?? rows) + 1
      for (let k = Number(r); k <= last; k++) sheet.set(`${c}${k}`, fillDown(String(formula).trim().replace(/^\{(.*)\}$/, "$1"), Number(r), k))
    }
    let got
    try { got = J.judge(sheet, t) } catch (error) { got = { missed: 0, extra: 0, shown: 1, note: error.message } }
    if (got.missed + got.extra + got.shown === 0) sum.right++
    else {
      for (const k of ["missed", "extra", "shown"]) sum[k] += got[k]
      if (got.shown === 0 && got.missed) sum.silent++
      sum.notes.push(`${t.id}: ${[got.missed && `${got.missed} too few`, got.extra && `${got.extra} too many`, got.shown && `${got.shown} show an error`].filter(Boolean).join(", ")}${got.note ? ` (${got.note})` : ""}`)
    }
  }
  return sum
}

export default (formulas, task) => {
  if (!formulas || typeof formulas !== "object" || Array.isArray(formulas) || !Object.keys(formulas).length) return "no formulas"
  const { right, of, notes } = tryOn(task.job, formulas)
  return right === of || [`${right} of ${of} tables right`, ...notes]
}

if (process.argv[1]?.endsWith("mark.mjs")) {
  for (const [job, { written }] of Object.entries(read("formulas.json"))) {
    const tried = written.map((one) => ({ ...one, now: tryOn(job, one.formulas) }))
    const all = (model) => { const mine = tried.filter((one) => one.model === model); return `${mine.filter((one) => one.now.right === one.now.of).length} of ${mine.length}` }
    const each = Object.entries(tables[job].ai_each_time).map(([model, s]) => `${model} ${[...s].filter((c) => c === "1").length} of ${s.length}`).join(", ")
    console.log(`${job.padEnd(9)} formulas right on all ${tables[job].tasks.length} tables: Haiku 5.5 ${all("Haiku 5.5")}, Opus 5.5 ${all("Opus 5.5")} | tables right when the AI does each one itself: ${each}`)
  }
}
