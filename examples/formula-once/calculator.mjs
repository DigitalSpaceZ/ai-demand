// A small calculator for spreadsheet formulas, enough for what AIs write for these five jobs. There is no spreadsheet
// program on this PC that a script could use. Semantics follow Excel: dates are serial numbers, text is bigger than any
// number in a comparison, text in arithmetic is an error, and errors travel. `node formula.mjs` runs its own checks.
export class XlError extends Error { constructor(kind) { super(kind); this.kind = kind } }
const err = (kind) => { throw new XlError(kind) }
const DAY = 864e5, EPOCH = Date.UTC(1899, 11, 30)
export const serial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY)
const back = (n) => new Date(EPOCH + Math.floor(n) * DAY)
const valid = (y, m, d) => { const s = serial(y, m, d), b = back(s); return b.getUTCMonth() === m - 1 && b.getUTCDate() === d ? s : null }
// What Excel (Chinese or ISO settings) takes for a date when it is typed, pasted or put into DATEVALUE.
export function dateText(text) {
  const t = String(text).trim()
  let m = /^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})日?$/.exec(t)
  if (m) return valid(+m[1], +m[2], +m[3])
  m = /^(\d{4})[-/年](\d{1,2})月?$/.exec(t)
  if (m) return valid(+m[1], +m[2], 1)
  m = /^(\d{1,2})[-/](\d{4})$/.exec(t)
  if (m) return valid(+m[2], +m[1], 1)
  // "12-06" without a year is taken for this year.
  m = /^(\d{1,2})[-/](\d{1,2})$/.exec(t)
  return m ? valid(dateText.year, +m[1], +m[2]) : null
}
dateText.year = 2026

function tokens(source) {
  const out = []
  const rule = /\s*(?:(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?%?(?!:?\$?\d*:\$?\d))|"((?:[^"]|"")*)"|(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?)|(\$?[A-Z]{1,3}:\$?[A-Z]{1,3}|\$?\d+:\$?\d+)|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>(),;{}:]))/y
  let at = 0
  while (at < source.length) {
    rule.lastIndex = at
    const m = rule.exec(source)
    if (!m) {
      if (/^\s*$/.test(source.slice(at))) break
      throw new Error(`can't read "${source.slice(at, at + 20)}"`)
    }
    at = rule.lastIndex
    if (m[1] !== undefined) out.push({ t: "num", v: m[1].endsWith("%") ? +m[1].slice(0, -1) / 100 : +m[1] })
    else if (m[2] !== undefined) out.push({ t: "str", v: m[2].replace(/""/g, '"') })
    else if (m[3]) out.push({ t: "ref", v: m[3].replace(/\$/g, "") })
    else if (m[4]) out.push({ t: "cols", v: m[4].replace(/\$/g, "") })
    else if (m[5]) out.push({ t: "name", v: m[5].replace(/^_xlfn\./, "").replace(/^_xlws\./, "") })
    else out.push({ t: "op", v: m[6] })
  }
  return out
}

function parse(source) {
  const T = tokens(source.replace(/^\s*=/, "").replace(/，/g, ",").replace(/（/g, "(").replace(/）/g, ")").replace(/[“”]/g, '"'))
  let i = 0
  const peek = (v) => T[i]?.t === "op" && T[i].v === v
  const want = (v) => { if (!peek(v)) throw new Error(`expected ${v}, got ${T[i]?.v}`); i++ }
  const level = (next, ops) => () => {
    let a = next()
    while (T[i]?.t === "op" && ops.includes(T[i].v)) { const op = T[i++].v; a = { op, a, b: next() } }
    return a
  }
  const unary = () => {
    if (peek("-")) { i++; return { neg: unary() } }
    if (peek("+")) { i++; return { plus: unary() } }
    return atom()
  }
  const expr = level(level(level(level(level(unary, ["^"]), ["*", "/"]), ["+", "-"]), ["&"]), ["=", "<>", "<", ">", "<=", ">="])
  function atom() {
    const t = T[i++]
    if (!t) throw new Error("the formula ends too early")
    if (t.t === "num" || t.t === "str") return { v: t.v }
    if (t.t === "ref") return { ref: t.v }
    if (t.t === "cols") return { cols: t.v }
    if (t.t === "name") {
      if (!peek("(")) return /^true$/i.test(t.v) ? { v: true } : /^false$/i.test(t.v) ? { v: false } : { name: t.v }
      i++
      const args = []
      while (!peek(")")) {
        if (peek(",") || peek(";")) { args.push(null); i++; continue }
        args.push(expr())
        if (peek(",") || peek(";")) { i++; if (peek(")")) args.push(null) }
      }
      want(")")
      return { f: t.v.toUpperCase(), args }
    }
    if (t.v === "(") { const e = expr(); want(")"); return e }
    if (t.v === "{") {
      const rows = [[]]
      while (!peek("}")) {
        if (peek(",")) { i++; continue }
        if (peek(";")) { i++; rows.push([]); continue }
        rows.at(-1).push(expr())
      }
      want("}")
      return { array: rows }
    }
    throw new Error(`unexpected ${t.v}`)
  }
  const e = expr()
  if (i < T.length) throw new Error(`left over: ${T.slice(i).map((x) => x.v).join(" ")}`)
  return e
}

