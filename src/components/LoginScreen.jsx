import React, { useState } from 'react'
import { auth, db } from '../data/firebase'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'

// --- Logo ---

function Logo() {
  return (
    <div className="mb-10 text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/30">
        <svg className="w-9 h-9 text-gray-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7M4 7c0-2 1-3 3-3h10c2 0 3 1 3 3M4 7h16M10 11v6M14 11v6" />
        </svg>
      </div>
      <h1 className="text-xl font-black text-white">Fuel Farm Inspector</h1>
    </div>
  )
}

// --- Password visibility toggle button ---

function EyeButton({ show, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
      tabIndex={-1}
    >
      {show ? (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        </svg>
      ) : (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      )}
    </button>
  )
}

// --- Friendly error messages ---

function friendlyError(code) {
  switch (code) {
    case 'auth/email-already-in-use': return 'An account with that email already exists. Try signing in.'
    case 'auth/invalid-email': return 'Please enter a valid email address.'
    case 'auth/weak-password': return 'Password must be at least 6 characters.'
    case 'auth/user-not-found': return 'No account found with that email.'
    case 'auth/wrong-password': return 'Incorrect password.'
    case 'auth/invalid-credential': return 'Invalid email or password.'
    case 'auth/too-many-requests': return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed': return 'Network error. Check your connection.'
    default: return 'Something went wrong. Please try again.'
  }
}

// --- Main component with sign-up / sign-in toggle ---

export default function LoginScreen({ onLogin }) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (isSignUp) {
      if (!displayName.trim()) return setError('Name is required')
      if (password.length < 6) return setError('Password must be at least 6 characters')
      if (password !== confirm) return setError('Passwords do not match')
    }

    setLoading(true)
    try {
      if (isSignUp) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
        await updateProfile(cred.user, { displayName: displayName.trim() })
        const code = inviteCode.trim()
        if (code) {
          const workerUid = cred.user.uid
          await setDoc(doc(db, 'users', workerUid, 'profile'), {
            role: 'worker',
            adminUid: code,
          })
          await setDoc(doc(db, 'users', code, 'workers', workerUid), {
            email: email.trim(),
            displayName: displayName.trim(),
            createdAt: new Date().toISOString(),
          })
        }
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
      onLogin()
    } catch (err) {
      setError(friendlyError(err.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col items-center justify-center p-6">
      <Logo />
      <p className="text-sm text-gray-400 mb-6 text-center -mt-6">
        {isSignUp ? 'Create your account to get started.' : 'Sign in to continue'}
      </p>
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        {isSignUp && (
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Your Name</label>
            <input
              type="text"
              value={displayName}
              onChange={e => { setDisplayName(e.target.value); setError('') }}
              placeholder="e.g. John Smith"
              autoComplete="name"
              className="input-field"
            />
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Email</label>
          <input
            type="email"
            value={email}
            onChange={e => { setEmail(e.target.value); setError('') }}
            placeholder="name@example.com"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="email"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => { setPassword(e.target.value); setError('') }}
              placeholder={isSignUp ? 'At least 6 characters' : 'Password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              className="input-field pr-10"
            />
            <EyeButton show={showPassword} onToggle={() => setShowPassword(v => !v)} />
          </div>
        </div>
        {isSignUp && (
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Confirm Password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={e => { setConfirm(e.target.value); setError('') }}
              placeholder="Repeat password"
              autoComplete="new-password"
              className="input-field"
            />
          </div>
        )}
        {isSignUp && (
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Invite Code <span className="text-gray-600">(optional)</span></label>
            <input
              type="text"
              value={inviteCode}
              onChange={e => { setInviteCode(e.target.value); setError('') }}
              placeholder="Enter code from your admin"
              autoCapitalize="none"
              autoCorrect="off"
              className="input-field"
            />
            <p className="text-xs text-gray-600 mt-1">Only needed if joining an existing team as a worker.</p>
          </div>
        )}
        {error && (
          <p className="text-sm text-red-400 bg-red-900/20 border border-red-800/40 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-3 text-base font-semibold mt-2 disabled:opacity-50"
        >
          {loading
            ? (isSignUp ? 'Creating account...' : 'Signing in...')
            : (isSignUp ? 'Create Account' : 'Sign In')}
        </button>
      </form>
      <button
        onClick={() => { setIsSignUp(v => !v); setError('') }}
        className="mt-6 text-sm text-gray-500 hover:text-amber-400 transition-colors"
      >
        {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
      </button>
    </div>
  )
}
