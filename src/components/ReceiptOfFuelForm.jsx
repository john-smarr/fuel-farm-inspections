import React, { useState, useEffect } from 'react'
import { saveFormData, getFormData, generateId, getSettings } from '../data/storage'
import { compressPhoto } from '../utils/photo'
import { correctApiGravity, apiGravityDifference, isApiGravityWithinRange } from '../utils/apiGravity'
import { sendFailureAlert } from '../utils/alertApi'
import SumpCodePicker from './SumpCodePicker'

const FORM_ID = 'receiptOfFuel'

function formatTimestamp(iso) {
  if (!iso) return null
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })
}

// ─── Reusable field components ──────────────────────────────────────────────

function YesNoRow({ label, value, onChange, required }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-gray-200 flex-1">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </span>
      <div className="flex gap-1.5 flex-shrink-0">
        <button type="button" onClick={() => onChange(true)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
            value === true ? 'bg-green-600 border-green-600 text-white' : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
          }`}>Yes</button>
        <button type="button" onClick={() => onChange(false)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
            value === false ? 'bg-red-600 border-red-600 text-white' : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
          }`}>No</button>
      </div>
    </div>
  )
}

function NumberInput({ label, value, onChange, unit, step, placeholder, required, error }) {
  return (
    <div>
      <label className="block text-sm text-gray-200 mb-1.5">
        {label}
        {unit && <span className="text-gray-500 font-normal ml-1 text-xs">{unit}</span>}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input type="number" inputMode="decimal" value={value ?? ''} step={step || 'any'}
        onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))}
        placeholder={placeholder || ''}
        className={`input-field text-sm ${error ? 'border-red-500 ring-1 ring-red-500' : ''}`} />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function TextInput({ label, value, onChange, placeholder, required, error }) {
  return (
    <div>
      <label className="block text-sm text-gray-200 mb-1.5">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input type="text" value={value || ''} onChange={e => onChange(e.target.value)}
        placeholder={placeholder || ''} className={`input-field text-sm ${error ? 'border-red-500 ring-1 ring-red-500' : ''}`} />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function DateInput({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-sm text-gray-200 mb-1.5">{label}</label>
      <input type="date" value={value || ''} onChange={e => onChange(e.target.value)} className="input-field text-sm" />
    </div>
  )
}

function SectionHeader({ children }) {
  return <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">{children}</h3>
}

// ─── API Gravity Gate Section ───────────────────────────────────────────────

function ApiGravitySection({ data, onChange, errors }) {
  const observedApi = data.observedApi
  const observedTemp = data.observedTemp
  const bolApi = data.bolApi

  const correctedApi = correctApiGravity(observedApi, observedTemp)
  const difference = apiGravityDifference(correctedApi, bolApi)
  const withinRange = isApiGravityWithinRange(correctedApi, bolApi)

  // Store corrected values in form data when they change
  useEffect(() => {
    if (correctedApi !== data._correctedApi || difference !== data._difference) {
      onChange({ ...data, _correctedApi: correctedApi, _difference: difference, _withinRange: withinRange })
    }
  }, [correctedApi, difference, withinRange])

  const allFilled = observedApi != null && observedTemp != null && bolApi != null

  return (
    <div>
      <SectionHeader>Verify API Gravity of Fuel on Transport Trailer</SectionHeader>
      <div className="card p-4 space-y-4">
        <div className="bg-amber-900/20 border border-amber-700/40 rounded-xl px-3 py-2.5">
          <p className="text-xs text-amber-300 leading-relaxed">
            Prior to accepting the fuel load, verify the Corrected API Gravity is within
            <strong> +/- 1 degree </strong> of the API Gravity reported on the Bill of Lading.
          </p>
        </div>

        <NumberInput label="Observed API Gravity" value={observedApi} step={0.1} required
          onChange={v => onChange({ ...data, observedApi: v })} error={errors.observedApi} />

        <NumberInput label="Observed Temperature" value={observedTemp} unit="°F" step={0.1} required
          onChange={v => onChange({ ...data, observedTemp: v })} error={errors.observedTemp} />

        {/* Corrected API — auto-calculated */}
        <div>
          <label className="block text-sm text-gray-200 mb-1.5">Corrected API Gravity <span className="text-xs text-gray-500">(calculated @ 60°F)</span></label>
          <div className={`input-field text-sm font-bold ${correctedApi != null ? 'text-amber-400' : 'text-gray-600'}`}>
            {correctedApi != null ? correctedApi.toFixed(1) : '—'}
          </div>
        </div>

        <NumberInput label="API Gravity (Bill of Lading)" value={bolApi} step={0.1} required
          onChange={v => onChange({ ...data, bolApi: v })} error={errors.bolApi} />

        {/* Difference — auto-calculated */}
        <div>
          <label className="block text-sm text-gray-200 mb-1.5">Difference <span className="text-xs text-gray-500">(within +/- 1 degree)</span></label>
          <div className={`input-field text-sm font-bold ${
            difference == null ? 'text-gray-600'
            : withinRange ? 'text-green-400 border-green-500/40'
            : 'text-red-400 border-red-500/40'
          }`}>
            {difference != null ? `${difference.toFixed(1)}°` : '—'}
          </div>
        </div>

        {/* Result indicator */}
        {allFilled && withinRange === true && (
          <div className="flex items-center gap-2 bg-green-900/30 border border-green-600/40 rounded-xl px-4 py-3">
            <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-bold text-green-400">API Gravity Verified</p>
              <p className="text-xs text-green-400/70">Within acceptable range — proceed with receipt</p>
            </div>
          </div>
        )}

        {allFilled && withinRange === false && (
          <div className="flex items-center gap-2 bg-red-900/30 border border-red-500/60 rounded-xl px-4 py-3">
            <svg className="w-6 h-6 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm font-bold text-red-400">DO NOT ACCEPT FUEL</p>
              <p className="text-xs text-red-400/70">API Gravity outside +/- 1 degree — contact your fuel supplier</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── FSII Concentration display ─────────────────────────────────────────────

function FsiiConcentrationBadge({ concentration }) {
  if (concentration == null) return null
  const inRange = concentration >= 0.10 && concentration <= 0.15
  const onTarget = Math.abs(concentration - 0.125) < 0.005
  return (
    <div className={`mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium border ${
      inRange
        ? 'bg-green-900/20 border-green-600/40 text-green-400'
        : 'bg-red-900/20 border-red-500/40 text-red-400'
    }`}>
      <span>{inRange ? 'In Range' : 'Out of Range'}</span>
      <span className="text-gray-500">|</span>
      <span>Min 0.10 · Target 0.125 · Max 0.15</span>
    </div>
  )
}

// ─── Main Form ──────────────────────────────────────────────────────────────

export default function ReceiptOfFuelForm({ facilityId, facility, asset, datePart, onClose, onSaved }) {
  const [d, setD] = useState({}) // form data
  const [signature, setSignature] = useState('')
  const [errors, setErrors] = useState({})
  const [existingRecord, setExistingRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getFormData(FORM_ID, facilityId, asset?.id, datePart).then(existing => {
      if (existing) {
        setD(existing.values || {})
        setSignature(existing.signature || '')
        setExistingRecord(existing)
      }
      setLoading(false)
    })
  }, [])

  const set = (key, val) => {
    setD(prev => ({ ...prev, [key]: val }))
    if (errors[key]) setErrors(prev => { const ne = { ...prev }; delete ne[key]; return ne })
  }

  const setApiData = (apiData) => {
    setD(prev => ({ ...prev, ...apiData }))
  }

  // Computed values
  const correctedApi = correctApiGravity(d.observedApi, d.observedTemp)
  const withinRange = isApiGravityWithinRange(correctedApi, d.bolApi)
  const apiComplete = d.observedApi != null && d.observedTemp != null && d.bolApi != null
  const apiPassed = apiComplete && withinRange === true
  const apiFailed = apiComplete && withinRange === false

  const isJetAFSII = d.product === 'Jet A with FSII'
  const fsiiConcentration = (isJetAFSII && d.fsiiGallons > 0 && d.grossGallons > 0)
    ? Math.round((d.fsiiGallons / d.grossGallons) * 100 * 1000) / 1000
    : null
  const fsiiB2Concentration = d.fsiiB2Test != null ? d.fsiiB2Test : null

  const handleSave = async () => {
    const ne = {}
    if (!signature.trim()) ne.signature = 'Signature is required'
    if (!d.product) ne.product = 'Select a fuel product'
    if (d.observedApi == null) ne.observedApi = 'Required'
    if (d.observedTemp == null) ne.observedTemp = 'Required'
    if (d.bolApi == null) ne.bolApi = 'Required'
    if (!apiPassed) ne.apiGate = 'API gravity must be within range to save'

    if (Object.keys(ne).length > 0) {
      setErrors(ne)
      return
    }

    const now = new Date().toISOString()
    let editHistory = existingRecord?.editHistory || []
    if (existingRecord) editHistory = [...editHistory, { editedAt: now, editedBy: signature }]

    const record = {
      id: existingRecord?.id || generateId(),
      formId: FORM_ID,
      facilityId,
      assetId: asset?.id,
      datePart,
      createdAt: existingRecord?.createdAt || now,
      updatedAt: now,
      editHistory,
      values: { ...d, _correctedApi: correctedApi, _fsiiConcentration: fsiiConcentration },
      signature,
    }
    await saveFormData(FORM_ID, record)
    setExistingRecord(record)

    // Send alert if any issues found
    const settings = await getSettings()
    if (settings.emailRecipients?.length > 0) {
      const issues = []
      const isNon1A = (s) => s && (s.solidsCode !== 1 || s.waterCode !== 'A')
      if (isNon1A(d.preReceiveTankSump)) issues.push({ label: 'Pre-Receipt Tank Sump', note: `${d.preReceiveTankSump.solidsCode}-${d.preReceiveTankSump.waterCode}` })
      if (isNon1A(d.preFilterSump)) issues.push({ label: 'Pre-Receipt Filter Sump', note: `${d.preFilterSump.solidsCode}-${d.preFilterSump.waterCode}` })
      if (isNon1A(d.truckSump)) issues.push({ label: 'Transport Truck Sump', note: `${d.truckSump.solidsCode}-${d.truckSump.waterCode}` })
      if (isNon1A(d.postReceiveTankSump)) issues.push({ label: 'Post-Receipt Tank Sump', note: `${d.postReceiveTankSump.solidsCode}-${d.postReceiveTankSump.waterCode}` })
      if (isNon1A(d.postFilterSump)) issues.push({ label: 'Post-Receipt Filter Sump', note: `${d.postFilterSump.solidsCode}-${d.postFilterSump.waterCode}` })
      if (fsiiConcentration != null && (fsiiConcentration < 0.10 || fsiiConcentration > 0.15)) {
        issues.push({ label: 'FSII Concentration (Paperwork)', note: `${fsiiConcentration.toFixed(3)}% — out of 0.10-0.15 range` })
      }
      if (d.fsiiB2Test != null && (d.fsiiB2Test < 0.10 || d.fsiiB2Test > 0.15)) {
        issues.push({ label: 'FSII B2 Test', note: `${d.fsiiB2Test}% — out of 0.10-0.15 range` })
      }
      if (d.leakCheck === false) issues.push({ label: 'Leak Check', note: 'Leaks detected during transfer' })

      if (issues.length > 0) {
        sendFailureAlert({
          to: settings.emailRecipients,
          subject: `[ALERT] Receipt of Fuel Issue — ${facility?.name || ''} — ${datePart}`,
          facilityName: facility?.name,
          formType: 'Receipt of Fuel',
          date: datePart,
          assetName: asset?.name,
          inspector: signature,
          failures: issues,
        })
      }
    }

    if (onSaved) onSaved()
    onClose()
  }

  if (loading) {
    return (
      <>
        <div className="sheet-overlay animate-fade-in" onClick={onClose} />
        <div className="bottom-sheet animate-slide-up flex items-center justify-center py-20">
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </>
    )
  }

  const displayDate = (() => {
    const [y, m, day] = datePart.split('-')
    return new Date(Number(y), Number(m) - 1, Number(day)).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  })()

  return (
    <>
      <div className="sheet-overlay animate-fade-in" onClick={onClose} />
      <div className="bottom-sheet animate-slide-up">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-600" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-800 flex items-start justify-between">
          <div>
            <h2 className="font-bold text-white text-lg">Receipt of Fuel</h2>
            <p className="text-sm text-gray-400">{displayDate}</p>
            <p className="text-xs text-amber-500 mt-0.5">{facility?.name || 'No facility'}</p>
            {asset && <p className="text-xs text-gray-500 mt-0.5">{asset.name}{asset.fuelType ? ` · ${asset.fuelType}` : ''}</p>}
            {existingRecord?.updatedAt && (
              <p className="text-xs text-gray-600 mt-0.5">Saved {formatTimestamp(existingRecord.updatedAt)}</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form body */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-4 space-y-6 pb-6">

            {/* Fuel product selection — must complete before API gravity shows */}
            <div>
              <SectionHeader>Verify Fuel Matches Fuel Order</SectionHeader>
              <div className="card p-4 space-y-4">
                <div>
                  <label className="block text-sm text-gray-200 mb-1.5">Product <span className="text-red-400">*</span></label>
                  <div className="flex flex-wrap gap-1.5">
                    {['Jet A with FSII', 'Jet A', 'Avgas 100LL'].map(opt => (
                      <button key={opt} type="button" onClick={() => set('product', opt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          d.product === opt
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
                        }`}>{opt}</button>
                    ))}
                  </div>
                  {errors.product && <p className="text-xs text-red-400 mt-1">{errors.product}</p>}
                </div>
                <YesNoRow label="Bonding Cable Connected" value={d.bondingCable} onChange={v => set('bondingCable', v)} />
                <YesNoRow label="Internal Valves of Trailer Open" value={d.internalValves} onChange={v => set('internalValves', v)} />
              </div>
            </div>

            {/* ═══ API GRAVITY GATE — only shows after fuel order section is filled ═══ */}
            {d.product && d.bondingCable != null && d.internalValves != null && (
              <ApiGravitySection
                data={d}
                onChange={setApiData}
                errors={errors}
              />
            )}

            {errors.apiGate && !apiFailed && (
              <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40 rounded-lg px-3 py-2">{errors.apiGate}</p>
            )}

            {/* Everything below is blocked if API gravity fails or is incomplete */}
            {apiFailed && (
              <div className="text-center py-8">
                <svg className="w-12 h-12 mx-auto mb-3 text-red-500/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                <p className="text-sm text-red-400 font-semibold">Fuel receipt cannot continue</p>
                <p className="text-xs text-gray-500 mt-1">API gravity is outside the acceptable range</p>
              </div>
            )}

            {apiPassed && (
              <>
                {/* Shipping Documents */}
                <div>
                  <SectionHeader>Shipping Documents</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <TextInput label="Bill of Lading (BOL) Number" value={d.bolNumber} onChange={v => set('bolNumber', v)} />
                    <div className="grid grid-cols-2 gap-3">
                      <DateInput label="BOL Date" value={d.bolDate} onChange={v => set('bolDate', v)} />
                      <DateInput label="CofA Date" value={d.cofaDate} onChange={v => set('cofaDate', v)} />
                    </div>
                    <YesNoRow label="Confirm Dedicated Trailer" value={d.dedicatedTrailer} onChange={v => set('dedicatedTrailer', v)} />
                    <NumberInput label="Gross Gallons of Fuel" value={d.grossGallons} step={1} onChange={v => set('grossGallons', v)} />

                    {/* FSII calculation — only for Jet A with FSII */}
                    {isJetAFSII && (
                      <div className="rounded-xl border border-gray-700 bg-gray-800/50 p-3 space-y-3">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">FSII Paperwork Calculation</p>
                        <NumberInput label="FSII Gallons" value={d.fsiiGallons} step={0.1} onChange={v => set('fsiiGallons', v)} />
                        <div>
                          <label className="block text-sm text-gray-200 mb-1.5">FSII Concentration <span className="text-xs text-gray-500">(FSII / Gross × 100)</span></label>
                          <div className={`input-field text-sm font-bold ${fsiiConcentration != null ? 'text-amber-400' : 'text-gray-600'}`}>
                            {fsiiConcentration != null ? `${fsiiConcentration.toFixed(3)}%` : '—'}
                          </div>
                          <FsiiConcentrationBadge concentration={fsiiConcentration} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Fuel Farm */}
                <div>
                  <SectionHeader>Fuel Farm</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <TextInput label="What Tank is the Fuel Going In" value={d.receivingTank} onChange={v => set('receivingTank', v)} />
                    <NumberInput label="Gauge Tank and Record Volume" value={d.preFuelVolume} step={1} unit="gal" onChange={v => set('preFuelVolume', v)} />
                    <SumpCodePicker label="Sump Receiving Tank to 1A Rating" value={d.preReceiveTankSump || { solidsCode: null, waterCode: null }} onChange={v => set('preReceiveTankSump', v)} />
                    <SumpCodePicker label="Sump Filter Vessel to 1A Rating" value={d.preFilterSump || { solidsCode: null, waterCode: null }} onChange={v => set('preFilterSump', v)} />
                  </div>
                </div>

                {/* Transport Trailer */}
                <div>
                  <SectionHeader>Transport Trailer</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <YesNoRow label="Flush Transport Truck Pump (if used to off-load)" value={d.flushPump} onChange={v => set('flushPump', v)} />
                    <YesNoRow label="Check Condition of Off-Loading Hose" value={d.hoseCondition} onChange={v => set('hoseCondition', v)} />
                    <YesNoRow label="Allow Fuel to Settle at least 10 Minutes" value={d.settleTime} onChange={v => set('settleTime', v)} />
                    <SumpCodePicker label="Sump Transport Truck to 1A Rating" value={d.truckSump || { solidsCode: null, waterCode: null }} onChange={v => set('truckSump', v)} />
                  </div>
                </div>

                {/* FSII Concentration Test w/ B2 */}
                {isJetAFSII && (
                  <div>
                    <SectionHeader>Verify FSII Concentration with B2 Test Kit</SectionHeader>
                    <div className="card p-4 space-y-3">
                      <NumberInput label="FSII Concentration Test w/ B2" value={d.fsiiB2Test} step={0.001}
                        placeholder="e.g. 0.125" onChange={v => set('fsiiB2Test', v)} />
                      <FsiiConcentrationBadge concentration={fsiiB2Concentration} />
                      <p className="text-xs text-gray-500">Contact your Fuel Supplier for Sampling Point</p>
                    </div>
                  </div>
                )}

                {/* Prepare for Receipt */}
                <div>
                  <SectionHeader>Prepare for Receipt</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <YesNoRow label="Set Valves in Correct Position for Receiving Fuel" value={d.valvesSet} onChange={v => set('valvesSet', v)} />
                    <YesNoRow label="Verify Off-Loading Hose Attached to Correct Tank" value={d.hoseCorrectTank} onChange={v => set('hoseCorrectTank', v)} />
                  </div>
                </div>

                {/* During Fuel Transfer */}
                <div>
                  <SectionHeader>During Fuel Transfer</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <YesNoRow label="Check for Leaks in System" value={d.leakCheck} onChange={v => set('leakCheck', v)} />
                    <NumberInput label="Filter Differential Pressure (DP) Reading" value={d.dpReading} step={0.1} unit="psi" onChange={v => set('dpReading', v)} />
                  </div>
                </div>

                {/* After Receipt of Fuel */}
                <div>
                  <SectionHeader>After Receipt of Fuel</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <YesNoRow label="Disconnect Off-Loading Hose" value={d.disconnectHose} onChange={v => set('disconnectHose', v)} />
                    <YesNoRow label="Disconnect Bonding Cable" value={d.disconnectBonding} onChange={v => set('disconnectBonding', v)} />
                    <NumberInput label="Gauge Tank and Record Volume of Fuel Received" value={d.postFuelVolume} step={1} unit="gal" onChange={v => set('postFuelVolume', v)} />
                    <YesNoRow label="Verify Correct Quantity of Fuel Received" value={d.quantityCorrect} onChange={v => set('quantityCorrect', v)} />
                    <div className="bg-amber-900/20 border border-amber-700/40 rounded-xl px-3 py-2.5">
                      <p className="text-xs text-amber-300 leading-relaxed">
                        Allow Storage Tanks to Settle before Sumping and Dispensing Fuel
                      </p>
                      <p className="text-xs text-amber-300/70 mt-1">
                        Jet A: 1 hour per foot &nbsp;/&nbsp; Avgas 100LL: 15 minutes per foot
                      </p>
                      <p className="text-xs text-gray-500 mt-1 italic">
                        Floating Suction in Storage Tanks — You can follow ATA 103 Guidelines
                      </p>
                    </div>
                    <SumpCodePicker label="Sump Receiving Tank to 1A Rating" value={d.postReceiveTankSump || { solidsCode: null, waterCode: null }} onChange={v => set('postReceiveTankSump', v)} />
                    <SumpCodePicker label="Sump Filter Vessel to 1A Rating" value={d.postFilterSump || { solidsCode: null, waterCode: null }} onChange={v => set('postFilterSump', v)} />
                  </div>
                </div>

                {/* Signature */}
                <div>
                  <SectionHeader>Employee Receiving Fuel</SectionHeader>
                  <div className="card p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">
                        Signature <span className="text-red-400">*</span>
                      </label>
                      <input type="text" value={signature}
                        onChange={e => { setSignature(e.target.value); if (e.target.value.trim()) setErrors(prev => { const ne = { ...prev }; delete ne.signature; return ne }) }}
                        placeholder="Type full name as signature"
                        className={`input-field ${errors.signature ? 'border-red-500 ring-1 ring-red-500' : ''}`} />
                      {errors.signature && <p className="text-xs text-red-400 mt-1">{errors.signature}</p>}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-4 py-4 border-t border-gray-800 bg-gray-900 safe-bottom">
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleSave} disabled={apiFailed || !apiComplete}
              className={`btn-primary flex-1 ${(apiFailed || !apiComplete) ? 'opacity-40 cursor-not-allowed' : ''}`}>
              {existingRecord ? 'Update' : 'Save'} Receipt
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
