// ASTM D1250 Table 5B — API Gravity correction to 60°F for refined products
// Uses iterative density correction with thermal expansion coefficients

const K0 = 346.4228
const K1 = 0.4388

export function correctApiGravity(observedApi, observedTempF) {
  if (observedApi == null || observedTempF == null) return null
  if (observedApi <= 0 || observedApi > 100) return null

  // Convert observed API to relative density
  const rhoObs = 141.5 / (131.5 + observedApi)
  const deltaT = observedTempF - 60.0

  // If already at 60°F, no correction needed
  if (Math.abs(deltaT) < 0.01) return Math.round(observedApi * 10) / 10

  // Iteratively solve for density at 60°F
  let rho60 = rhoObs
  for (let i = 0; i < 20; i++) {
    const alpha = K0 / (rho60 * rho60) + K1 / rho60
    const ctl = Math.exp(-alpha * deltaT * (1 + 0.8 * alpha * deltaT))
    const rho60New = rhoObs / ctl
    if (Math.abs(rho60New - rho60) < 0.000001) break
    rho60 = rho60New
  }

  const correctedApi = 141.5 / rho60 - 131.5
  return Math.round(correctedApi * 10) / 10
}

export function apiGravityDifference(correctedApi, bolApi) {
  if (correctedApi == null || bolApi == null) return null
  return Math.round(Math.abs(correctedApi - bolApi) * 10) / 10
}

export function isApiGravityWithinRange(correctedApi, bolApi) {
  const diff = apiGravityDifference(correctedApi, bolApi)
  if (diff == null) return null
  return diff <= 1.0
}
