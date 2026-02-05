import type { CastMember, EpisodeInfo } from "./metadata";

/**
 * 이미지 포맷 타입
 */
export type ImageFormat = "jpg" | "jpeg" | "png" | "gif" | "webp";

/**
 * 앱 내부에서 사용하는 밈 이미지 타입
 * Provider에서 변환된 통일된 형태
 */
export interface MemeImage {
  /** 고유 식별자 */
  id: string;
  /** 표시 제목 */
  title: string;
  /** 파일명 */
  filename: string;
  /** 로컬 파일 경로 (LocalProvider용) */
  localPath?: string;
  /** 이미지 URL (Grid 표시용) */
  imageUrl: string;
  /** 썸네일 URL (빠른 로딩용) */
  thumbnailUrl: string;
  /** 태그 배열 */
  tags: string[];
  /** 대사/설명 */
  dialogue?: string;
  /** 출연진 */
  cast: CastMember[];
  /** 에피소드 정보 */
  episode?: EpisodeInfo;
  /** 타임스탬프 */
  timestamp?: number;
  /** 이미지 포맷 */
  format: ImageFormat;
  /** 인기도 점수 */
  popularity?: number;
}

/**
 * 검색 결과 타입
 */
export interface SearchResult {
  /** 검색된 밈 목록 */
  results: MemeImage[];
  /** 전체 결과 수 */
  total: number;
  /** 더 많은 결과가 있는지 */
  hasMore: boolean;
  /** 다음 페이지 오프셋 */
  nextOffset?: number;
}

/**
 * 검색 필터
 */
export interface SearchFilters {
  /** 출연진 필터 */
  cast?: CastMember[];
  /** 태그 필터 */
  tags?: string[];
  /** 포맷 필터 */
  format?: ImageFormat;
  /** 에피소드 필터 */
  episode?: {
    number?: number;
    special?: string;
  };
}

/**
 * 정렬 기준
 */
export type SortBy = "popularity" | "recent" | "alphabetical" | "random";

/**
 * 정렬 방향
 */
export type SortOrder = "asc" | "desc";

/**
 * 검색 옵션
 */
export interface SearchOptions {
  /** 결과 오프셋 (페이지네이션) */
  offset?: number;
  /** 결과 제한 수 */
  limit?: number;
  /** 필터 조건 */
  filters?: SearchFilters;
  /** 정렬 기준 */
  sortBy?: SortBy;
  /** 정렬 방향 */
  sortOrder?: SortOrder;
}
