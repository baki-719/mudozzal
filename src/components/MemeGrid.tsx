import type { MemeImage, ViewMode } from "../types";
import { MemeGridItem } from "./MemeGridItem";
import { EmptyView } from "./EmptyView";

interface MemeGridProps {
  memes: MemeImage[];
  onFavoriteToggle: (meme: MemeImage) => void;
  onMemeUsed: (meme: MemeImage) => void;
  onMemeDeleted?: () => void;
  isFavorite: (id: string) => boolean;
  searchTerm: string;
  viewMode: ViewMode;
}

export function MemeGrid({
  memes,
  onFavoriteToggle,
  onMemeUsed,
  onMemeDeleted,
  isFavorite,
  searchTerm,
  viewMode,
}: MemeGridProps) {
  if (memes.length === 0) {
    return <EmptyView searchTerm={searchTerm} viewMode={viewMode} />;
  }

  return (
    <>
      {memes.map((meme) => (
        <MemeGridItem
          key={meme.id}
          meme={meme}
          isFavorite={isFavorite(meme.id)}
          onFavoriteToggle={() => onFavoriteToggle(meme)}
          onMemeUsed={() => onMemeUsed(meme)}
          onMemeDeleted={onMemeDeleted}
        />
      ))}
    </>
  );
}
