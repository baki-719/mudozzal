import type { MemeImage, SearchResult, SearchOptions } from "./meme";
import type { CastMember } from "./metadata";

/**
 * Provider 인터페이스 - 모든 데이터 소스가 구현해야 함
 * LocalProvider, ApiProvider 모두 이 인터페이스를 따름
 */
export interface IMemeProvider {
  /**
   * Provider 고유 식별자
   */
  readonly id: string;

  /**
   * Provider 표시 이름
   */
  readonly name: string;

  /**
   * 검색 수행
   * @param term 검색어 (태그, 대사 등)
   * @param options 검색 옵션 (필터, 페이지네이션)
   */
  search(term: string, options?: SearchOptions): Promise<SearchResult>;

  /**
   * ID로 특정 밈 조회 (즐겨찾기 복원용)
   */
  getMemes(ids: string[]): Promise<MemeImage[]>;

  /**
   * 전체 밈 목록 (기본 표시용)
   */
  getAll(options?: SearchOptions): Promise<SearchResult>;

  /**
   * 사용 가능한 출연진 목록 (필터 UI용)
   */
  getCastMembers(): Promise<CastMember[]>;

  /**
   * 사용 가능한 태그 목록 (자동완성용)
   */
  getTags(): Promise<string[]>;

  /**
   * Provider 초기화 (메타데이터 로드 등)
   */
  initialize(): Promise<void>;

  /**
   * Provider가 준비되었는지 확인
   */
  isReady(): boolean;

  /**
   * 밈 삭제 (이미지 파일 + 메타데이터)
   * @param id 삭제할 밈 ID
   * @returns 삭제 성공 여부
   */
  deleteMeme(id: string): Promise<boolean>;
}

/**
 * Provider 생성 옵션
 */
export interface ProviderOptions {
  /** 로컬 이미지 폴더 경로 (LocalProvider용) */
  localPath?: string;
  /** 메타데이터 파일 경로 (LocalProvider용) */
  metadataPath?: string;
  /** API 엔드포인트 (ApiProvider용) */
  apiEndpoint?: string;
  /** API 키 (ApiProvider용) */
  apiKey?: string;
}

/**
 * Provider 타입
 */
export type ProviderType = "local" | "api";

/**
 * Provider 팩토리 타입
 */
export type ProviderFactory = (options: ProviderOptions) => IMemeProvider;
