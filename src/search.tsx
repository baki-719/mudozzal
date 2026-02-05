import { useState, useEffect } from "react";
import { Grid, showToast, Toast } from "@raycast/api";
import { useCachedState } from "@raycast/utils";

import { MemeGrid, FilterDropdown, DownloadProgressView } from "./components";
import { useSearchMemes, useFavorites } from "./hooks";
import { getGridColumns } from "./preferences";
import { getProvider } from "./providers";
import { imageDownloader, DownloadProgress } from "./lib/image-downloader";
import type { FilterState, ViewMode, MemeImage } from "./types";
import { DEFAULT_FILTER_STATE } from "./types";

export default function MemeSearch() {
  // 다운로드 상태
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [downloadChecked, setDownloadChecked] = useState(false);

  // 검색어 상태
  const [searchTerm, setSearchTerm] = useState("");

  // 뷰 모드 (캐시됨)
  const [viewMode, setViewMode] = useCachedState<ViewMode>("viewMode", "search");

  // 필터 상태
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTER_STATE);

  // 그리드 컬럼 수
  const columns = getGridColumns();

  // 즐겨찾기 관리
  const {
    favorites,
    recentMemes,
    isLoading: isFavoritesLoading,
    addFavorite,
    removeFavorite,
    isFavorite,
    addRecentMeme,
  } = useFavorites();

  // 검색 결과 (search 모드일 때만)
  const {
    results: searchResults,
    isLoading: isSearchLoading,
    error,
    castOptions,
    tagOptions,
    revalidate,
  } = useSearchMemes({
    term: searchTerm,
    filters,
    viewMode,
  });

  // 첫 실행 시 다운로드 체크
  useEffect(() => {
    (async () => {
      const completed = await imageDownloader.isDownloadComplete();
      if (!completed) {
        setIsDownloading(true);
        try {
          // metadata에서 파일명 목록 가져오기
          const provider = await getProvider();
          const { results } = await provider.getAll({ limit: 1000 });
          const filenames = results.map((m) => m.filename);

          // 다운로드 시작
          await imageDownloader.downloadAllImages(filenames, setDownloadProgress);
        } catch (err) {
          console.error("Download failed:", err);
          showToast({
            style: Toast.Style.Failure,
            title: "다운로드 실패",
            message: String(err),
          });
        }
        setIsDownloading(false);
      }
      setDownloadChecked(true);
    })();
  }, []);

  // 에러 표시
  useEffect(() => {
    if (error) {
      showToast({
        style: Toast.Style.Failure,
        title: "데이터 로드 실패",
        message: error.message,
      });
    }
  }, [error]);

  // 뷰 모드 변경 핸들러
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    // 뷰 모드 변경 시 출연진 필터 초기화
    setFilters((prev) => ({
      ...prev,
      selectedCast: [],
      selectedTags: [],
    }));
  };

  // 필터 변경 핸들러
  const handleFilterChange = (newFilters: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  // 즐겨찾기 토글 핸들러
  const handleFavoriteToggle = async (meme: MemeImage) => {
    if (isFavorite(meme.id)) {
      await removeFavorite(meme.id);
    } else {
      await addFavorite(meme);
    }
  };

  // 밈 사용 핸들러 (최근 사용에 추가)
  const handleMemeUsed = async (meme: MemeImage) => {
    await addRecentMeme(meme);
  };

  // 뷰 모드에 따른 결과 결정
  let displayResults: MemeImage[];
  switch (viewMode) {
    case "favorites":
      displayResults = favorites;
      break;
    case "recent":
      displayResults = recentMemes;
      break;
    case "search":
    default:
      displayResults = searchResults;
      break;
  }

  // 검색어로 필터링 (favorites/recent 모드에서도)
  if (searchTerm && viewMode !== "search") {
    const normalizedTerm = searchTerm.toLowerCase();
    displayResults = displayResults.filter(
      (meme) =>
        meme.title.toLowerCase().includes(normalizedTerm) ||
        meme.dialogue?.toLowerCase().includes(normalizedTerm) ||
        meme.tags?.some((t) => t.toLowerCase().includes(normalizedTerm)) ||
        meme.cast?.some((c) => c.toLowerCase().includes(normalizedTerm))
    );
  }

  // 로딩 상태
  const isLoading = isSearchLoading || isFavoritesLoading;

  // 검색 바 플레이스홀더
  const placeholder =
    viewMode === "favorites"
      ? "즐겨찾기에서 검색..."
      : viewMode === "recent"
        ? "최근 사용에서 검색..."
        : "밈 검색 (태그, 대사, 출연진)...";

  // 다운로드 중이면 진행률 표시
  if (isDownloading || !downloadChecked) {
    return <DownloadProgressView progress={downloadProgress} />;
  }

  return (
    <Grid
      columns={columns}
      inset={Grid.Inset.Small}
      isLoading={isLoading}
      searchBarPlaceholder={placeholder}
      onSearchTextChange={setSearchTerm}
      throttle
      searchBarAccessory={
        <FilterDropdown
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          castOptions={castOptions}
          tagOptions={tagOptions}
          selectedCast={filters.selectedCast}
          selectedTags={filters.selectedTags}
          onFilterChange={handleFilterChange}
        />
      }
    >
      <MemeGrid
        memes={displayResults}
        onFavoriteToggle={handleFavoriteToggle}
        onMemeUsed={handleMemeUsed}
        onMemeDeleted={revalidate}
        isFavorite={isFavorite}
        searchTerm={searchTerm}
        viewMode={viewMode}
      />
    </Grid>
  );
}
