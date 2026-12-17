import React, { useState, useEffect } from 'react'
import { auth } from './data/firebase'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import LoginScreen from './components/LoginScreen'
import Navigation from './components/Navigation'
import ScannerView from './components/ScannerView'
import CalendarGrid from './components/CalendarGrid'
import MonthlyInspection from './components/MonthlyInspection'
import FacilitySetup from './components/FacilitySetup'
import AssetSetup from './components/AssetSetup'
import ReferenceLegend from './components/ReferenceLegend'
import HelpScreen from './components/HelpScreen'
import { getFacilities, getActiveFacilityId, loadUserProfile, clearUserProfile, isWorker } from './data/storage'

async function loadActiveFacility() {
  const id = await getActiveFacilityId()
  if (!id) return null
  const facilities = await getFacilities()
  return facilities.find(f => f.id === id) || null
}

export default function App() {
  // null = loading, false = not authed, true = authed
  const [authState, setAuthState] = useState(null)
  const [activeTab, setActiveTab] = useState('scan')
  const [facility, setFacility] = useState(null)
  const [showLegend, setShowLegend] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [assetSetupFacility, setAssetSetupFacility] = useState(null)

  // Listen for Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        loadUserProfile()
          .catch(() => {}) // profile load failure shouldn't block auth
          .finally(() => setAuthState(true))
      } else {
        clearUserProfile()
        setAuthState(false)
      }
    })
    return unsub
  }, [])

  // Load facility when authed
  useEffect(() => {
    if (authState) {
      loadActiveFacility().then(setFacility)
    } else {
      setFacility(null)
    }
  }, [authState])

  const handleFacilityChange = () => {
    loadActiveFacility().then(setFacility)
  }

  const handleTabChange = (tab) => {
    loadActiveFacility().then(setFacility)
    setActiveTab(tab)
  }

  // Loading state
  if (authState === null) {
    return (
      <div className="fixed inset-0 bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/30 animate-pulse">
            <svg className="w-7 h-7 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7M4 7c0-2 1-3 3-3h10c2 0 3 1 3 3M4 7h16M10 11v6M14 11v6" />
            </svg>
          </div>
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }

  if (!authState) {
    return <LoginScreen onLogin={() => setAuthState(true)} />
  }

  const displayName = auth.currentUser?.displayName || auth.currentUser?.email || ''

  return (
    <div className="flex flex-col bg-gray-900 text-gray-100" style={{ height: '100dvh' }}>
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex-shrink-0 safe-top no-print">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-2.5">
            <div>
              <h1 className="text-sm font-bold text-white leading-tight">Fuel Farm Inspector</h1>
              {displayName && (
                <p className="text-xs text-gray-500 truncate max-w-[120px]">
                  {displayName}
                  {isWorker() && <span className="text-amber-500/60 ml-1">(Worker)</span>}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
          {/* Help button */}
          <button
            onClick={() => setShowHelp(true)}
            className="p-1.5 text-gray-500 hover:text-amber-400 transition-colors"
            aria-label="Help"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          {/* Logout button */}
          <button
            onClick={() => signOut(auth)}
            className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
            aria-label="Sign out"
            title="Sign out"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
          </div>

          {/* Active facility badge */}
          <div className="text-right min-w-0">
            {facility ? (
              <div>
                <div className="text-xs font-bold text-amber-400 truncate max-w-[140px]">{facility.name}</div>
                <div className="text-xs text-gray-500 font-mono">{facility.facilityId}</div>
              </div>
            ) : (
              <button
                onClick={() => setActiveTab('settings')}
                className="text-xs text-amber-500 border border-amber-500/30 px-2 py-1 rounded-lg hover:border-amber-500/60 transition-colors"
              >
                Select Facility
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 overflow-hidden flex flex-col max-w-2xl mx-auto w-full" style={{ paddingBottom: '65px' }}>
        {/* Tab: Scan */}
        {activeTab === 'scan' && (
          <ScannerView
            facilityId={facility?.id}
            facility={facility}
          />
        )}

        {/* Tab: Daily */}
        {activeTab === 'daily' && (
          <CalendarGrid
            facilityId={facility?.id}
            facility={facility}
          />
        )}

        {/* Tab: Monthly */}
        {activeTab === 'monthly' && (
          <MonthlyInspection
            facilityId={facility?.id}
            facility={facility}
          />
        )}

        {/* Tab: Settings */}
        {activeTab === 'settings' && (
          <FacilitySetup
            onFacilityChange={handleFacilityChange}
            onOpenAssets={async (fac) => {
              const facilities = await getFacilities()
              const fresh = facilities.find(f => f.id === fac.id) || fac
              setAssetSetupFacility(fresh)
            }}
          />
        )}
      </main>

      {/* Help screen */}
      {showHelp && <HelpScreen onClose={() => setShowHelp(false)} />}

      {/* Asset setup */}
      {assetSetupFacility && (
        <AssetSetup
          facility={assetSetupFacility}
          onClose={() => setAssetSetupFacility(null)}
          onUpdate={handleFacilityChange}
        />
      )}

      {/* Persistent Reference Legend FAB — visible on daily/monthly tabs */}
      {(activeTab === 'daily' || activeTab === 'monthly') && (
        <button
          onClick={() => setShowLegend(true)}
          className="fixed right-4 z-30 no-print w-10 h-10 rounded-full bg-gray-700 border border-gray-600 text-gray-300 hover:text-amber-400 hover:border-amber-500 hover:bg-gray-600 flex items-center justify-center shadow-lg transition-all"
          style={{ bottom: 'calc(65px + env(safe-area-inset-bottom, 0px) + 12px)' }}
          aria-label="Open reference legend"
          title="Sump Code Reference"
        >
          <span className="text-sm font-bold">?</span>
        </button>
      )}

      {/* Reference Legend Modal */}
      {showLegend && (
        <>
          <div
            className="fixed inset-0 bg-black/60 z-50 animate-fade-in"
            onClick={() => setShowLegend(false)}
          />
          <div className="fixed inset-x-4 bottom-4 top-4 z-50 overflow-y-auto rounded-2xl animate-slide-up"
            style={{ maxWidth: '640px', margin: '16px auto' }}
          >
            <ReferenceLegend onClose={() => setShowLegend(false)} />
          </div>
        </>
      )}

      {/* Bottom navigation */}
      <Navigation activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )
}
