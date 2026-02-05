import { Grid, Icon } from "@raycast/api";

interface EmptyViewProps {
  searchTerm: string;
  viewMode: "search" | "favorites" | "recent";
}

export function EmptyView({ searchTerm, viewMode }: EmptyViewProps) {
  if (viewMode === "favorites") {
    return (
      <Grid.EmptyView
        icon={Icon.Star}
        title="즐겨찾기가 비어있습니다"
        description="밈을 즐겨찾기에 추가하려면 ⌘S를 누르세요"
      />
    );
  }

  if (viewMode === "recent") {
    return (
      <Grid.EmptyView
        icon={Icon.Clock}
        title="최근 사용한 밈이 없습니다"
        description="밈을 복사하면 여기에 표시됩니다"
      />
    );
  }

  if (searchTerm) {
    return (
      <Grid.EmptyView
        icon={Icon.MagnifyingGlass}
        title="검색 결과가 없습니다"
        description={`"${searchTerm}"에 대한 결과를 찾을 수 없습니다`}
      />
    );
  }

  return (
    <Grid.EmptyView
      icon={Icon.Image}
      title="밈을 불러오는 중..."
      description="잠시만 기다려주세요"
    />
  );
}
