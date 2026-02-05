# 무한도전 짤 검색 (mudozzal)

무한도전 명장면 806개를 빠르게 검색하고 클립보드에 복사하는 Raycast 플러그인

## ✨ 주요 기능

### 🔍 검색
- **빠른 검색**: 제목, 대사, 출연진, 태그로 즉시 검색
- **필터링**: 출연진별, 태그별, 이미지 포맷별 필터링
- **Grid 뷰**: 한눈에 보기 쉬운 썸네일 그리드

### 📋 복사 기능
- **이미지 복사** (`Enter`): 이미지를 클립보드에 바로 복사
- **대사 복사** (`⌘⇧C`): 명대사만 따로 복사
- **파일 경로 복사** (`⌘⌥C`): 로컬 파일 경로 복사

### ⭐ 즐겨찾기 & 최근 사용
- **즐겨찾기** (`⌘S`): 자주 쓰는 짤을 저장
- **최근 사용**: 최근 복사한 짤 자동 기록
- **뷰 모드 전환**: 전체 검색 / 즐겨찾기 / 최근 사용

### 🎬 기타 기능
- **미리보기** (`⌘Y`): Quick Look으로 이미지 미리보기
- **Finder에서 열기** (`⌘⇧O`): 파일 위치 확인
- **이미지 삭제** (`⌘⇧⌫`): 불필요한 이미지 삭제

## 📦 설치 방법

### Raycast Store에서 설치 (권장)
1. Raycast 실행 (`⌘Space`)
2. "Store" 검색
3. "무한도전 짤" 검색 후 설치

### 수동 설치 (개발자용)
```bash
git clone https://github.com/yourusername/mudozzal.git
cd mudozzal
npm install
npm run dev
```

## 🎯 사용 방법

1. Raycast 실행 (`⌘Space`)
2. "무한도전" 또는 "짤" 검색
3. 원하는 이미지 선택 후 `Enter`로 복사

### ⌨️ 키보드 단축키

| 단축키 | 기능 |
|--------|------|
| `Enter` | 이미지 복사 |
| `⌘S` | 즐겨찾기 추가/제거 |
| `⌘Y` | 미리보기 |
| `⌘⇧C` | 대사 복사 |
| `⌘⇧O` | Finder에서 열기 |
| `⌘⇧⌫` | 이미지 삭제 |
| `⌘⌥C` | 파일 경로 복사 |
| `⌘⌥1/2/3` | 출연진/태그/에피소드 정보 복사 |

## 🛠 기술 스택

- **Framework**: React + TypeScript
- **Platform**: Raycast API
- **State Management**: Raycast Utils (useCachedPromise, useCachedState)
- **Data**: 로컬 JSON 기반 메타데이터 (806개 짤 포함)

## 📁 프로젝트 구조

```
mudozzal/
├── assets/                 # 이미지 및 메타데이터 (806개)
│   ├── memes/              # 무한도전 짤 이미지
│   └── metadata.json       # 짤 메타데이터
├── src/
│   ├── search.tsx          # 메인 검색 커맨드
│   ├── types/              # TypeScript 타입 정의
│   ├── providers/          # 데이터 Provider (Local)
│   ├── hooks/              # React 커스텀 훅
│   ├── components/         # UI 컴포넌트
│   └── lib/                # 검색 엔진 등 유틸리티
└── scripts/                # 메타데이터 동기화 스크립트
```

## 🔧 개발

### 개발 모드 실행
```bash
npm run dev
```

### 빌드
```bash
npm run build
```

### 메타데이터 동기화
이미지 파일을 수동으로 추가/삭제한 경우:
```bash
node scripts/sync-metadata.cjs
```

## 📊 데이터 구조

### metadata.json 형식
```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-02-05T09:57:22.643Z",
  "totalCount": 806,
  "regularCast": ["유재석", "박명수", "정준하", "하하", "노홍철", "정형돈", "길"],
  "popularTags": ["무한도전", "명언", "웃음", ...],
  "memes": [
    {
      "id": "jjal-1234",
      "title": "짤 제목",
      "filename": "1234_파일명.jpg",
      "tags": ["태그1", "태그2"],
      "dialogue": "명대사",
      "cast": ["유재석", "박명수"],
      "episode": {
        "number": 287,
        "special": "무한상사"
      },
      "timestamp": "00:15:30",
      "popularity": 95
    }
  ]
}
```

## ⚠️ 알려진 이슈

- **삭제 후 크래시**: 이미지 삭제 후 Raycast가 종료되는 경우가 있습니다. 이는 Raycast의 Grid 컴포넌트 제한사항으로 보이며, 삭제 자체는 정상 작동합니다. 재실행하면 삭제된 상태로 표시됩니다.

## 📝 라이선스

MIT

## 🤝 기여

이슈나 PR은 언제나 환영합니다!

---

Made with ❤️ for 무한도전 팬들
