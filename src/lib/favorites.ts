import { LocalStorage } from "@raycast/api";

const FAVORITES_KEY = "mudozzal-favorites";
const RECENT_KEY = "mudozzal-recent";
const MAX_RECENT = 50;

/**
 * 즐겨찾기 ID 목록 가져오기
 */
export async function getFavoriteIds(): Promise<string[]> {
  const stored = await LocalStorage.getItem<string>(FAVORITES_KEY);
  return stored ? JSON.parse(stored) : [];
}

/**
 * 즐겨찾기 ID 목록 저장
 */
export async function setFavoriteIds(ids: string[]): Promise<void> {
  await LocalStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

/**
 * 즐겨찾기에 추가
 */
export async function addToFavorites(memeId: string): Promise<void> {
  const favorites = await getFavoriteIds();
  if (!favorites.includes(memeId)) {
    favorites.unshift(memeId); // 최신이 앞에
    await setFavoriteIds(favorites);
  }
}

/**
 * 즐겨찾기에서 제거
 */
export async function removeFromFavorites(memeId: string): Promise<void> {
  const favorites = await getFavoriteIds();
  const filtered = favorites.filter((id) => id !== memeId);
  await setFavoriteIds(filtered);
}

/**
 * 즐겨찾기 여부 확인
 */
export async function isFavorite(memeId: string): Promise<boolean> {
  const favorites = await getFavoriteIds();
  return favorites.includes(memeId);
}

/**
 * 최근 사용 ID 목록 가져오기
 */
export async function getRecentIds(): Promise<string[]> {
  const stored = await LocalStorage.getItem<string>(RECENT_KEY);
  return stored ? JSON.parse(stored) : [];
}

/**
 * 최근 사용에 추가 (중복 시 앞으로 이동)
 */
export async function addToRecent(memeId: string): Promise<void> {
  let recent = await getRecentIds();

  // 중복 제거
  recent = recent.filter((id) => id !== memeId);

  // 앞에 추가
  recent.unshift(memeId);

  // 최대 개수 제한
  if (recent.length > MAX_RECENT) {
    recent = recent.slice(0, MAX_RECENT);
  }

  await LocalStorage.setItem(RECENT_KEY, JSON.stringify(recent));
}

/**
 * 최근 사용 목록 초기화
 */
export async function clearRecent(): Promise<void> {
  await LocalStorage.removeItem(RECENT_KEY);
}

/**
 * 모든 저장 데이터 초기화
 */
export async function clearAll(): Promise<void> {
  await LocalStorage.removeItem(FAVORITES_KEY);
  await LocalStorage.removeItem(RECENT_KEY);
}
