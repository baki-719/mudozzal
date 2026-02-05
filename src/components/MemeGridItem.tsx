import { Grid } from "@raycast/api";
import type { MemeImage } from "../types";
import { MemeActions } from "./MemeActions";

interface MemeGridItemProps {
  meme: MemeImage;
  isFavorite: boolean;
  onFavoriteToggle: () => void;
  onMemeUsed: () => void;
  onMemeDeleted?: () => void;
}

export function MemeGridItem({
  meme,
  isFavorite,
  onFavoriteToggle,
  onMemeUsed,
  onMemeDeleted,
}: MemeGridItemProps) {
  // 서브타이틀 구성
  const subtitleParts: string[] = [];

  if (meme.cast && meme.cast.length > 0) {
    subtitleParts.push(meme.cast.slice(0, 2).join(", "));
  }

  if (meme.episode) {
    if (meme.episode.special) {
      subtitleParts.push(meme.episode.special);
    } else if (meme.episode.number) {
      subtitleParts.push(`${meme.episode.number}회`);
    }
  }

  const subtitle = subtitleParts.join(" · ");

  // 검색용 키워드
  const keywords = [
    ...(meme.tags || []),
    ...(meme.cast || []),
    meme.dialogue || "",
    meme.title,
  ].filter(Boolean);

  return (
    <Grid.Item
      id={meme.id}
      title={meme.title}
      subtitle={subtitle}
      content={{
        source: meme.localPath || meme.imageUrl,
      }}
      keywords={keywords}
      accessory={
        isFavorite
          ? { icon: { source: "star-filled.png", fallback: "⭐" } }
          : undefined
      }
      actions={
        <MemeActions
          meme={meme}
          isFavorite={isFavorite}
          onFavoriteToggle={onFavoriteToggle}
          onMemeUsed={onMemeUsed}
          onMemeDeleted={onMemeDeleted}
        />
      }
    />
  );
}
