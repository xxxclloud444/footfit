"use client"

import { createContext, useContext, useState, useEffect } from "react"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const savedUser = localStorage.getItem("footfit_user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const login = (email, password) => {
    const users = JSON.parse(localStorage.getItem("footfit_users") || "[]")
    const user = users.find((u) => u.email === email && u.password === password)

    if (user) {
      const userWithoutPassword = { id: user.id, name: user.name, email: user.email }
      setUser(userWithoutPassword)
      localStorage.setItem("footfit_user", JSON.stringify(userWithoutPassword))
      return { success: true }
    }

    return { success: false, error: "이메일 또는 비밀번호가 일치하지 않습니다." }
  }

  const signup = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem("footfit_users") || "[]")

    if (users.find((u) => u.email === email)) {
      return { success: false, error: "이미 가입된 이메일입니다." }
    }

    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      password,
    }

    users.push(newUser)
    localStorage.setItem("footfit_users", JSON.stringify(users))

    const userWithoutPassword = { id: newUser.id, name: newUser.name, email: newUser.email }
    setUser(userWithoutPassword)
    localStorage.setItem("footfit_user", JSON.stringify(userWithoutPassword))

    return { success: true }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("footfit_user")
  }

  return <AuthContext.Provider value={{ user, login, signup, logout, loading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
