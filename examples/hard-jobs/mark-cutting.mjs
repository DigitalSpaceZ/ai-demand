// Right when every piece is cut once, no bar is longer than 600 and at most one bar more is used than the least possible.
export default (plan, { pieces, least }) => {
  const faults = [], left = [...pieces]
  for (const piece of plan.flat().map(Number)) { const at = left.indexOf(piece); at < 0 ? faults.push(`a piece of ${piece} too many`) : left.splice(at, 1) }
  if (left.length) faults.push(`${left.length} pieces are missing`)
  plan.forEach((bar, i) => { const sum = [bar].flat().reduce((a, b) => a + Number(b), 0); if (sum > 600) faults.push(`bar ${i + 1} adds up to ${sum}`) })
  if (plan.length > least + 1) faults.push(`${plan.length} bars where ${least} would do`)
  return faults
}
