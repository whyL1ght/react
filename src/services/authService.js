import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { auth, firebaseError } from './firebase'

const ERRORS = {
  'auth/email-already-in-use': 'auth.emailInUse',
  'auth/invalid-email': 'auth.invalidEmail',
  'auth/invalid-credential': 'auth.wrongCredentials',
  'auth/user-not-found': 'auth.wrongCredentials',
  'auth/wrong-password': 'auth.wrongCredentials',
  'auth/too-many-requests': 'auth.tooMany',
  'auth/network-request-failed': 'auth.network',
}

function toMessage(error) {
  return ERRORS[error.code] || 'auth.generic'
}

function ensureAuth() {
  if (!auth) throw new Error(firebaseError)
}

export function subscribeToAuth(callback) {
  if (!auth) {
    callback(null)
    return () => {}
  }
  return onAuthStateChanged(auth, callback)
}

export async function signup(email, password) {
  ensureAuth()
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password)
    return result.user
  } catch (error) {
    throw new Error(toMessage(error))
  }
}

export async function login(email, password) {
  ensureAuth()
  try {
    const result = await signInWithEmailAndPassword(auth, email, password)
    return result.user
  } catch (error) {
    throw new Error(toMessage(error))
  }
}

export function logout() {
  ensureAuth()
  return signOut(auth)
}

export { firebaseError }
