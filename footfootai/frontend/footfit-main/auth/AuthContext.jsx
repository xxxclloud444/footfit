"use client"

import { createContext, useContext, useState, useEffect } from "react"

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("footfit_user")
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
  }, [])

  const login = (email, password) => {
    // Simple demo login - in production, this would call an API
    const storedUsers = localStorage.getItem("footfit_users")
    const users = storedUsers ? JSON.parse(storedUsers) : []

    const foundUser = users.find((u) => u.email === email && u.password === password)

    if (foundUser) {
      const userData = { name: foundUser.name, email: foundUser.email }
      setUser(userData)
      localStorage.setItem("footfit_user", JSON.stringify(userData))
      return true
    }

    return false
  }

  const signup = (name, email, password) => {
    // Simple demo signup - in production, this would call an API
    const storedUsers = localStorage.getItem("footfit_users")
    const users = storedUsers ? JSON.parse(storedUsers) : []

    // Check if email already exists
    if (users.some((u) => u.email === email)) {
      return false
    }

    // Add new user
    const newUser = { name, email, password }
    users.push(newUser)
    localStorage.setItem("footfit_users", JSON.stringify(users))

    // Auto login after signup
    const userData = { name, email }
    setUser(userData)
    localStorage.setItem("footfit_user", JSON.stringify(userData))

    return true
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("footfit_user")
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        signup,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
