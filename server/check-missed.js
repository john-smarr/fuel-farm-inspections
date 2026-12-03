// Standalone script for Render Cron Job — checks for missed daily inspections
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
const today = new Date()
const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

console.log(`Checking missed inspections for ${dateStr}...`)

const usersSnap = await db.collection('users').listDocuments()
let totalMissing = 0
let totalEmails = 0

for (const userDoc of usersSnap) {
  const uid = userDoc.id

  const settingsSnap = await db.doc(`users/${uid}/settings/app`).get()
  const settings = settingsSnap.exists ? settingsSnap.data() : {}
  const recipients = settings.emailRecipients || []
  if (recipients.length === 0) continue

  const facilitiesSnap = await db.collection(`users/${uid}/facilities`).get()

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

    await sgMail.send({
      to: recipients,
      from: { email: FROM_EMAIL, name: FROM_NAME },
      subject: `[MISSED] Daily Inspection — ${facility.name} — ${dateStr}`,
      html,
    })
    totalEmails++
    console.log(`Alert sent for ${facility.name}: ${missingAssets.length} missing`)
  }
}

console.log(`Done. Missing: ${totalMissing}, Emails sent: ${totalEmails}`)
process.exit(0)
