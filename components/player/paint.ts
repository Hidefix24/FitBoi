import type { Skin } from './skin'

/**
 * How much each vertex of the seamless skin belongs to a main muscle and to a helping one: two numbers from 0 to 1.
 * `share` has one number per muscle of the clip, the highest marks the main ones. `selected` is 0 for all muscles.
 */
export function paintMuscles(skin: Skin, share: number[], selected = 0) {
  const { triangles } = skin
  const count = skin.points.length / 3
  const top = Math.max(...share)
  const weights = new Float32Array(2 * count)
  const uses = new Float32Array(count)
  let start = 0
  skin.clip.header.counts.forEach((size, group) => {
    const visible = group > 0 && (selected === 0 || selected === group)
    const side = share[group - 1] === top ? 0 : 1
    for (let i = start; i < start + size; i++) {
      if (visible) weights[2 * triangles[i] + side]++
      uses[triangles[i]]++
    }
    start += size
  })
  for (let i = 0; i < 2 * count; i++) weights[i] /= Math.max(1, uses[i >> 1])
  // Spread along the skin only, so that the edge is a smooth line and a hand on the chest does not pick up its colour.
  const next = new Float32Array(2 * count)
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < triangles.length; i += 3) {
      for (let side = 0; side < 2; side++) {
        const sum = (weights[2 * triangles[i] + side] + weights[2 * triangles[i + 1] + side] + weights[2 * triangles[i + 2] + side]) / 3
        for (let j = 0; j < 3; j++) next[2 * triangles[i + j] + side] += sum
      }
    }
    for (let i = 0; i < 2 * count; i++) weights[i] = next[i] / Math.max(1, uses[i >> 1])
    next.fill(0)
  }
  return weights
}
