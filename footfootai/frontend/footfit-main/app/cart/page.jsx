"use client"

import { useRouter } from "next/navigation"
import Image from "next/image"
import { useCart } from "@/contexts/CartContext"
import { Minus, Plus, Trash2 } from "lucide-react"

export default function CartPage() {
  const router = useRouter()
  const { items, updateQuantity, removeFromCart, total } = useCart()

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">장바구니가 비어있습니다</h1>
        <button
          onClick={() => router.push("/products")}
          className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition-colors"
        >
          쇼핑 계속하기
        </button>
      </div>
    )
  }

  return (
    <div className="py-12">
      <h1 className="text-3xl font-bold mb-8">장바구니</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={`${item.id}-${item.size}`} className="flex gap-4 border rounded-lg p-4">
              <div className="w-24 h-24 relative rounded overflow-hidden bg-gray-100 flex-shrink-0">
                <Image src={item.image || "/placeholder.svg"} alt={item.name} fill className="object-cover" />
              </div>

              <div className="flex-1">
                <h3 className="font-semibold mb-1">{item.name}</h3>
                <p className="text-sm text-gray-600 mb-2">사이즈: {item.size}</p>
                <p className="font-bold">{item.price.toLocaleString()}원</p>
              </div>

              <div className="flex flex-col items-end justify-between">
                <button
                  onClick={() => removeFromCart(item.id, item.size)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-5 w-5" />
                </button>

                <div className="flex items-center gap-2 border rounded">
                  <button
                    onClick={() => updateQuantity(item.id, item.size, item.quantity - 1)}
                    className="p-2 hover:bg-gray-100"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.size, item.quantity + 1)}
                    className="p-2 hover:bg-gray-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="border rounded-lg p-6 sticky top-4">
            <h2 className="text-xl font-bold mb-4">주문 요약</h2>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">상품 금액</span>
                <span>{total.toLocaleString()}원</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">배송비</span>
                <span>무료</span>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>총 결제 금액</span>
                <span>{total.toLocaleString()}원</span>
              </div>
            </div>

            <button className="w-full bg-black text-white py-4 rounded-lg hover:bg-gray-800 transition-colors">
              주문하기
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
