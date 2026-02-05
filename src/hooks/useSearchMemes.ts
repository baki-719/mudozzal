import { useCachedPromise } from "@raycast/utils";
import { getProvider } from "../providers";
import type { MemeImage, SearchOptions, CastMember, FilterState } from "../types";

interface UseSearchMemesOptions {
  term: string;
  filters: FilterState;
  viewMode: "search" | "favorites" | "recent";
}

interface UseSearchMemesResult {
  results: MemeImage[];
  isLoading: boolean;
  error?: Error;
  pagination?: {
    onLoadMore: () => void;
    hasMore: boolean;
    pageSize: number;
  };
  castOptions: { label: string; value: CastMember }[];
  tagOptions: { label: string; value: string }[];
  revalidate: () => void;
}

/**
 * 밈 검색 훅
 */
export function useSearchMemes({
  term,
  filters,
  viewMode,
}: UseSearchMemesOptions): UseSearchMemesResult {
  // Provider 가져오기 및 검색 실행
  const {
    data,
    isLoading,
    error,
    revalidate,
    pagination,
  } = useCachedPromise(
    async (searchTerm: string, filterState: FilterState) => {
      const provider = await getProvider();

      // 검색 옵션 구성
      const searchOptions: SearchOptions = {
        limit: 50,
        filters: {
          cast: filterState.selectedCast.length > 0 ? filterState.selectedCast : undefined,
          tags: filterState.selectedTags.length > 0 ? filterState.selectedTags : undefined,
          format: filterState.selectedFormat !== "all" ? filterState.selectedFormat : undefined,
        },
      };

      // 검색 실행
      const result = searchTerm.trim()
        ? await provider.search(searchTerm, searchOptions)
        : await provider.getAll(searchOptions);

      // 출연진 및 태그 목록 가져오기
      const [castMembers, tags] = await Promise.all([
        provider.getCastMembers(),
        provider.getTags(),
      ]);

      return {
        searchResult: result,
        castMembers,
        tags,
      };
    },
    [term, filters],
    {
      keepPreviousData: false,  // 삭제 시 즉시 캐시 무효화하여 크래시 방지
    }
  );

  // 출연진 필터 옵션
  const castOptions: { label: string; value: CastMember }[] = (
    data?.castMembers || []
  ).map((member) => ({
    label: member,
    value: member,
  }));

  // 태그 필터 옵션
  const tagOptions: { label: string; value: string }[] = (
    data?.tags || []
  ).slice(0, 20).map((tag) => ({
    label: tag,
    value: tag,
  }));

  return {
    results: data?.searchResult.results || [],
    isLoading,
    error: error as Error | undefined,
    pagination: data?.searchResult.hasMore
      ? {
          onLoadMore: revalidate,
          hasMore: data.searchResult.hasMore,
          pageSize: 50,
        }
      : undefined,
    castOptions,
    tagOptions,
    revalidate,
  };
}
