import React, { useState } from 'react'

const sections = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    subtitle: 'New site setup',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20',
    steps: [
      'Create an account with your email and password — this lets you access your data from any device',
      'Go to Settings and tap Add to create your facility (give it an ID like "PBA-01" and a name)',
      'Tap Manage Assets on your facility to add your tanks and trucks',
      'For each asset, set the type (Tank or Truck), name, and fuel type',
      'You\'re ready to start inspecting!',
    ],
  },
  {
    id: 'qr-codes',
    title: 'QR Codes & Scanning',
    subtitle: 'Fast asset lookup',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
      </svg>
    ),
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/20',
    steps: [
      'Go to the Scan tab and tap Continue to open the camera',
      'Point the camera at any QR code on a tank or truck',
      'If the QR code is already registered, the app opens the inspection form picker right away',
      'If the QR code is new, the app asks you to register it — pick Tank or Truck, give it a name and fuel type, then tap Register Asset',
      'From now on, scanning that same QR code will instantly pull up that asset',
      'You can also print QR codes from the app: go to Settings → Manage Assets → tap the QR icon next to any asset',
      'No camera? No problem — tap "Enter asset manually" to pick from a list instead',
    ],
  },
  {
    id: 'daily',
    title: 'Daily Inspection',
    subtitle: 'Complete every day',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    color: 'text-green-400',
    bg: 'bg-green-500/10 border-green-500/20',
    steps: [
      'Scan a QR code or go to the Daily tab and tap Log Today\'s Inspection',
      'Select which asset you are inspecting (you can switch between assets at the top)',
      'Enter the Manager / Trainer name',
      'Toggle each of the 7 checklist items to Pass or Fail',
      'If anything fails, describe the issue in the note box that appears — a note is required for every failed item',
      'Set the Tank Sump code by tapping the Solids number (1-4) and Water letter (A-E)',
      'Set the Filter Vessel Sump code the same way',
      'If a sump result is anything other than 1-A, you\'ll need to explain why and attach a photo',
      'Enter the DP Pressure reading (check "Unable to obtain reading" if the gauge is unavailable)',
      'Type your full name as the Signature and tap Save Inspection',
      'If there were failures and email recipients are set up, the app will offer to send an alert email',
    ],
  },
  {
    id: 'forms',
    title: 'Equipment-Specific Forms',
    subtitle: 'Monthly & other inspections',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/20',
    steps: [
      'When you scan an asset or pick one manually, the Form Picker shows all available inspections',
      'Daily forms appear at the top — these include the Daily Inspection checklist and Receipt of Fuel',
      'Monthly forms appear next — the app automatically shows the right form based on the asset\'s type and fuel (e.g. Jet A tanks see "Jet Fuel Farm Monthly", AvGas trucks see "100LL Refueler Monthly")',
      'Other forms like Battery Inspection appear at the bottom and are available for all assets',
      'Each form is broken into sections — fill in fields, add your signature, and tap Save',
      'You can reopen any saved form to review or update it — changes are tracked in the edit history',
    ],
  },
  {
    id: 'calendar',
    title: 'Reading the Calendar',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/20',
    steps: [
      'Green dot = inspection complete, all items passed',
      'Yellow dot = inspection complete, one or more items failed',
      'No dot = no inspection recorded for that day',
      'Small pencil icon = the entry was edited after the original save',
      'Tap any past day to view or edit its entry',
      'Use the arrows to navigate between months',
    ],
  },
  {
    id: 'monthly',
    title: 'General Monthly Inspection',
    subtitle: '9-item checklist',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'text-orange-400',
    bg: 'bg-orange-500/10 border-orange-500/20',
    steps: [
      'Go to the Monthly tab and select the asset to inspect',
      'If equipment-specific forms are available, you\'ll see tabs to switch between General and equipment forms (e.g. Fuel Farm, Refueler)',
      'For each of the 9 items, pick a rating: S (Satisfactory), C (Comment Required), N/U (Not Used), or N/A (Not Applicable)',
      'Items rated C require you to fill in Maintenance Action Notes before saving',
      'The Membrane Filter Test always requires a photo',
      'Some items have numeric readings — Anti-Icing Additive (0.10-0.15 VOL%), Free Water (ppm), Bonding Cable Continuity (25 ohms or less)',
      'Enter the date and signature for each item, then tap Save Inspection',
    ],
  },
  {
    id: 'multi-device',
    title: 'Multi-Device Access',
    subtitle: 'Use on any device',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10 border-indigo-500/20',
    steps: [
      'Your data is stored in the cloud — sign in on any phone, tablet, or computer to see everything',
      'Multiple people can use the same account to share one set of facilities and inspection data',
      'Or create separate accounts if each inspector needs their own login',
      'The app works offline too — if you lose signal at the fuel farm, keep inspecting and your data will sync when you\'re back online',
      'To change your password, go to Settings → Security',
    ],
  },
  {
    id: 'export',
    title: 'Printing & Exporting',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
      </svg>
    ),
    color: 'text-rose-400',
    bg: 'bg-rose-500/10 border-rose-500/20',
    steps: [
      'Open any saved daily or monthly inspection',
      'Tap the print icon in the top right corner',
      'A formatted report opens showing all inspection data',
      'Tap Print to send to a printer or save as a PDF',
    ],
  },
  {
    id: 'sump-codes',
    title: 'Sump Code Reference',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
    color: 'text-teal-400',
    bg: 'bg-teal-500/10 border-teal-500/20',
    steps: [
      'Solids 1 = Clear, free of particulate (best)',
      'Solids 2 = Slight haze',
      'Solids 3 = Particulate matter visible',
      'Solids 4 = Dirty or cloudy (worst)',
      'Water A = Bright and clear (best)',
      'Water B = Slightly hazy',
      'Water C = Cloudy or milky',
      'Water D = Water droplets or slugs visible',
      'Water E = Surfactants or foam present (worst)',
      'The ideal result is 1-A — anything else requires a note and photo explaining the condition',
      'You can also tap the ? button on the Daily or Monthly tabs anytime for a quick reference',
    ],
  },
]

function Step({ number, text }) {
  return (
    <div className="flex gap-3">
      <span className="w-6 h-6 rounded-full bg-gray-700 text-gray-300 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
        {number}
      </span>
      <p className="text-sm text-gray-300 leading-relaxed">{text}</p>
    </div>
  )
}

function Section({ section }) {
  const [open, setOpen] = useState(false)

  return (
    <div className={`rounded-xl border overflow-hidden ${section.bg}`}>
      <button
        className="w-full flex items-center justify-between px-4 py-3.5 text-left"
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex items-center gap-3">
          <span className={section.color}>{section.icon}</span>
          <div>
            <span className="font-semibold text-white text-sm">{section.title}</span>
            {section.subtitle && (
              <span className="text-xs text-gray-500 ml-2">{section.subtitle}</span>
            )}
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform flex-shrink-0 ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
          {section.steps.map((step, i) => (
            <Step key={i} number={i + 1} text={step} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function HelpScreen({ onClose }) {
  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between flex-shrink-0 safe-top">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">How to Use</h1>
            <p className="text-xs text-gray-500">Fuel Farm Inspector</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 max-w-lg md:max-w-2xl mx-auto space-y-3 pb-8">
          <p className="text-xs text-gray-500 pb-1">
            Tap any section to expand it.
          </p>
          {sections.map(section => (
            <Section key={section.id} section={section} />
          ))}
        </div>
      </div>
    </div>
  )
}
