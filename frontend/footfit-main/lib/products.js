export const products = [
  {
    id: "1",
    name: "반스 핑크 레모네이드 트루 화이트",
    price: 69000,
    image: "/white-sneakers.png",
    description: "깔끔한 화이트 컬러의 클래식 스니커즈입니다. 어떤 스타일에도 잘 어울리며 편안한 착용감을 제공합니다.",
    sizes: [230, 235, 240, 245, 250, 255, 260, 265, 270, 275, 280],
    inStock: true,
    category: "스니커즈",
  },
  {
    id: "2",
    name: "조던 레트로 오프화이트 시카고",
    price: 5000000,
    image: "/black-loafers.png",
    description: "세련된 블랙 컬러의 미니멀 로퍼입니다. 비즈니스 캐주얼부터 정장 스타일까지 다양하게 연출 가능합니다.",
    sizes: [230, 235, 240, 245, 250, 255, 260, 265, 270, 275, 280],
    inStock: true,
    category: "로퍼",
  },
  {
    id: "3",
    name: "아디다스 x 제레미 스캇",
    price: 358300,
    image: "/grey-canvas-shoes.jpg",
    description: "가볍고 편안한 캔버스 소재의 슈즈입니다. 데일리룩에 완벽하게 어울리는 실용적인 디자인입니다.",
    sizes: [230, 235, 240, 245, 250, 255, 260, 265, 270, 275, 280],
    inStock: true,
    category: "캔버스",
  },
]

export function getProductById(id) {
  return products.find((p) => p.id === id)
}
