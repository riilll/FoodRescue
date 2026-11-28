import { createContext, useContext, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

function bacaUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(bacaUser)

  function simpanLogin(token, dataUser) {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(dataUser))
    setUser(dataUser)
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  async function refreshUser() {
    try {
      const res = await api.get('/auth/me')
      const baru = { ...user, ...res.data.data }
      localStorage.setItem('user', JSON.stringify(baru))
      setUser(baru)
    } catch {
      // abaikan, saldo lama tetap tampil
    }
  }

  return (
    <AuthContext.Provider value={{ user, simpanLogin, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}