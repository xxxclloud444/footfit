export default function Footer() {
  return (
    <footer className="border-t mt-20">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-bold text-lg mb-4">FOOTFIT</h3>
            <p className="text-sm text-gray-600">최고의 스타일과 편안함을 제공하는 신발 쇼핑몰입니다.</p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">쇼핑하기</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>모든 상품</li>
              <li>공지사항</li>
              <li>자주 묻는 질문</li>
              <li>1:1 문의</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">고객센터</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>이메일: dcpop28201004@gmail.com</li>
              <li>전화: 010-9960-2644</li>
              <li>운영시간: 평일 10:00 - 18:00 (주말, 공휴일 휴무)</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  )
}