const colNumber = (name) => [...name].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0)
const colName = (c) => { let n = ""; for (let x = c; x > 0; x = Math.floor((x - 1) / 26)) n = String.fromCharCode(65 + ((x - 1) % 26)) + n; return n }
const cellOf = (ref) => { const m = /^([A-Z]+)(\d+)$/.exec(ref); return [colNumber(m[1]), +m[2]] }
const isArr = Array.isArray
const first = (v) => (isArr(v) ? v[0]?.[0] : v)
const throwing = (v) => { if (v instanceof XlError) throw v; return v }
const num = (value) => {
  const v = throwing(first(value))
  if (v === null || v === undefined) return 0
  if (typeof v === "number") return v
  if (typeof v === "boolean") return +v
  const t = String(v).trim()
  if (/^[-+]?(\d[\d,]*)?\.?\d+%?$/.test(t)) return t.endsWith("%") ? +t.slice(0, -1).replace(/,/g, "") / 100 : +t.replace(/,/g, "")
  return dateText(t) ?? err("#VALUE!")
}
const str = (value) => {
  const v = throwing(first(value))
  if (v === null || v === undefined) return ""
  return v === true ? "TRUE" : v === false ? "FALSE" : typeof v === "number" ? String(Math.round(v * 1e10) / 1e10) : String(v)
}
const truth = (value) => {
  const v = throwing(first(value))
  if (typeof v === "boolean") return v
  if (typeof v === "number") return v !== 0
  if (v === null || v === undefined) return false
  return /^true$/i.test(v) ? true : /^false$/i.test(v) ? false : err("#VALUE!")
}
const rank = (v) => (typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2)
function compare(op, x, y) {
  let [a, b] = [throwing(x), throwing(y)]
  if (a === null || a === undefined) a = typeof b === "string" ? "" : typeof b === "boolean" ? false : 0
  if (b === null || b === undefined) b = typeof a === "string" ? "" : typeof a === "boolean" ? false : 0
  const c = rank(a) !== rank(b) ? rank(a) - rank(b) : typeof a === "string" ? a.toLowerCase().localeCompare(b.toLowerCase()) : a - b
  return { "=": c === 0, "<>": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[op]
}
const keep = (f) => { try { return f() } catch (e) { if (e instanceof XlError) return e; throw e } }
/** One function over single values or whole ranges, as in an array formula. */
const lift = (f, ...xs) => {
  if (!xs.some(isArr)) return f(...xs)
  const R = Math.max(...xs.map((x) => (isArr(x) ? x.length : 1))), C = Math.max(...xs.map((x) => (isArr(x) ? x[0].length : 1)))
  const pick = (x, r, c) => (isArr(x) ? x[x.length === 1 ? 0 : r]?.[x[0].length === 1 ? 0 : c] : x)
  return Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => keep(() => f(...xs.map((x) => throwing(pick(x, r, c)))))))
}
const flat = (v) => (isArr(v) ? v.flat() : [v])
const nums = (vs) => vs.flatMap((v) => (isArr(v) ? v.flat().map(throwing).filter((x) => typeof x === "number") : [num(v)]))
/** A criterion as SUMIFS takes it: "<="&H1, ">0", "name", with * and ?. */
function matcher(criterion) {
  const want = throwing(first(criterion))
  const asNumber = (v) => (typeof v === "number" ? v : typeof v === "string" && /^[-+]?\d*\.?\d+$/.test(v.trim()) ? +v : null)
  if (typeof want === "number") return (v) => asNumber(v) === want
  if (typeof want === "boolean") return (v) => v === want
  if (want === null || want === undefined) return (v) => v === 0
  const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(want), op = m[1] ?? "=", text = m[2]
  const n = asNumber(text) ?? dateText(text)
  if (n !== null) return (v) => { const x = op === "=" || op === "<>" ? asNumber(v) : typeof v === "number" ? v : null; return x === null ? op === "<>" : compare(op, x, n) }
  if (text === "") return (v) => (op === "<>" ? v !== null && v !== undefined && v !== "" : op === "=" && (v === null || v === undefined || (m[1] === undefined && v === "")))
  const re = new RegExp(`^${text.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[\\s\\S]*").replace(/\?/g, ".")}$`, "i")
  return (v) => (op === "=" ? typeof v === "string" && re.test(v) : op === "<>" ? !(typeof v === "string" && re.test(v)) : typeof v === "string" && compare(op, v, text))
}
const shown = (n, form) => {
  const d = back(n), p = (x, l) => String(x).padStart(l, "0")
  if (/[ymd]/i.test(form)) return form.replace(/yyyy|yy|mm|m|dd|d/gi, (k) => ({ yyyy: d.getUTCFullYear(), yy: p(d.getUTCFullYear() % 100, 2), mm: p(d.getUTCMonth() + 1, 2), m: d.getUTCMonth() + 1, dd: p(d.getUTCDate(), 2), d: d.getUTCDate() })[k.toLowerCase()]).replace(/"/g, "")
  const m = /0(?:\.(0+))?/.exec(form)
  return m ? form.replace(m[0], n.toFixed(m[1]?.length ?? 0)).replace(/"/g, "") : String(n)
}
const months = (x, n, end) => { const d = back(num(x)), y = d.getUTCFullYear(), m = d.getUTCMonth() + num(n), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Math.round((Date.UTC(y, m, end ? last : Math.min(last, d.getUTCDate())) - EPOCH) / DAY) }
const rounded = (way) => (x, n) => { const k = 10 ** num(n), v = num(x); return (Math.sign(v) * way(Math.abs(v) * k)) / k }

/** Cells by name, "A2" -> a value or a formula. Formulas are worked out when somebody asks for them. */
export class Sheet {
  constructor(today) { Object.assign(this, { cells: new Map(), today, last: 1, busy: new Set(), done: new Map() }) }
  set(ref, v) { this.cells.set(ref, v); this.last = Math.max(this.last, cellOf(ref)[1]); return this }
  get(ref) {
    const v = this.cells.get(ref)
    if (typeof v !== "string" || !v.startsWith("=")) return v ?? null
    if (this.done.has(ref)) return this.done.get(ref)
    if (this.busy.has(ref)) return new XlError("circular")
    this.busy.add(ref)
    const out = keep(() => throwing(first(this.eval(parse(v), { "@": ref }))) ?? 0)
    this.busy.delete(ref)
    this.done.set(ref, out)
    return out
  }
  range(ref) {
    if (!ref.includes(":")) return throwing(this.get(ref))
    const [a, b] = ref.split(":").map(cellOf), end = Math.max(a[1], Math.min(b[1], Math.max(this.last, a[1])))
    return Array.from({ length: end - a[1] + 1 }, (_, r) => Array.from({ length: b[0] - a[0] + 1 }, (_, c) => this.get(colName(a[0] + c) + (a[1] + r))))
  }
  eval(e, env) {
    const go = (x) => (x === null || x === undefined ? null : this.eval(x, env))
    if (e.v !== undefined) return e.v
    if (e.ref) return this.range(e.ref)
    if (e.cols && /^\d/.test(e.cols)) return err("whole rows only inside ROW")
    if (e.cols) { const [a, b] = e.cols.split(":"); return this.range(`${a}1:${b}${this.last}`) }
    if (e.array) return e.array.map((r) => r.map(go))
    if (e.name) return e.name.toUpperCase() in env ? env[e.name.toUpperCase()] : err("#NAME?")
    if (e.neg) return lift((x) => -num(x), go(e.neg))
    if (e.plus) return go(e.plus)
    if (e.op) {
      const [a, b] = [go(e.a), go(e.b)]
      if (e.op === "&") return lift((x, y) => str(x) + str(y), a, b)
      if (["=", "<>", "<", ">", "<=", ">="].includes(e.op)) return lift((x, y) => compare(e.op, x, y), a, b)
      return lift((x, y) => { const p = num(x), q = num(y); if (e.op === "/" && q === 0) err("#DIV/0!"); return { "+": p + q, "-": p - q, "*": p * q, "/": p / q, "^": p ** q }[e.op] }, a, b)
    }
    const A = e.args, F = e.f, some = (v) => v !== null && v !== undefined
    const values = () => A.map(go).flatMap(flat).map(throwing)
    const logic = () => values().filter(some).map((x) => (typeof x === "string" ? err("#VALUE!") : truth(x)))
    const is = (test) => { const x = keep(() => go(A[0])); return isArr(x) ? x.map((r) => r.map(test)) : test(x) }
    const day = (f) => lift((x) => f(back(num(x))), go(A[0]))
    switch (F) {
      case "IF": {
        const c = go(A[0])
        if (isArr(c)) return lift((k, a, b) => (truth(k) ? a : b), c, A[1] ? go(A[1]) : 0, A.length > 2 ? go(A[2]) : false)
        return truth(c) ? (A[1] ? go(A[1]) : 0) : A.length > 2 ? (A[2] ? go(A[2]) : 0) : false
      }
      case "IFS": for (let k = 0; k < A.length; k += 2) if (truth(go(A[k]))) return go(A[k + 1]); return err("#N/A")
      case "IFERROR": { const x = keep(() => go(A[0])); return x instanceof XlError ? (A[1] ? go(A[1]) : 0) : isArr(x) ? x.map((r) => r.map((v) => (v instanceof XlError ? first(go(A[1])) : v))) : x }
      case "ISERROR": return is((v) => v instanceof XlError)
      case "ISNUMBER": return is((v) => typeof v === "number")
      case "ISTEXT": return is((v) => typeof v === "string")
      case "ISBLANK": return is((v) => v === null || v === undefined)
      case "LET": { const inner = { ...env }; for (let k = 0; k + 1 < A.length; k += 2) inner[A[k].name.toUpperCase()] = this.eval(A[k + 1], inner); return this.eval(A.at(-1), inner) }
      case "AND": return logic().every(Boolean)
      case "OR": return logic().some(Boolean)
      case "NOT": return lift((x) => !truth(x), go(A[0]))
      case "ROW": case "ROWS": case "COLUMN": case "COLUMNS": {
        const say = A[0]?.f === "INDIRECT" ? str(go(A[0].args[0])).replace(/\$/g, "") : A[0]?.ref ?? A[0]?.cols ?? env["@"]
        const [a, b = a] = say.split(":"), part = (x) => (F.startsWith("ROW") ? +(/\d+$/.exec(x)?.[0] ?? 1) : colNumber(/^[A-Z]+/.exec(x)?.[0] ?? "A"))
        const [from, to] = [part(a), part(b)], list = Array.from({ length: Math.abs(to - from) + 1 }, (_, k) => Math.min(from, to) + k)
        return F.endsWith("S") ? list.length : list.length === 1 ? list[0] : F === "ROW" ? list.map((x) => [x]) : [list]
      }
      case "CHAR": case "UNICHAR": return lift((x) => String.fromCodePoint(num(x)), go(A[0]))
      case "CODE": case "UNICODE": return lift((x) => str(x).codePointAt(0) ?? err("#VALUE!"), go(A[0]))
      case "ASC": return lift((x) => str(x).replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\u3000/g, " "), go(A[0]))
      case "NA": return err("#N/A")
      case "TRUE": return true
      case "FALSE": return false
      case "ISERR": return is((v) => v instanceof XlError && v.kind !== "#N/A")
      case "ISNA": return is((v) => v instanceof XlError && v.kind === "#N/A")
      case "SIGN": return lift((x) => Math.sign(num(x)), go(A[0]))
      case "PRODUCT": return nums(A.map(go)).reduce((a, b) => a * b, 1)
      case "AVERAGE": { const n = nums(A.map(go)); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : err("#DIV/0!") }
      case "LARGE": case "SMALL": { const n = nums([go(A[0])]).sort((a, b) => (F === "SMALL" ? a - b : b - a)); return n[num(go(A[1])) - 1] ?? err("#NUM!") }
      case "FIXED": return lift((x, n) => num(x).toFixed(num(n)), go(A[0]), A[1] ? go(A[1]) : 2)
      case "CEILING": return lift((x, k) => Math.ceil(num(x) / num(k) - 1e-9) * num(k), go(A[0]), A[1] ? go(A[1]) : 1)
      case "FLOOR": return lift((x, k) => Math.floor(num(x) / num(k) + 1e-9) * num(k), go(A[0]), A[1] ? go(A[1]) : 1)
      case "INDIRECT": return this.range(str(go(A[0])).replace(/\$/g, ""))
      case "INDEX": { const v = go(A[0]), r = num(go(A[1])), c = A[2] ? num(go(A[2])) : 0; return !isArr(v) ? v : v.length === 1 && !A[2] ? v[0][r - 1] : c === 0 && v[0].length > 1 ? [v[r - 1]] : throwing(v[r - 1]?.[(c || 1) - 1] ?? null) }
      case "MATCH": { const x = first(go(A[0])), v = flat(go(A[1])), k = v.findIndex((y) => !(y instanceof XlError) && some(y) && compare("=", x, y)); return k < 0 ? err("#N/A") : k + 1 }
      case "VLOOKUP": { const x = first(go(A[0])), v = go(A[1]), k = v.findIndex((r) => some(r[0]) && !(r[0] instanceof XlError) && compare("=", x, r[0])); return k < 0 ? err("#N/A") : throwing(v[k][num(go(A[2])) - 1]) }
      case "LOOKUP": { const x = num(go(A[0])), v = flat(go(A[1])), w = A[2] ? flat(go(A[2])) : v; let k = -1; v.forEach((y, n) => { if (typeof y === "number" && y <= x) k = n }); return k < 0 ? err("#N/A") : throwing(w[k]) }
      case "CHOOSE": return go(A[num(go(A[0]))])
      case "REPT": return lift((x, n) => str(x).repeat(num(n)), go(A[0]), go(A[1]))
      case "REPLACE": return lift((x, p, n, y) => str(x).slice(0, num(p) - 1) + str(y) + str(x).slice(num(p) - 1 + num(n)), go(A[0]), go(A[1]), go(A[2]), go(A[3]))
      case "EXACT": return lift((x, y) => str(x) === str(y), go(A[0]), go(A[1]))
      case "IFNA": { const x = keep(() => go(A[0])); return x instanceof XlError && x.kind === "#N/A" ? go(A[1]) : throwing(x) }
      case "N": { const x = first(go(A[0])); return typeof x === "number" ? x : x === true ? 1 : 0 }
      case "LEN": return lift((x) => str(x).length, go(A[0]))
      case "TRIM": return lift((x) => str(x).trim().replace(/ +/g, " "), go(A[0]))
      case "CLEAN": return lift((x) => str(x).replace(/[\u0000-\u001f]/g, ""), go(A[0]))
      case "UPPER": return lift((x) => str(x).toUpperCase(), go(A[0]))
      case "LOWER": return lift((x) => str(x).toLowerCase(), go(A[0]))
      case "LEFT": return lift((x, n) => str(x).slice(0, num(n)), go(A[0]), A[1] ? go(A[1]) : 1)
      case "RIGHT": return lift((x, n) => (num(n) ? str(x).slice(-num(n)) : ""), go(A[0]), A[1] ? go(A[1]) : 1)
      case "MID": return lift((x, p, n) => (num(p) < 1 || num(n) < 0 ? err("#VALUE!") : str(x).slice(num(p) - 1, num(p) - 1 + num(n))), go(A[0]), go(A[1]), go(A[2]))
      case "FIND": return lift((x, y, s) => { const k = str(y).indexOf(str(x), num(s) - 1); return k < 0 ? err("#VALUE!") : k + 1 }, go(A[0]), go(A[1]), A[2] ? go(A[2]) : 1)
      case "SEARCH": return lift((x, y, s) => { const k = str(y).toLowerCase().indexOf(str(x).toLowerCase(), num(s) - 1); return k < 0 ? err("#VALUE!") : k + 1 }, go(A[0]), go(A[1]), A[2] ? go(A[2]) : 1)
      case "SUBSTITUTE": return lift((x, a, b) => (str(a) === "" ? str(x) : str(x).split(str(a)).join(str(b))), go(A[0]), go(A[1]), go(A[2]))
      case "CONCAT": case "CONCATENATE": return values().map(str).join("")
      case "TEXTJOIN": { const d = str(go(A[0])), skip = truth(go(A[1])); return A.slice(2).map(go).flatMap(flat).map(str).filter((x) => !skip || x !== "").join(d) }
      case "VALUE": case "NUMBERVALUE": return lift(num, go(A[0]))
      case "DATEVALUE": return lift((x) => (typeof x === "number" ? err("#VALUE!") : dateText(str(x)) ?? err("#VALUE!")), go(A[0]))
      case "DATE": return lift((y, m, d) => Math.round((Date.UTC(num(y), num(m) - 1, num(d)) - EPOCH) / DAY), go(A[0]), go(A[1]), go(A[2]))
      case "YEAR": return day((d) => d.getUTCFullYear())
      case "MONTH": return day((d) => d.getUTCMonth() + 1)
      case "DAY": return day((d) => d.getUTCDate())
      case "EOMONTH": return lift((x, n) => months(x, n, true), go(A[0]), go(A[1]))
      case "EDATE": return lift((x, n) => months(x, n, false), go(A[0]), go(A[1]))
      case "DAYS": return lift((a, b) => num(a) - num(b), go(A[0]), go(A[1]))
      case "DATEDIF": return lift((a, b, u) => (str(u).toLowerCase() !== "d" ? err("only days are covered") : num(b) < num(a) ? err("#NUM!") : num(b) - num(a)), go(A[0]), go(A[1]), go(A[2]))
      case "WEEKDAY": return lift((x, k) => { const w = back(num(x)).getUTCDay(); return num(k) === 2 ? w || 7 : w + 1 }, go(A[0]), A[1] ? go(A[1]) : 1)
      case "TODAY": case "NOW": return this.today
      case "TEXT": return lift((x, f) => { const v = keep(() => num(x)); return v instanceof XlError ? str(x) : shown(v, str(f)) }, go(A[0]), go(A[1]))
      case "SUM": return nums(A.map(go)).reduce((a, b) => a + b, 0)
      case "MAX": { const n = nums(A.map(go)); return n.length ? Math.max(...n) : 0 }
      case "MIN": { const n = nums(A.map(go)); return n.length ? Math.min(...n) : 0 }
      case "COUNT": return A.map(go).flatMap(flat).filter((x) => typeof x === "number").length
      case "COUNTA": return A.map(go).flatMap(flat).filter(some).length
      case "COUNTBLANK": return flat(go(A[0])).filter((x) => !some(x) || x === "").length
      case "ABS": return lift((x) => Math.abs(num(x)), go(A[0]))
      case "INT": return lift((x) => Math.floor(num(x)), go(A[0]))
      case "ROUND": return lift(rounded((v) => Math.round(v + 1e-9)), go(A[0]), A[1] ? go(A[1]) : 0)
      case "ROUNDUP": return lift(rounded((v) => Math.ceil(v - 1e-9)), go(A[0]), A[1] ? go(A[1]) : 0)
      case "ROUNDDOWN": case "TRUNC": return lift(rounded((v) => Math.floor(v + 1e-9)), go(A[0]), A[1] ? go(A[1]) : 0)
      case "MOD": return lift((a, b) => num(a) - num(b) * Math.floor(num(a) / num(b)), go(A[0]), go(A[1]))
      case "SUMPRODUCT": { const one = (v) => (typeof throwing(v) === "number" ? v : 0); const xs = A.map(go); return flat(xs.length === 1 ? xs[0] : lift((...v) => v.reduce((a, b) => a * one(b), 1), ...xs)).reduce((s, v) => s + one(v), 0) }
      case "COUNTIF": case "COUNTIFS": { const on = []; for (let k = 0; k < A.length; k += 2) on.push([flat(go(A[k])), matcher(go(A[k + 1]))]); return on[0][0].filter((_, n) => on.every(([v, ok]) => ok(v[n]))).length }
      case "SUMIF": { const v = flat(go(A[0])), ok = matcher(go(A[1])), s = A[2] ? flat(go(A[2])) : v; return v.reduce((sum, x, n) => sum + (ok(x) && typeof throwing(s[n]) === "number" ? s[n] : 0), 0) }
      case "SUMIFS": case "MAXIFS": case "MINIFS": {
        const s = flat(go(A[0])), on = []
        for (let k = 1; k < A.length; k += 2) on.push([flat(go(A[k])), matcher(go(A[k + 1]))])
        const n = s.filter((_, k) => on.every(([v, ok]) => ok(v[k]))).map(throwing).filter((v) => typeof v === "number")
        return F === "SUMIFS" ? n.reduce((a, b) => a + b, 0) : !n.length ? 0 : F === "MAXIFS" ? Math.max(...n) : Math.min(...n)
      }
      default: throw new Error(`${F} isn't covered by this calculator`)
    }
  }
}

/** "=C2-$H$1", written for row 2, as it reads in row r after filling down. Absolute parts stay, text in quotes too. */
export const fillDown = (formula, from, to) => formula.split(/("(?:[^"]|"")*")/).map((part, k) => (k % 2 ? part : part.replace(/(\$?[A-Z]{1,3})(\$?)(\d+)(?![\w(.])/g, (m, c, fixed, r) => (fixed ? m : `${c}${+r + to - from}`)))).join("")

if (process.argv[1]?.endsWith("calculator.mjs")) {
  const s = new Sheet(serial(2026, 12, 19)).set("A1", "x").set("A2", "2027-06").set("A3", serial(2027, 3, 1)).set("B2", 5).set("B3", 7).set("B4", "x").set("C2", "ab")
  let bad = 0, n = 0
  const t = (f, want) => {
    n++
    s.set("Z9", f)
    s.done.clear()
    const got = keep(() => s.get("Z9")), g = got instanceof XlError ? got.kind : got
    if (JSON.stringify(g) !== JSON.stringify(want)) { bad++; console.log("WRONG", f, "got", g, "want", want) }
  }
  t("=1+2*3", 7); t("=-2^2", 4); t('="a"&1', "a1"); t("=SUM(B2:B4)", 12); t('=SUMIF(B2:B4,">5")', 7)
  t('=IF(LEN(A2)=7,EOMONTH(DATEVALUE(A2&"-01"),0),A2)', serial(2027, 6, 30)); t("=A2>TODAY()", true); t("=A3-TODAY()", 72)
  t("=B4+1", "#VALUE!"); t('=IFERROR(B4+1,"bad")', "bad"); t("=SUMPRODUCT((B2:B3>5)*(B2:B3))", 7); t("=SUMPRODUCT(--(B2:B3>5),B2:B3)", 7)
  t('=COUNTIFS(B2:B4,">="&5,B2:B4,"<"&7)', 1); t('=TEXT(A3,"yyyy-mm-dd")', "2027-03-01"); t("=LET(x,2,y,x+1,x*y)", 6); t('=SUBSTITUTE("1.2kW","kW","")*1000', 1200)
  t('=ISNUMBER(SEARCH("KW","1.2kW"))', true); t("=MAX(0,-3)", 0); t("=ROUND(2.345,2)", 2.35); t("=DATE(2027,1,31)-DATE(2026,12,31)", 31); t("=COUNT(B2:B4)", 2)
  t("=1/0", "#DIV/0!"); t('=IF("x"<=90,"a","b")', "b"); t("=DATE(LEFT(A2,4),MID(A2,6,2)+1,0)", serial(2027, 6, 30)); t("=SUM(IF(B2:B3>5,1,0))", 1); t("=MAX(IF(B2:B3<7,B2:B3))", 5)
  t("=AND(B2>1,B3>1)", true); t("=LEN(A3)", 5); t("=A9", 0); t('=A9=""', true); t('=COUNTIF(B2:B4,"x")', 1); t('=SUMIFS(B2:B4,B2:B4,"<>5")', 7); t('=SUMPRODUCT(--(ROW($1:$14)>10))', 4); t('=SUM(ROW(INDIRECT("1:4")))', 10); t('=VLOOKUP(7,B2:C4,1,FALSE)', 7); t('=IF(SUMPRODUCT(--ISNUMBER(SEARCH(TEXT(DATE(2026,12,21)-ROW($1:$14),"mm-dd"),"11-22, 12-08")))=0,"call","")', ""); t('="12/2026"+0', serial(2026, 12, 1)); t('=SUM(INDEX(B2:C4,2,1))', 7); t('=ROW(A5)', 5)
  if (fillDown('=IF($C2<=$H$1+90,"见A2",B2)', 2, 17) !== '=IF($C17<=$H$1+90,"见A2",B17)') { bad++; console.log("WRONG fillDown", fillDown('=IF($C2<=$H$1+90,"见A2",B2)', 2, 17)) }
  console.log(bad ? `${bad} of ${n} wrong` : `${n} checks, all as Excel does it`)
}
