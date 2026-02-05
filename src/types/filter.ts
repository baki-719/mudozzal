import type { CastMember } from "./metadata";
import type { ImageFormat } from "./meme";

/**
 * UI에서 사용하는 필터 옵션 타입
 */
export interface FilterOption<T = string> {
  /** 표시 레이블 */
  label: string;
  /** 실제 값 */
  value: T;
  /** 아이콘 (선택적) */
  icon?: string;
  /** 개수 (선택적) */
  count?: number;
}

/**
 * 출연진 필터 옵션
 */
export type CastFilterOption = FilterOption<CastMember>;

/**
 * 태그 필터 옵션
 */
export type TagFilterOption = FilterOption<string>;

/**
 * 포맷 필터 옵션
 */
export type FormatFilterOption = FilterOption<ImageFormat | "all">;

/**
 * 뷰 모드
 */
export type ViewMode = "search" | "favorites" | "recent";

/**
 * 전체 필터 상태
 */
export interface FilterState {
  /** 선택된 출연진 */
  selectedCast: CastMember[];
  /** 선택된 태그 */
  selectedTags: string[];
  /** 선택된 포맷 */
  selectedFormat: ImageFormat | "all";
  /** 검색어 */
  searchTerm: string;
  /** 뷰 모드 */
  viewMode: ViewMode;
}

/**
 * 기본 필터 상태
 */
export const DEFAULT_FILTER_STATE: FilterState = {
  selectedCast: [],
  selectedTags: [],
  selectedFormat: "all",
  searchTerm: "",
  viewMode: "search",
};
