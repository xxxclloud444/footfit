"use client"

import Link from "next/link"
import { ShoppingCart, User } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useCart } from "@/contexts/CartContext"

export default function Header() {
  const { user, logout } = useAuth()
  const { items } = useCart()

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <header className="border-b">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold">
            FOOTFIT
          </Link>

          <nav className="flex items-center gap-6">
            <Link href="/" className="hover:text-gray-600">
              홈
            </Link>
            <Link href="/products" className="hover:text-gray-600">
              상품목록
            </Link>

            <Link href="/cart" className="relative hover:text-gray-600">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-black text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-4">
                <span className="text-sm">{user.name}님</span>
                <button onClick={logout} className="text-sm hover:text-gray-600">
                  로그아웃
                </button>
              </div>
            ) : (
              <Link href="/login" className="hover:text-gray-600">
                <User className="h-5 w-5" />
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
