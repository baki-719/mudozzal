/**
 * 수집된 짤 데이터 타입
 */
export interface ScrapedMeme {
  /** 원본 사이트 ID */
  sourceId: string;
  /** 제목 (alt 텍스트) */
  title: string;
  /** 원본 이미지 URL */
  imageUrl: string;
  /** 썸네일 URL */
  thumbnailUrl?: string;
  /** 태그 목록 */
  tags: string[];
  /** 원본 페이지 URL */
  sourceUrl: string;
}

/**
 * 메타데이터 파일의 단일 밈 항목
 */
export interface MemeMetadata {
  id: string;
  title: string;
  filename: string;
  tags: string[];
  dialogue?: string;
  cast: string[];
  episode?: {
    number?: number;
    title?: string;
    special?: string;
  };
  popularity?: number;
  createdAt: string;
  sourceUrl?: string;
}

/**
 * metadata.json 전체 구조
 */
export interface MetadataFile {
  version: string;
  lastUpdated: string;
  totalCount: number;
  regularCast: string[];
  popularTags: string[];
  memes: MemeMetadata[];
}

/**
 * 스크래퍼 옵션
 */
export interface ScraperOptions {
  /** 출력 디렉토리 */
  outputDir: string;
  /** 수집할 페이지 수 (0 = 전체) */
  pages: number;
  /** 이미 있는 파일 건너뛰기 */
  skipExisting: boolean;
  /** 다운로드 없이 목록만 출력 */
  dryRun: boolean;
  /** 요청 간 딜레이 (ms) */
  delay: number;
  /** 헤드리스 모드 */
  headless: boolean;
}

/**
 * 출연진 키워드 매핑
 */
export const CAST_KEYWORDS: Record<string, string[]> = {
  "유재석": ["유재석", "유느님", "국민MC", "재석", "메뚜기"],
  "박명수": ["박명수", "명수옹", "할명수", "명수"],
  "정준하": ["정준하", "준하", "정줜하"],
  "정형돈": ["정형돈", "형돈", "형돈이"],
  "노홍철": ["노홍철", "홍철", "홍철이"],
  "하하": ["하하", "하동훈", "꼬마"],
  "길": ["길", "이준"],
  "김태호": ["김태호", "김태호PD", "태호PD"],
  "전진": ["전진"],
  "황광희": ["황광희", "광희"],
  "조세호": ["조세호", "세호"],
  "양세형": ["양세형", "세형"],
};

/**
 * 정규 출연진 목록
 */
export const REGULAR_CAST = [
  "유재석",
  "박명수",
  "정준하",
  "정형돈",
  "노홍철",
  "하하",
  "길",
];
