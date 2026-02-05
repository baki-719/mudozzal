/**
 * 출연진 멤버 타입
 */
export type CastMember =
  // 정규 멤버
  | "유재석"
  | "박명수"
  | "정준하"
  | "정형돈"
  | "노홍철"
  | "하하"
  | "길"
  // 자주 출연한 게스트
  | "김태호"
  | "전진"
  | "황광희"
  | "조세호"
  | "양세형"
  // 기타
  | string;

/**
 * 에피소드 정보
 */
export interface EpisodeInfo {
  /** 회차 번호 */
  number?: number;
  /** 에피소드 제목/특집명 */
  title?: string;
  /** 방영일 (YYYY-MM-DD) */
  airDate?: string;
  /** 특집/코너명 */
  special?: string;
}

/**
 * 단일 밈 이미지의 메타데이터
 */
export interface MemeMetadata {
  /** 고유 식별자 */
  id: string;
  /** 밈 제목/이름 */
  title: string;
  /** 파일명 (확장자 포함) */
  filename: string;
  /** 검색용 태그 배열 */
  tags: string[];
  /** 밈의 대사 또는 설명 텍스트 */
  dialogue?: string;
  /** 등장 출연진 */
  cast: CastMember[];
  /** 에피소드 정보 */
  episode?: EpisodeInfo;
  /** 영상 내 타임스탬프 (초 단위) */
  timestamp?: number;
  /** 추가 주석/컨텍스트 */
  context?: string;
  /** 사용 빈도/인기도 점수 (정렬용) */
  popularity?: number;
  /** 등록일 */
  createdAt?: string;
  /** 원본 출처 URL */
  sourceUrl?: string;
}

/**
 * metadata.json 파일의 전체 구조
 */
export interface MetadataFile {
  /** 스키마 버전 */
  version: string;
  /** 마지막 업데이트 일시 */
  lastUpdated: string;
  /** 총 밈 개수 */
  totalCount: number;
  /** 정규 출연진 목록 (필터 UI용) */
  regularCast: CastMember[];
  /** 인기 태그 목록 (자동완성용) */
  popularTags: string[];
  /** 밈 메타데이터 배열 */
  memes: MemeMetadata[];
}

/**
 * 정규 출연진 목록
 */
export const REGULAR_CAST: CastMember[] = [
  "유재석",
  "박명수",
  "정준하",
  "정형돈",
  "노홍철",
  "하하",
  "길",
];
