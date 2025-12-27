"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

interface User {
  name: string
  email: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => boolean
  signup: (name: string, email: string, password: string) => boolean
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("footfit_user")
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
  }, [])

  const login = (email: string, password: string): boolean => {
    // Simple demo login - in production, this would call an API
    const storedUsers = localStorage.getItem("footfit_users")
    const users = storedUsers ? JSON.parse(storedUsers) : []

    const foundUser = users.find((u: any) => u.email === email && u.password === password)

    if (foundUser) {
      const userData = { name: foundUser.name, email: foundUser.email }
      setUser(userData)
      localStorage.setItem("footfit_user", JSON.stringify(userData))
      return true
    }

    return false
  }

  const signup = (name: string, email: string, password: string): boolean => {
    // Simple demo signup - in production, this would call an API
    const storedUsers = localStorage.getItem("footfit_users")
    const users = storedUsers ? JSON.parse(storedUsers) : []

    // Check if email already exists
    if (users.some((u: any) => u.email === email)) {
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
