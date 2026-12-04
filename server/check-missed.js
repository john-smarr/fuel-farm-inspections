// Standalone script for Render Cron Job — checks for missed daily inspections
// Runs every 15 minutes. For each user, checks if the current time in their
// configured timezone has passed their alert time. Only sends once per day.

import sgMail from '@sendgrid/mail'
import admin from 'firebase-admin'

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@livelyteams.com'
const FROM_NAME = process.env.FROM_NAME || 'Fuel Farm Inspector'

const firebaseConfig = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : null

if (!firebaseConfig) {
  console.error('FIREBASE_SERVICE_ACCOUNT env var is required')
  process.exit(1)
}

admin.initializeApp({ credential: admin.credential.cert(firebaseConfig) })
sgMail.setApiKey(SENDGRID_API_KEY)

const db = admin.firestore()

// Get current date and time in a specific timezone
function getNowInTimezone(tz) {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  })
  const parts = {}
  formatter.formatToParts(now).forEach(p => { parts[p.type] = p.value })
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    hour: parseInt(parts.hour, 10),
    minute: parseInt(parts.minute, 10),
    timeStr: `${parts.hour}:${parts.minute.padStart(2, '0')}`,
  }
}

// Check if current time is within the 15-min window after the configured alert time
function shouldSendNow(alertTime, timezone) {
  const { hour, minute } = getNowInTimezone(timezone)
  const [alertH, alertM] = alertTime.split(':').map(Number)
  const nowMinutes = hour * 60 + minute
  const alertMinutes = alertH * 60 + alertM
  // Send if we're 0-14 minutes past the alert time
  const diff = nowMinutes - alertMinutes
  return diff >= 0 && diff < 15
}

console.log(`Checking missed inspections (UTC: ${new Date().toISOString()})...`)

const usersSnap = await db.collection('users').listDocuments()
let totalMissing = 0
let totalEmails = 0

for (const userDoc of usersSnap) {
  const uid = userDoc.id

  const settingsSnap = await db.doc(`users/${uid}/settings/app`).get()
  const settings = settingsSnap.exists ? settingsSnap.data() : {}
  const recipients = settings.emailRecipients || []
  if (recipients.length === 0) continue

  const timezone = settings.missedAlertTimezone || 'America/New_York'
  const alertTime = settings.missedAlertTime || '10:00'

  // Check if it's time to send for this user
  if (!shouldSendNow(alertTime, timezone)) {
    continue
  }

  const { dateStr } = getNowInTimezone(timezone)

  // Check if we already sent today (prevent duplicates from multiple cron runs)
  if (settings.lastMissedAlertDate === dateStr) {
    continue
  }

  const facilitiesSnap = await db.collection(`users/${uid}/facilities`).get()
  let userHasMissing = false

  for (const facDoc of facilitiesSnap.docs) {
    const facility = facDoc.data()
    const assets = facility.assets || []
    if (assets.length === 0) continue

    const missingAssets = []

    for (const asset of assets) {
      const docId = `${facility.id}_${asset.id}_${dateStr}`
      const inspSnap = await db.doc(`users/${uid}/dailyInspections/${docId}`).get()
      if (!inspSnap.exists) {
        missingAssets.push(asset)
      }
    }

    if (missingAssets.length === 0) continue
    totalMissing += missingAssets.length
    userHasMissing = true

    const assetList = missingAssets.map(a => {
      const typeLabel = a.type === 'tank' ? 'Tank' : 'Truck'
      return `<tr><td style="padding:6px 12px;border-bottom:1px solid #fee2e2;color:#dc2626;font-weight:600;">${a.name}</td><td style="padding:6px 12px;border-bottom:1px solid #fee2e2;color:#333;">${typeLabel}${a.fuelType ? ' · ' + a.fuelType : ''}</td></tr>`
    }).join('')

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: #ef4444; padding: 16px 24px;">
          <h1 style="margin: 0; font-size: 20px; color: #fff; font-weight: 700;">Missed Daily Inspection</h1>
        </div>
        <div style="padding: 24px; color: #333;">
          <p style="margin: 0 0 8px; color: #dc2626; font-weight: 600; font-size: 15px;">
            ${missingAssets.length} asset${missingAssets.length !== 1 ? 's' : ''} at ${facility.name} ha${missingAssets.length !== 1 ? 've' : 's'} not been inspected today.
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f9fafb;">
            <tr><td style="padding:8px 12px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Date</td><td style="padding:8px 12px;font-weight:600;border-bottom:1px solid #e5e7eb;">${dateStr}</td></tr>
            <tr><td style="padding:8px 12px;color:#6b7280;">Facility</td><td style="padding:8px 12px;font-weight:600;">${facility.name} (${facility.facilityId})</td></tr>
          </table>
          <h3 style="color: #dc2626; margin: 16px 0 8px; font-size: 15px; font-weight: 700;">Missing Inspections</h3>
          <table style="width: 100%; border-collapse: collapse; background: #fef2f2;">
            ${assetList}
          </table>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af; margin: 0;">Sent by Fuel Farm Inspector — daily check at ${alertTime} ${timezone.split('/')[1].replace('_', ' ')}</p>
        </div>
      </div>
    `

    await sgMail.send({
      to: recipients,
      from: { email: FROM_EMAIL, name: FROM_NAME },
      subject: `[MISSED] Daily Inspection — ${facility.name} — ${dateStr}`,
      html,
    })
    totalEmails++
    console.log(`Alert sent for ${facility.name}: ${missingAssets.length} missing`)
  }

  // Mark as sent today so we don't send duplicates
  if (userHasMissing) {
    await db.doc(`users/${uid}/settings/app`).set(
      { lastMissedAlertDate: dateStr },
      { merge: true }
    )
  }
}

console.log(`Done. Missing: ${totalMissing}, Emails sent: ${totalEmails}`)
process.exit(0)
