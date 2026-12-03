const API_URL = import.meta.env.VITE_API_URL || 'https://fuel-farm-api.onrender.com'

export async function sendFailureAlert({ to, subject, facilityName, formType, date, assetName, inspector, failures, details }) {
  if (!to || to.length === 0) return
  try {
    await fetch(`${API_URL}/api/alert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, facilityName, formType, date, assetName, inspector, failures, details }),
    })
  } catch (err) {
    console.warn('Failed to send alert email:', err.message)
  }
}
