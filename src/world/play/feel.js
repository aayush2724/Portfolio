// How strongly the wheel and the camera answer. 1 is normal, and each visitor can have it calmer or quicker.
const KEY = "aayush-island-feel"
export const FEEL = { steer: 1, look: 1 }
export const RANGE = [0.5, 2]
const valid = (v) => (v >= RANGE[0] && v <= RANGE[1] ? v : 1)

export function savedFeel() {
  try {
    const { steer, look } = JSON.parse(localStorage.getItem(KEY)) || FEEL
    return { steer: valid(steer), look: valid(look) }
  } catch {
    return { ...FEEL }
  }
}
export function saveFeel(feel) {
  try {
    localStorage.setItem(KEY, JSON.stringify(feel))
  } catch {
    /* The choice lasts for this session only. */
  }
}
