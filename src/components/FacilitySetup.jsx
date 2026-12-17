import React, { useState, useEffect } from 'react'
import { getFacilities, saveFacility, deleteFacility, getActiveFacilityId, setActiveFacilityId, generateId, getSettings, saveSettings, isWorker, isAdmin, getWorkers, removeWorker, getInviteCode } from '../data/storage'
import { auth } from '../data/firebase'
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import PrivacyPolicyScreen from './PrivacyPolicyScreen'

export default function FacilitySetup({ onFacilityChange, onOpenAssets }) {
  const [facilities, setFacilities] = useState([])
  const [activeFacilityId, setActive] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [facilityIdInput, setFacilityIdInput] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [error, setError] = useState('')
  const [emailRecipients, setEmailRecipients] = useState([])
  const [newEmail, setNewEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [missedAlertTime, setMissedAlertTime] = useState('10:00')
  const [missedAlertTimezone, setMissedAlertTimezone] = useState('America/New_York')
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwError, setPwError] = useState('')
  const [pwSuccess, setPwSuccess] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [workers, setWorkers] = useState([])
  const [copiedCode, setCopiedCode] = useState(false)
  const [confirmRemoveWorker, setConfirmRemoveWorker] = useState(null)

  const refresh = async () => {
    const [facs, activeId, settings] = await Promise.all([
      getFacilities(),
      getActiveFacilityId(),
      getSettings(),
    ])
    setFacilities(facs)
    setActive(activeId)
    setEmailRecipients(settings.emailRecipients || [])
    setMissedAlertTime(settings.missedAlertTime || '10:00')
    setMissedAlertTimezone(settings.missedAlertTimezone || 'America/New_York')
    if (isAdmin()) {
      getWorkers().then(setWorkers).catch(() => {})
    }
  }

  useEffect(() => {
    refresh().then(() => setLoadingData(false))
  }, [])

  const handleAdd = async () => {
    setError('')
    const fid = facilityIdInput.trim()
    const name = nameInput.trim()
    if (!fid) { setError('Facility ID is required'); return }
    if (!name) { setError('Facility Name is required'); return }
    if (facilities.some(f => f.facilityId === fid)) {
      setError('A facility with that ID already exists')
      return
    }
    const newFacility = { id: generateId(), facilityId: fid, name, assets: [] }
    await saveFacility(newFacility)
    if (facilities.length === 0) {
      await setActiveFacilityId(newFacility.id)
    }
    await refresh()
    setFacilityIdInput('')
    setNameInput('')
    setShowAddForm(false)
    if (onFacilityChange) onFacilityChange()
  }

  const handleSelect = async (id) => {
    await setActiveFacilityId(id)
    setActive(id)
    if (onFacilityChange) onFacilityChange()
  }

  const handleDelete = async (id) => {
    await deleteFacility(id)
    await refresh()
    if (onFacilityChange) onFacilityChange()
    setConfirmDeleteId(null)
  }

  const handleAddEmail = async () => {
    setEmailError('')
    const email = newEmail.trim().toLowerCase()
    if (!email) { setEmailError('Enter an email address'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address')
      return
    }
    if (emailRecipients.includes(email)) {
      setEmailError('That address is already in the list')
      return
    }
    const updated = [...emailRecipients, email]
    setEmailRecipients(updated)
    const settings = await getSettings()
    await saveSettings({ ...settings, emailRecipients: updated })
    setNewEmail('')
  }

  const handleRemoveEmail = async (email) => {
    const updated = emailRecipients.filter(e => e !== email)
    setEmailRecipients(updated)
    const settings = await getSettings()
    await saveSettings({ ...settings, emailRecipients: updated })
  }

  const handleChangePassword = async () => {
    setPwError('')
    setPwSuccess(false)
    if (!currentPw) { setPwError('Enter your current password'); return }
    if (newPw.length < 6) { setPwError('New password must be at least 6 characters'); return }
    if (newPw !== confirmPw) { setPwError('New passwords do not match'); return }
    setPwLoading(true)
    try {
      const user = auth.currentUser
      const credential = EmailAuthProvider.credential(user.email, currentPw)
      await reauthenticateWithCredential(user, credential)
      await updatePassword(user, newPw)
      setPwLoading(false)
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
      setPwSuccess(true)
      setTimeout(() => setPwSuccess(false), 3000)
    } catch (err) {
      setPwLoading(false)
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setPwError('Current password is incorrect')
      } else {
        setPwError('Failed to update password. Try signing out and back in.')
      }
    }
  }

  if (loadingData) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto relative">
      {showPrivacy && <PrivacyPolicyScreen onClose={() => setShowPrivacy(false)} />}
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Facilities</h2>
            <p className="text-sm text-gray-400">{isWorker() ? 'Select active facility' : 'Manage fuel farm locations'}</p>
          </div>
          {isAdmin() && (
            <button
              onClick={() => { setShowAddForm(v => !v); setError('') }}
              className="btn-primary flex items-center gap-1.5 text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add
            </button>
          )}
        </div>

        {/* Add form */}
        {showAddForm && (
          <div className="card p-4 space-y-3 animate-fade-in">
            <h3 className="text-sm font-semibold text-amber-400">New Facility</h3>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Facility ID</label>
              <input
                type="text"
                value={facilityIdInput}
                onChange={e => setFacilityIdInput(e.target.value)}
                placeholder="e.g. PDX-01"
                className="input-field"
                autoCapitalize="characters"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Facility Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                placeholder="e.g. Portland International Airport"
                className="input-field"
              />
            </div>
            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}
            <div className="flex gap-2 pt-1">
              <button onClick={handleAdd} className="btn-primary flex-1 text-sm">
                Save Facility
              </button>
              <button onClick={() => { setShowAddForm(false); setError('') }} className="btn-secondary flex-1 text-sm">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Facilities list */}
        {facilities.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="text-sm">No facilities yet</p>
            <p className="text-xs mt-1">Tap Add to create your first facility</p>
          </div>
        ) : (
          <div className="space-y-2">
            {facilities.map(facility => {
              const isActive = facility.id === activeFacilityId
              const confirmingDelete = confirmDeleteId === facility.id
              const assetCount = (facility.assets || []).length
              return (
                <div
                  key={facility.id}
                  className={`card p-4 transition-all ${
                    isActive ? 'border-amber-500/60 bg-amber-500/5' : ''
                  }`}
                >
                  {confirmingDelete ? (
                    <div>
                      <p className="text-sm text-red-400 mb-3">
                        Delete <strong>{facility.name}</strong>? This cannot be undone.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDelete(facility.id)}
                          className="btn-danger text-sm flex-1"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="btn-secondary text-sm flex-1"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        {/* Select button */}
                        <button
                          onClick={() => handleSelect(facility.id)}
                          className="flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            {isActive && (
                              <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                            )}
                            <div>
                              <div className={`font-semibold ${isActive ? 'text-amber-400' : 'text-white'}`}>
                                {facility.name}
                              </div>
                              <div className="text-xs text-gray-500 font-mono mt-0.5 flex items-center gap-2">
                                <span>{facility.facilityId}</span>
                                {assetCount > 0 && (
                                  <span className="text-gray-600">{assetCount} asset{assetCount !== 1 ? 's' : ''}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          {isActive && (
                            <span className="text-xs text-amber-500 mt-1 block">Active Facility</span>
                          )}
                        </button>

                        {/* Actions */}
                        <div className="flex items-center gap-1">
                          {!isActive && (
                            <button
                              onClick={() => handleSelect(facility.id)}
                              className="text-xs text-gray-400 hover:text-amber-400 px-2 py-1 rounded border border-gray-600 hover:border-amber-500 transition-colors"
                            >
                              Select
                            </button>
                          )}
                          {isAdmin() && (
                            <button
                              onClick={() => setConfirmDeleteId(facility.id)}
                              className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                              aria-label="Delete facility"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Assets summary + link to setup */}
                      <div className="mt-3 pt-3 border-t border-gray-700/60 flex items-center justify-between">
                        <span className="text-xs text-gray-600">
                          {assetCount > 0
                            ? `${assetCount} asset${assetCount !== 1 ? 's' : ''} configured`
                            : 'No assets configured'}
                        </span>
                        {isAdmin() && (
                          <button
                            onClick={() => onOpenAssets?.(facility)}
                            className="text-xs text-gray-400 hover:text-amber-400 border border-gray-600 hover:border-amber-500 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            Manage Assets →
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Email Alert Recipients — admin only */}
        {isAdmin() && (
          <div className="mt-6 pt-4 border-t border-gray-700 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-1">Email Alert Recipients</h3>
              <p className="text-xs text-gray-500 mb-3">
                When an inspection has failures, the app will offer to send an alert to these addresses.
              </p>
            </div>

            {emailRecipients.length > 0 && (
              <div className="space-y-1.5">
                {emailRecipients.map(email => (
                  <div
                    key={email}
                    className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-lg px-3 py-2"
                  >
                    <span className="text-sm text-gray-200 font-mono">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail(email)}
                      className="text-gray-500 hover:text-red-400 transition-colors ml-2 flex-shrink-0"
                      aria-label={`Remove ${email}`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {emailRecipients.length === 0 && (
              <p className="text-xs text-gray-600 italic">No recipients added yet.</p>
            )}

            <div className="flex gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={e => { setNewEmail(e.target.value); setEmailError('') }}
                onKeyDown={e => { if (e.key === 'Enter') handleAddEmail() }}
                placeholder="name@example.com"
                className={`input-field flex-1 text-sm ${emailError ? 'border-red-500 ring-1 ring-red-500' : ''}`}
              />
              <button
                onClick={handleAddEmail}
                className="btn-primary text-sm px-4 flex-shrink-0"
              >
                Add
              </button>
            </div>
            {emailError && (
              <p className="text-xs text-red-400">{emailError}</p>
            )}
          </div>
        )}

        {/* Missed Inspection Alert — admin only */}
        {isAdmin() && (
          <div className="mt-6 pt-4 border-t border-gray-700 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-1">Missed Inspection Alert</h3>
              <p className="text-xs text-gray-500 mb-3">
                If a daily inspection hasn't been logged by this time, an email alert will be sent to the recipients above.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Alert Time</label>
                <input
                  type="time"
                  value={missedAlertTime}
                  onChange={async e => {
                    const val = e.target.value
                    setMissedAlertTime(val)
                    const settings = await getSettings()
                    await saveSettings({ ...settings, missedAlertTime: val })
                  }}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Time Zone</label>
                <select
                  value={missedAlertTimezone}
                  onChange={async e => {
                    const val = e.target.value
                    setMissedAlertTimezone(val)
                    const settings = await getSettings()
                    await saveSettings({ ...settings, missedAlertTimezone: val })
                  }}
                  className="input-field text-sm"
                >
                  <option value="America/New_York">Eastern</option>
                  <option value="America/Chicago">Central</option>
                  <option value="America/Denver">Mountain</option>
                  <option value="America/Los_Angeles">Pacific</option>
                  <option value="America/Anchorage">Alaska</option>
                  <option value="Pacific/Honolulu">Hawaii</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Worker Management — admin only */}
        {isAdmin() && (
          <div className="mt-6 pt-4 border-t border-gray-700 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-1">Worker Accounts</h3>
              <p className="text-xs text-gray-500 mb-3">
                Share the invite code below with workers so they can sign up with restricted access.
              </p>
            </div>

            {/* Invite code */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Invite Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={getInviteCode()}
                  readOnly
                  className="input-field flex-1 text-sm font-mono text-gray-300"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(getInviteCode())
                    setCopiedCode(true)
                    setTimeout(() => setCopiedCode(false), 2000)
                  }}
                  className="btn-secondary text-sm px-3 flex-shrink-0"
                >
                  {copiedCode ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Workers list */}
            {workers.length > 0 ? (
              <div className="space-y-1.5">
                <label className="block text-xs text-gray-400">Current Workers</label>
                {workers.map(w => (
                  <div
                    key={w.uid}
                    className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded-lg px-3 py-2"
                  >
                    <div>
                      <span className="text-sm text-gray-200">{w.displayName || 'Unnamed'}</span>
                      <span className="text-xs text-gray-500 ml-2">{w.email}</span>
                    </div>
                    {confirmRemoveWorker === w.uid ? (
                      <div className="flex gap-1">
                        <button
                          onClick={async () => {
                            await removeWorker(w.uid)
                            setWorkers(prev => prev.filter(x => x.uid !== w.uid))
                            setConfirmRemoveWorker(null)
                          }}
                          className="text-xs text-red-400 border border-red-500/40 px-2 py-0.5 rounded hover:bg-red-500/10"
                        >
                          Remove
                        </button>
                        <button
                          onClick={() => setConfirmRemoveWorker(null)}
                          className="text-xs text-gray-400 border border-gray-600 px-2 py-0.5 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRemoveWorker(w.uid)}
                        className="text-gray-500 hover:text-red-400 transition-colors ml-2 flex-shrink-0"
                        aria-label={`Remove ${w.displayName}`}
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-600 italic">No workers yet. Share the invite code to add team members.</p>
            )}
          </div>
        )}

        {/* Security — Change Password */}
        <div className="mt-6 pt-4 border-t border-gray-700 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-300 mb-1">Security</h3>
            <p className="text-xs text-gray-500 mb-3">Change your login password.</p>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPw}
              onChange={e => { setCurrentPw(e.target.value); setPwError(''); setPwSuccess(false) }}
              placeholder="Current password"
              autoComplete="current-password"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">New Password</label>
            <input
              type="password"
              value={newPw}
              onChange={e => { setNewPw(e.target.value); setPwError(''); setPwSuccess(false) }}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPw}
              onChange={e => { setConfirmPw(e.target.value); setPwError(''); setPwSuccess(false) }}
              placeholder="Repeat new password"
              autoComplete="new-password"
              className="input-field"
            />
          </div>
          {pwError && (
            <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded-lg px-3 py-2">{pwError}</p>
          )}
          {pwSuccess && (
            <p className="text-xs text-green-400 bg-green-900/20 border border-green-800/40 rounded-lg px-3 py-2">Password updated successfully.</p>
          )}
          <button
            onClick={handleChangePassword}
            disabled={pwLoading}
            className="btn-primary w-full text-sm disabled:opacity-50"
          >
            {pwLoading ? 'Updating...' : 'Update Password'}
          </button>
        </div>

        {/* Account info */}
        <div className="mt-6 pt-4 border-t border-gray-700">
          <div className="text-xs text-gray-500">
            Signed in as <span className="text-gray-300 font-medium">{auth.currentUser?.email}</span>
          </div>
        </div>

        {/* Privacy */}
        <div className="mt-4 pt-4 border-t border-gray-700">
          <button
            onClick={() => setShowPrivacy(true)}
            className="w-full flex items-center justify-between py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
          >
            <span>Privacy Policy</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* App info */}
        <div className="mt-2 pt-4 border-t border-gray-700">
          <div className="text-center">
            <span className="text-sm font-bold text-gray-400">Fuel Farm Inspector</span>
            <p className="text-xs text-gray-700 mt-1">v1.1.0</p>
          </div>
        </div>
      </div>
    </div>
  )
}
