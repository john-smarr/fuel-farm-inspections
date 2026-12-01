import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyCaiZw0hZzB1isW4Q7Vu9FkKUKFew0UPMc",
  authDomain: "pba-fuel-farm.firebaseapp.com",
  projectId: "pba-fuel-farm",
  storageBucket: "pba-fuel-farm.firebasestorage.app",
  messagingSenderId: "182785079949",
  appId: "1:182785079949:web:23302e291671dd16edc0c4",
  measurementId: "G-375088RX83"
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)

// Firestore with offline persistence (works offline, syncs when back online)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
})
