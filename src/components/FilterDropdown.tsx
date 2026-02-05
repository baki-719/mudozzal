import { Grid, Icon, Color } from "@raycast/api";
import type { CastMember, FilterState, ViewMode } from "../types";

interface FilterDropdownProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  castOptions: { label: string; value: CastMember }[];
  tagOptions: { label: string; value: string }[];
  selectedCast: CastMember[];
  selectedTags: string[];
  onFilterChange: (filters: Partial<FilterState>) => void;
}

export function FilterDropdown({
  viewMode,
  onViewModeChange,
  castOptions,
  selectedCast,
  onFilterChange,
}: FilterDropdownProps) {
  const handleChange = (value: string) => {
    // 뷰 모드 변경
    if (["search", "favorites", "recent"].includes(value)) {
      onViewModeChange(value as ViewMode);
      return;
    }

    // 출연진 필터
    if (value.startsWith("cast:")) {
      const castMember = value.replace("cast:", "") as CastMember;
      const isSelected = selectedCast.includes(castMember);

      if (isSelected) {
        // 이미 선택된 경우 제거
        onFilterChange({
          selectedCast: selectedCast.filter((c) => c !== castMember),
        });
      } else {
        // 새로 선택 (단일 선택으로 변경)
        onFilterChange({
          selectedCast: [castMember],
        });
      }
      return;
    }

    // 전체 보기 (필터 초기화)
    if (value === "all") {
      onFilterChange({
        selectedCast: [],
        selectedTags: [],
      });
      onViewModeChange("search");
    }
  };

  // 현재 선택된 값 결정
  let currentValue = viewMode;
  if (selectedCast.length === 1) {
    currentValue = `cast:${selectedCast[0]}` as ViewMode;
  }

  return (
    <Grid.Dropdown
      tooltip="보기 및 필터"
      onChange={handleChange}
      value={currentValue}
    >
      {/* 보기 모드 */}
      <Grid.Dropdown.Section title="보기">
        <Grid.Dropdown.Item
          title="전체 검색"
          value="search"
          icon={Icon.MagnifyingGlass}
        />
        <Grid.Dropdown.Item
          title="즐겨찾기"
          value="favorites"
          icon={{ source: Icon.Star, tintColor: Color.Yellow }}
        />
        <Grid.Dropdown.Item
          title="최근 사용"
          value="recent"
          icon={Icon.Clock}
        />
      </Grid.Dropdown.Section>

      {/* 출연진 필터 */}
      {castOptions.length > 0 && (
        <Grid.Dropdown.Section title="출연진">
          {castOptions.slice(0, 10).map((option) => (
            <Grid.Dropdown.Item
              key={option.value}
              title={option.label}
              value={`cast:${option.value}`}
              icon={
                selectedCast.includes(option.value)
                  ? { source: Icon.CheckCircle, tintColor: Color.Green }
                  : Icon.Person
              }
            />
          ))}
        </Grid.Dropdown.Section>
      )}
    </Grid.Dropdown>
  );
}
