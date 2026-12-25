import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  type User,
} from 'firebase/auth'

// Extracted for testability — can be overridden in tests via __setIsClientForTesting
let _isClient = true

export function __setIsClientForTesting(val: boolean) {
  _isClient = val
}

// Um listener por instância de Auth (singleton no cliente).
const listening = new WeakSet<object>()

export function useFirebaseAuth() {
  const user = useState<User | null>('firebase_user', () => null)
  const loading = useState<boolean>('firebase_loading', () => true)
  const error = useState<string | null>('firebase_error', () => null)

  // Client-only initialization
  let auth: ReturnType<typeof useFirebaseClient> | null = null

  if (_isClient) {
    try {
      auth = useFirebaseClient()
      // Sem onMounted: middlewares chamam fora de componente (URL direta/reload).
      if (!import.meta.server && !listening.has(auth)) {
        onAuthStateChanged(auth, (u) => {
          user.value = u
          loading.value = false
        })
        listening.add(auth)
      }
    } catch {
      // Firebase not configured — leave loading=false so middleware allows through
      loading.value = false
    }
  }

  async function login(email: string, password: string) {
    error.value = null
    if (!auth) throw new Error('Firebase not initialized')
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      user.value = cred.user
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  async function sendPasswordReset(email: string) {
    error.value = null
    if (!auth) throw new Error('Firebase not initialized')
    try {
      await sendPasswordResetEmail(auth, email, {
        url: `${window.location.origin}/admin/login`,
        handleCodeInApp: true,
      })
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  async function resetPassword(oobCode: string, newPassword: string) {
    error.value = null
    if (!auth) throw new Error('Firebase not initialized')
    try {
      await verifyPasswordResetCode(auth, oobCode)
      await confirmPasswordReset(auth, oobCode, newPassword)
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  async function logout(redirectTo: string | Event = '/admin/login') {
    if (!auth) return
    await signOut(auth)
    user.value = null
    // @click=logout nas telas admin entrega MouseEvent, não um destino.
    await navigateTo(typeof redirectTo === 'string' ? redirectTo : '/admin/login')
  }

  async function getToken(): Promise<string | null> {
    if (!user.value) return null
    return await user.value.getIdToken()
  }

  /**
   * SPEC área de membro v1.0.0 F1 (A+C): login Google na mesma conta
   * (mesmo e-mail = mesmo members/{email}).
   */
  async function googleLogin() {
    error.value = null
    if (!auth) throw new Error('Firebase not initialized')
    try {
      const provider = new GoogleAuthProvider()
      const cred = await signInWithPopup(auth, provider)
      user.value = cred.user
    } catch (e) {
      error.value = (e as Error).message
      throw e
    }
  }

  return {
    user,
    loading,
    error,
    login,
    sendPasswordReset,
    resetPassword,
    logout,
    getToken,
    googleLogin,
  }
}
