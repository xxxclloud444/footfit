# FOOTFIT 인증 시스템

이 폴더에는 로그인과 회원가입 기능을 위한 JSX 컴포넌트가 포함되어 있습니다.

## 파일 구조

- `AuthContext.jsx` - 인증 상태 관리를 위한 React Context
- `Login.jsx` - 로그인 페이지 컴포넌트
- `Signup.jsx` - 회원가입 페이지 컴포넌트

## 사용 방법

### 1. AuthProvider로 앱 감싸기

\`\`\`jsx
import { AuthProvider } from './auth/AuthContext';

function App() {
  return (
    <AuthProvider>
      {/* 여기에 라우터와 다른 컴포넌트들 */}
    </AuthProvider>
  );
}
\`\`\`

### 2. 라우터 설정 (React Router 사용 시)

\`\`\`jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './auth/Login';
import Signup from './auth/Signup';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          {/* 다른 라우트들 */}
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
\`\`\`

### 3. 컴포넌트에서 인증 상태 사용하기

\`\`\`jsx
import { useAuth } from './auth/AuthContext';

function Header() {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <header>
      {isAuthenticated ? (
        <div>
          <span>{user.name}님 환영합니다</span>
          <button onClick={logout}>로그아웃</button>
        </div>
      ) : (
        <div>
          <a href="/login">로그인</a>
          <a href="/signup">회원가입</a>
        </div>
      )}
    </header>
  );
}
\`\`\`

## 주요 기능

- **회원가입**: 이름, 이메일, 비밀번호로 새 계정 생성
- **로그인**: 이메일과 비밀번호로 로그인
- **자동 로그인**: 회원가입 후 자동으로 로그인됨
- **로컬 저장소**: 사용자 정보를 localStorage에 저장
- **유효성 검사**: 입력값 검증 및 에러 메시지 표시

## 주의사항

현재 코드는 데모용으로 localStorage를 사용합니다. 
실제 프로덕션 환경에서는 백엔드 API와 연동하여 사용해야 합니다.
