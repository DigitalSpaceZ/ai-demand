// Right when a month for 32 nurses keeps all nine rules. 早 is the early shift, 中 the late one, 夜 the night, 休 a day off.
const NEED = { 早: 8, 中: 5, 夜: 4 }, APART = [[3, 18], [8, 21]]
export default (plan, { leave }) => {
  const faults = [], at = Array.from({ length: 33 }, () => Array(31).fill("休"))
  for (let d = 1; d <= 30; d++) {
    const day = plan[d], seen = new Set()
    if (!day) { faults.push(`day ${d} is missing`); continue }
    for (const [shift, need] of Object.entries(NEED)) {
      const list = (day[shift] ?? []).map(Number)
      if (list.length !== need) faults.push(`day ${d} ${shift}: ${list.length} nurses instead of ${need}`)
      if (list.filter((x) => x <= 16).length < 2) faults.push(`day ${d} ${shift}: fewer than 2 senior nurses`)
      for (const [a, b] of APART) if (list.includes(a) && list.includes(b)) faults.push(`day ${d} ${shift}: ${a} and ${b} together`)
      for (const x of list) {
        if (!(x >= 1 && x <= 32)) { faults.push(`day ${d}: there is no nurse ${x}`); continue }
        if (seen.has(x)) faults.push(`day ${d}: ${x} has two shifts`)
        seen.add(x)
        at[x][d] = shift
      }
    }
  }
  for (let x = 1; x <= 32; x++) {
    const row = at[x].slice(1), work = row.filter((s) => s !== "休").length, nights = row.filter((s) => s === "夜").length
    if (work < 14 || work > 18) faults.push(`nurse ${x} works ${work} days`)
    if (x >= 27 ? nights : nights < 3 || nights > 6) faults.push(`nurse ${x} has ${nights} nights`)
    let run = 0
    row.forEach((s, i) => {
      run = s === "休" ? 0 : run + 1
      if (run === 6) faults.push(`nurse ${x} works 6 days on end, up to day ${i + 1}`)
      if (s === "夜" && (row[i + 1] ?? "休") + (row[i + 2] ?? "休") !== "休休") faults.push(`nurse ${x}: no two days off after the night of day ${i + 1}`)
      if (s === "中" && row[i + 1] === "早") faults.push(`nurse ${x}: early shift after the late one of day ${i + 1}`)
      if (s !== "休" && leave[x - 1].includes(i + 1)) faults.push(`nurse ${x} works on a day off, day ${i + 1}`)
    })
  }
  return faults
}
