// Right when the route exists, takes as little time as any, and the minutes add up. The table is read from the question itself.
import fs from "node:fs"
const { ask } = JSON.parse(fs.readFileSync(new URL("./metro-tricky.json", import.meta.url), "utf8"))
const ways = new Map(), join = (a, b, minutes) => { for (const [x, y] of [[a, b], [b, a]]) ways.set(x, [...(ways.get(x) ?? []), [y, minutes]]) }
for (const line of ask.split("\n")) {
  const ride = /^(\d)号线：(.+)$/.exec(line), walk = /^(\S+?)：(\d)号线 ⇄ (\d)号线，步行(\d+)分钟/.exec(line)
  if (walk) join(`${walk[1]}@${walk[2]}`, `${walk[1]}@${walk[3]}`, Number(walk[4]))
  else if (ride) ride[2].split(/ -(\d+)分钟- /).forEach((part, i, all) => { if (i % 2) join(`${all[i - 1]}@${ride[1]}`, `${all[i + 1]}@${ride[1]}`, Number(part)) })
}
const name = (stop) => stop.split("@")[0]
export function fastest(from, to) {
  const minutes = new Map([...ways.keys()].filter((stop) => name(stop) === from).map((stop) => [stop, 0])), open = new Set(minutes.keys())
  while (open.size) {
    const stop = [...open].reduce((a, b) => (minutes.get(b) < minutes.get(a) ? b : a))
    if (name(stop) === to) return minutes.get(stop)
    open.delete(stop)
    for (const [next, cost] of ways.get(stop)) if (minutes.get(stop) + cost < (minutes.get(next) ?? Infinity)) { minutes.set(next, minutes.get(stop) + cost); open.add(next) }
  }
}
export default ({ minutes, route }, { from, to }) => {
  const stops = route.map((stop) => String(stop).replace(/[「」\s]/g, "").replace("＠", "@").replace(/号线$/, ""))
  if (name(stops[0]) !== from || name(stops.at(-1)) !== to) return "it starts or ends at the wrong station"
  let sum = 0
  for (let i = 1; i < stops.length; i++) {
    const step = ways.get(stops[i - 1])?.find(([next]) => next === stops[i])
    if (!step) return `there is no way from ${stops[i - 1]} to ${stops[i]}`
    sum += step[1]
  }
  const best = fastest(from, to)
  return sum > best ? `its route takes ${sum} minutes, the fastest ${best}` : Number(minutes) === sum || `it says ${minutes} minutes, its own route takes ${sum}`
}
