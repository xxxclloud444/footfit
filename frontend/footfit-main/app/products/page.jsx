import ProductCard from "@/components/ProductCard"
import { products } from "@/lib/products"

export default function ProductsPage() {
  return (
    <div className="py-12">
      <h1 className="text-4xl font-bold mb-8">전체 상품</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}
