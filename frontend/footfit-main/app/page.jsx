import Link from "next/link"
import ProductCard from "@/components/ProductCard"
import { products } from "@/lib/products"

export default function Home() {
  const featuredProducts = products.slice(0, 3)

  return (
    <div>
      <section className="py-20 text-center">
        <h1 className="text-5xl font-bold mb-4">FOOTFIT</h1>
        <p className="text-xl text-gray-600 mb-8">최고의 스타일과 편안함을 경험해보세요</p>
        <Link
          href="/products"
          className="inline-block bg-black text-white px-8 py-3 rounded-lg hover:bg-gray-800 transition-colors"
        >
          상품 둘러보기
        </Link>
      </section>

      <section className="py-12">
        <h2 className="text-3xl font-bold text-center mb-12">추천 상품</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  )
}
