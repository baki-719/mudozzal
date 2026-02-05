import { useCallback } from "react";
import { useCachedPromise } from "@raycast/utils";
import { showToast, Toast } from "@raycast/api";
import { getProvider } from "../providers";
import type { MemeImage } from "../types";
import {
  getFavoriteIds,
  addToFavorites,
  removeFromFavorites,
  getRecentIds,
  addToRecent,
} from "../lib/favorites";

interface UseFavoritesResult {
  /** 즐겨찾기된 밈 목록 */
  favorites: MemeImage[];
  /** 최근 사용 밈 목록 */
  recentMemes: MemeImage[];
  /** 로딩 상태 */
  isLoading: boolean;
  /** 즐겨찾기 추가 */
  addFavorite: (meme: MemeImage) => Promise<void>;
  /** 즐겨찾기 제거 */
  removeFavorite: (memeId: string) => Promise<void>;
  /** 즐겨찾기 여부 확인 */
  isFavorite: (memeId: string) => boolean;
  /** 최근 사용에 추가 */
  addRecentMeme: (meme: MemeImage) => Promise<void>;
}

/**
 * 즐겨찾기 및 최근 사용 관리 훅
 */
export function useFavorites(): UseFavoritesResult {
  // 즐겨찾기 밈 로드
  const {
    data: favoritesData,
    isLoading: isLoadingFavorites,
    revalidate: revalidateFavorites,
  } = useCachedPromise(async () => {
    const ids = await getFavoriteIds();
    if (ids.length === 0) return { memes: [] as MemeImage[], ids: [] as string[] };

    const provider = await getProvider();
    const memes = await provider.getMemes(ids);

    // ID 순서 유지
    const memeMap = new Map(memes.map((m) => [m.id, m]));
    const orderedMemes = ids
      .map((id) => memeMap.get(id))
      .filter((m): m is MemeImage => m !== undefined);

    return {
      memes: orderedMemes,
      ids: ids,
    };
  });

  // 최근 사용 밈 로드
  const {
    data: recentData,
    isLoading: isLoadingRecent,
    revalidate: revalidateRecent,
  } = useCachedPromise(async () => {
    const ids = await getRecentIds();
    if (ids.length === 0) return [];

    const provider = await getProvider();
    const memes = await provider.getMemes(ids);

    // ID 순서 유지
    const memeMap = new Map(memes.map((m) => [m.id, m]));
    return ids
      .map((id) => memeMap.get(id))
      .filter((m): m is MemeImage => m !== undefined);
  });

  // 즐겨찾기 추가
  const addFavorite = useCallback(
    async (meme: MemeImage) => {
      await addToFavorites(meme.id);
      await revalidateFavorites();
      await showToast({
        style: Toast.Style.Success,
        title: "즐겨찾기에 추가됨",
        message: meme.title,
      });
    },
    [revalidateFavorites]
  );

  // 즐겨찾기 제거
  const removeFavorite = useCallback(
    async (memeId: string) => {
      await removeFromFavorites(memeId);
      await revalidateFavorites();
      await showToast({
        style: Toast.Style.Success,
        title: "즐겨찾기에서 제거됨",
      });
    },
    [revalidateFavorites]
  );

  // 즐겨찾기 여부 확인
  const isFavorite = useCallback(
    (memeId: string) => {
      return favoritesData?.ids.includes(memeId) ?? false;
    },
    [favoritesData]
  );

  // 최근 사용에 추가
  const addRecentMeme = useCallback(
    async (meme: MemeImage) => {
      await addToRecent(meme.id);
      await revalidateRecent();
    },
    [revalidateRecent]
  );

  return {
    favorites: favoritesData?.memes || [],
    recentMemes: recentData || [],
    isLoading: isLoadingFavorites || isLoadingRecent,
    addFavorite,
    removeFavorite,
    isFavorite,
    addRecentMeme,
  };
}
