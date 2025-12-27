import Link from "next/link"
import Image from "next/image"

export default function ProductCard({ product }) {
  return (
    <Link href={`/products/${product.id}`}>
      <div className="group cursor-pointer">
        <div className="aspect-square relative overflow-hidden rounded-lg bg-gray-100 mb-4">
          <Image
            src={product.image || "/placeholder.svg"}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        <h3 className="font-medium mb-2">{product.name}</h3>
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold">{product.price.toLocaleString()}원</p>
          {product.inStock && (
            <span className="text-xs text-green-600 border border-green-600 px-2 py-1 rounded">재고 있음</span>
          )}
        </div>
      </div>
    </Link>
  )
}
