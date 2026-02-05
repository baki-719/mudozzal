# 무한도전 짤 검색 (mudozzal)

무한도전 밈/짤을 빠르게 검색하고 클립보드에 복사하는 Raycast 플러그인

## 기능

- **검색**: 태그, 대사, 출연진으로 짤 검색
- **클립보드 복사**: 이미지를 바로 클립보드에 복사
- **즐겨찾기**: 자주 쓰는 짤 저장
- **최근 사용**: 최근 복사한 짤 기록

## 설치

### 1. 의존성 설치

```bash
npm install
```

### 2. 밈 데이터 준비

#### 방법 A: 스크래퍼로 수집

```bash
cd scripts
npm install
npx playwright install chromium
npx tsx scraper.ts --output ~/Pictures/mudozzal --pages 5
```

#### 방법 B: 수동 준비

1. `~/Pictures/mudozzal` 폴더 생성
2. 이미지 파일 복사
3. `metadata.json` 파일 생성 (형식은 `sample-data/metadata.json` 참고)

### 3. 개발 모드 실행

```bash
npm run dev
```

Raycast에서 "밈 검색" 명령어 실행

## 사용법

### 검색
- 검색창에 키워드 입력 (예: "무야호", "유재석", "명언")
- 태그, 대사, 출연진 모두 검색 가능

### 단축키
| 단축키 | 기능 |
|--------|------|
| `Enter` | 이미지 클립보드 복사 |
| `⌘S` | 즐겨찾기 추가/제거 |
| `⌘⇧C` | 대사 복사 |
| `⌘Y` | 미리보기 |
| `⌘⇧O` | Finder에서 열기 |

### 필터
- 드롭다운에서 출연진 필터 선택
- 뷰 모드: 전체 검색 / 즐겨찾기 / 최근 사용

## 프로젝트 구조

```
mudozzal/
├── src/
│   ├── search.tsx          # 메인 커맨드
│   ├── types/              # 타입 정의
│   ├── providers/          # 데이터 소스 추상화
│   ├── hooks/              # React 훅
│   ├── components/         # UI 컴포넌트
│   └── lib/                # 유틸리티
├── scripts/                # 짤 수집 스크립트
└── sample-data/            # 샘플 데이터
```

## 마이그레이션 (Local → API)

Provider 패턴으로 설계되어 있어 API로 전환이 쉽습니다:

1. `src/providers/api-provider.ts`에서 API 연동 구현
2. Raycast 설정에서 Provider 타입을 `api`로 변경
3. API 엔드포인트 입력

## metadata.json 형식

```json
{
  "version": "1.0.0",
  "lastUpdated": "2024-01-15T09:00:00Z",
  "totalCount": 100,
  "regularCast": ["유재석", "박명수", ...],
  "popularTags": ["명언", "웃음", ...],
  "memes": [
    {
      "id": "mudo-001",
      "title": "사람이 안 변해",
      "filename": "image.gif",
      "tags": ["명언", "조언"],
      "dialogue": "사람이 그렇게 안 변해",
      "cast": ["유재석"],
      "episode": { "number": 287, "special": "무한상사" },
      "popularity": 95
    }
  ]
}
```

## 라이선스

MIT
