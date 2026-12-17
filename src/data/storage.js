import { db, auth } from './firebase'
import {
  collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where,
  writeBatch
} from 'firebase/firestore'

// ─── User Profile / Roles ──────────────────────────────────────────────────

let _userProfile = null // { role: 'admin'|'worker', adminUid?: string }

export function getUserProfile() { return _userProfile }
export function isWorker() { return _userProfile?.role === 'worker' }
export function isAdmin() { return !_userProfile || _userProfile?.role === 'admin' }

export async function loadUserProfile() {
  const myUid = auth.currentUser?.uid
  if (!myUid) { _userProfile = null; return null }

  const profileSnap = await getDoc(doc(db, 'users', myUid, 'profile'))
  if (profileSnap.exists()) {
    _userProfile = profileSnap.data()
  } else {
    _userProfile = { role: 'admin' }
  }
  return _userProfile
}

export function clearUserProfile() { _userProfile = null }

// ─── Helpers ────────────────────────────────────────────────────────────────

function uid() {
  // Workers access their admin's data
  if (_userProfile?.role === 'worker' && _userProfile?.adminUid) {
    return _userProfile.adminUid
  }
  return auth.currentUser?.uid
}

function userDoc(path) {
  return doc(db, 'users', uid(), ...path.split('/'))
}

function userCollection(path) {
  return collection(db, 'users', uid(), ...path.split('/'))
}

// ─── UUID helper ────────────────────────────────────────────────────────────

export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

// ─── Facilities ─────────────────────────────────────────────────────────────

export async function getFacilities() {
  const snap = await getDocs(userCollection('facilities'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function saveFacility(facility) {
  await setDoc(userDoc(`facilities/${facility.id}`), facility)
}

export async function deleteFacility(id) {
  await deleteDoc(userDoc(`facilities/${id}`))
  // Clear active if deleted
  const activeId = await getActiveFacilityId()
  if (activeId === id) {
    await setActiveFacilityId(null)
  }
}

// ─── Active Facility ────────────────────────────────────────────────────────

export async function getActiveFacilityId() {
  const snap = await getDoc(userDoc('settings/activeFacility'))
  return snap.exists() ? snap.data().id : null
}

export async function setActiveFacilityId(id) {
  if (id) {
    await setDoc(userDoc('settings/activeFacility'), { id })
  } else {
    await deleteDoc(userDoc('settings/activeFacility'))
  }
}

// ─── Daily Inspections ──────────────────────────────────────────────────────

function dailyDocId(facilityId, assetId, date) {
  return `${facilityId}_${assetId}_${date}`
}

export async function saveDailyInspection(inspection) {
  const docId = dailyDocId(inspection.facilityId, inspection.assetId, inspection.date)
  await setDoc(userDoc(`dailyInspections/${docId}`), {
    ...inspection,
    submittedBy: auth.currentUser?.uid,
    submittedByName: auth.currentUser?.displayName || auth.currentUser?.email,
  })
}

export async function getDailyInspection(facilityId, assetId, date) {
  const snap = await getDoc(userDoc(`dailyInspections/${dailyDocId(facilityId, assetId, date)}`))
  return snap.exists() ? snap.data() : null
}

export async function deleteDailyInspection(facilityId, assetId, date) {
  await deleteDoc(userDoc(`dailyInspections/${dailyDocId(facilityId, assetId, date)}`))
}

export async function getDailyInspectionsForMonth(facilityId, yearMonth) {
  const q = query(
    userCollection('dailyInspections'),
    where('facilityId', '==', facilityId)
  )
  const snap = await getDocs(q)
  const result = {}
  snap.docs.forEach(d => {
    const data = d.data()
    if (data.date && data.date.startsWith(yearMonth)) {
      if (!result[data.date]) result[data.date] = []
      result[data.date].push(data)
    }
  })
  return result
}

// ─── Monthly Inspections ────────────────────────────────────────────────────

function monthlyDocId(facilityId, assetId, yearMonth) {
  return `${facilityId}_${assetId}_${yearMonth}`
}

export async function saveMonthlyInspection(inspection) {
  const docId = monthlyDocId(inspection.facilityId, inspection.assetId, inspection.yearMonth)
  await setDoc(userDoc(`monthlyInspections/${docId}`), {
    ...inspection,
    submittedBy: auth.currentUser?.uid,
    submittedByName: auth.currentUser?.displayName || auth.currentUser?.email,
  })
}

export async function getMonthlyInspection(facilityId, assetId, yearMonth) {
  const snap = await getDoc(userDoc(`monthlyInspections/${monthlyDocId(facilityId, assetId, yearMonth)}`))
  return snap.exists() ? snap.data() : null
}

export async function deleteMonthlyInspection(facilityId, assetId, yearMonth) {
  await deleteDoc(userDoc(`monthlyInspections/${monthlyDocId(facilityId, assetId, yearMonth)}`))
}

// ─── Generic Form Data ──────────────────────────────────────────────────────

function formDocId(formId, facilityId, assetId, datePart) {
  return `${formId}_${facilityId}_${assetId}_${datePart}`
}

export async function saveFormData(formId, data) {
  const docId = formDocId(formId, data.facilityId, data.assetId, data.datePart)
  await setDoc(userDoc(`formData/${docId}`), {
    ...data,
    formId,
    submittedBy: auth.currentUser?.uid,
    submittedByName: auth.currentUser?.displayName || auth.currentUser?.email,
  })
}

export async function getFormData(formId, facilityId, assetId, datePart) {
  const snap = await getDoc(userDoc(`formData/${formDocId(formId, facilityId, assetId, datePart)}`))
  return snap.exists() ? snap.data() : null
}

export async function deleteFormData(formId, facilityId, assetId, datePart) {
  await deleteDoc(userDoc(`formData/${formDocId(formId, facilityId, assetId, datePart)}`))
}

export async function getFormDataForMonth(formId, facilityId, yearMonth) {
  const q = query(
    userCollection('formData'),
    where('formId', '==', formId),
    where('facilityId', '==', facilityId)
  )
  const snap = await getDocs(q)
  const result = {}
  snap.docs.forEach(d => {
    const data = d.data()
    if (data.datePart && data.datePart.startsWith(yearMonth)) {
      result[data.datePart] = data
    }
  })
  return result
}

// ─── App Settings ───────────────────────────────────────────────────────────

export async function getSettings() {
  const snap = await getDoc(userDoc('settings/app'))
  return snap.exists() ? snap.data() : { emailRecipients: [] }
}

export async function saveSettings(settings) {
  await setDoc(userDoc('settings/app'), settings)
}

// ─── Worker Management (admin only) ────────────────────────────────────────

export async function getWorkers() {
  const snap = await getDocs(collection(db, 'users', auth.currentUser.uid, 'workers'))
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }))
}

export async function removeWorker(workerUid) {
  await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'workers', workerUid))
  await deleteDoc(doc(db, 'users', workerUid, 'profile'))
}

export function getInviteCode() {
  return auth.currentUser?.uid || ''
}
