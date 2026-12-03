import express from 'express'
import cors from 'cors'
import sgMail from '@sendgrid/mail'
import admin from 'firebase-admin'

// ─── Config ─────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@livelyteams.com'
const FROM_NAME = process.env.FROM_NAME || 'Fuel Farm Inspector'

// Firebase Admin — uses GOOGLE_APPLICATION_CREDENTIALS env var or inline JSON
const firebaseConfig = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : null

if (firebaseConfig) {
  admin.initializeApp({ credential: admin.credential.cert(firebaseConfig) })
} else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  admin.initializeApp()
} else {
  console.warn('No Firebase credentials — missed inspection checker will not work')
}

sgMail.setApiKey(SENDGRID_API_KEY)

const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))

// ─── Health check ───────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'fuel-farm-api' })
})

// ─── POST /api/alert — Send failure/red-item alert email ────────────────────

app.post('/api/alert', async (req, res) => {
  try {
    const { to, subject, facilityName, formType, date, assetName, inspector, failures, details } = req.body

    if (!to || !to.length) return res.status(400).json({ error: 'No recipients' })
    if (!subject) return res.status(400).json({ error: 'No subject' })

    const f = (v) => v || '—'
    const failureList = (failures || []).map(fi => `<tr><td style="padding:6px 12px;border-bottom:1px solid #fee2e2;color:#dc2626;font-weight:600;">${fi.label}</td><td style="padding:6px 12px;border-bottom:1px solid #fee2e2;color:#333;">${fi.note || 'Failed'}</td></tr>`).join('')
    const detailList = (details || []).map(di => `<li style="margin-bottom:4px;">${di}</li>`).join('')

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <div style="background: #f59e0b; padding: 16px 24px;">
          <h1 style="margin: 0; font-size: 20px; color: #111827; font-weight: 700;">Fuel Farm Inspector Alert</h1>
        </div>
        <div style="padding: 24px; color: #333;">
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; background: #f9fafb; border-radius: 8px;">
            <tr><td style="padding:8px 12px;color:#6b7280;width:100px;border-bottom:1px solid #e5e7eb;">Facility</td><td style="padding:8px 12px;font-weight:600;border-bottom:1px solid #e5e7eb;">${f(facilityName)}</td></tr>
            <tr><td style="padding:8px 12px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Form</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${f(formType)}</td></tr>
            <tr><td style="padding:8px 12px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Asset</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${f(assetName)}</td></tr>
            <tr><td style="padding:8px 12px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Date</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${f(date)}</td></tr>
            <tr><td style="padding:8px 12px;color:#6b7280;">Inspector</td><td style="padding:8px 12px;">${f(inspector)}</td></tr>
          </table>
          ${failureList ? `
            <h3 style="color: #dc2626; margin: 0 0 8px; font-size: 15px; font-weight: 700;">Failed Items</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; background: #fef2f2; border-radius: 8px;">
              ${failureList}
            </table>
          ` : ''}
          ${detailList ? `
            <h3 style="color: #b45309; margin: 16px 0 8px; font-size: 15px; font-weight: 700;">Details</h3>
            <ul style="padding-left: 20px; color: #333; font-size: 14px;">${detailList}</ul>
          ` : ''}
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af; margin: 0;">Sent by Fuel Farm Inspector</p>
        </div>
      </div>
    `

    const msg = {
      to,
      from: { email: FROM_EMAIL, name: FROM_NAME },
      subject,
      html,
    }

    await sgMail.send(msg)
    console.log(`Alert sent to ${to.join(', ')}: ${subject}`)
    res.json({ sent: true })
  } catch (err) {
    console.error('Alert email error:', err?.response?.body || err.message)
    res.status(500).json({ error: 'Failed to send email' })
  }
})

// ─── GET /api/check-missed — Scheduled: check for missing daily inspections ─

app.get('/api/check-missed', async (req, res) => {
  if (!admin.apps.length) {
    return res.status(500).json({ error: 'Firebase not configured' })
  }

  try {
    const db = admin.firestore()
    const today = new Date()
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

    // Get all users
    const usersSnap = await db.collection('users').listDocuments()
    let totalMissing = 0
    let totalEmails = 0

    for (const userDoc of usersSnap) {
      const uid = userDoc.id

      // Get user's settings for email recipients
      const settingsSnap = await db.doc(`users/${uid}/settings/app`).get()
      const settings = settingsSnap.exists ? settingsSnap.data() : {}
      const recipients = settings.emailRecipients || []
      if (recipients.length === 0) continue

      // Get all facilities for this user
      const facilitiesSnap = await db.collection(`users/${uid}/facilities`).get()

      for (const facDoc of facilitiesSnap.docs) {
        const facility = facDoc.data()
        const assets = facility.assets || []
        if (assets.length === 0) continue

        const missingAssets = []

        for (const asset of assets) {
          // Check if daily inspection exists for this asset today
          const docId = `${facility.id}_${asset.id}_${dateStr}`
          const inspSnap = await db.doc(`users/${uid}/dailyInspections/${docId}`).get()
          if (!inspSnap.exists) {
            missingAssets.push(asset)
          }
        }

        if (missingAssets.length === 0) continue
        totalMissing += missingAssets.length

        const assetList = missingAssets.map(a => {
          const typeLabel = a.type === 'tank' ? 'Tank' : 'Truck'
          return `<li style="margin-bottom:4px"><strong>${a.name}</strong> (${typeLabel}${a.fuelType ? ' · ' + a.fuelType : ''})</li>`
        }).join('')

        const html = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #ef4444; padding: 16px 24px; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 18px; color: #fff;">Missed Daily Inspection</h1>
            </div>
            <div style="background: #1f2937; padding: 24px; color: #d1d5db; border-radius: 0 0 8px 8px;">
              <p style="margin: 0 0 8px; color: #fca5a5; font-weight: 600;">
                ${missingAssets.length} asset${missingAssets.length !== 1 ? 's' : ''} at ${facility.name} ${missingAssets.length !== 1 ? 'have' : 'has'} not been inspected today.
              </p>
              <p style="margin: 0 0 16px; color: #9ca3af; font-size: 14px;">
                Date: ${dateStr} &nbsp;·&nbsp; Facility: ${facility.name} (${facility.facilityId})
              </p>
              <h3 style="color: #ef4444; margin: 0 0 8px; font-size: 14px;">Missing Inspections</h3>
              <ul style="padding-left: 20px; color: #d1d5db; font-size: 14px;">${assetList}</ul>
              <hr style="border: none; border-top: 1px solid #374151; margin: 20px 0;" />
              <p style="font-size: 12px; color: #6b7280; margin: 0;">Sent by Fuel Farm Inspector — daily check at 10:15 AM</p>
            </div>
          </div>
        `

        const msg = {
          to: recipients,
          from: { email: FROM_EMAIL, name: FROM_NAME },
          subject: `[MISSED] Daily Inspection — ${facility.name} — ${dateStr}`,
          html,
        }

        await sgMail.send(msg)
        totalEmails++
        console.log(`Missed inspection alert sent for ${facility.name}: ${missingAssets.length} missing`)
      }
    }

    res.json({ checked: true, date: dateStr, missingAssets: totalMissing, emailsSent: totalEmails })
  } catch (err) {
    console.error('Missed inspection check error:', err.message)
    res.status(500).json({ error: 'Check failed', message: err.message })
  }
})

// ─── Start ──────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Fuel Farm API running on port ${PORT}`)
})
