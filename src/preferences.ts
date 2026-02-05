import { getPreferenceValues } from "@raycast/api";
import type { ProviderType } from "./types";

/**
 * Raycast 설정 타입
 */
export interface Preferences {
  /** 로컬 밈 폴더 경로 */
  localFolderPath: string;
  /** 그리드 아이템 크기 */
  gridItemSize: "small" | "medium" | "large";
  /** Provider 타입 */
  providerType: ProviderType;
  /** API 엔드포인트 */
  apiEndpoint?: string;
  /** API 키 */
  apiKey?: string;
}

/**
 * 설정 값 가져오기
 */
export function getPreferences(): Preferences {
  return getPreferenceValues<Preferences>();
}

/**
 * 그리드 컬럼 수 계산
 */
export function getGridColumns(): number {
  const prefs = getPreferences();
  switch (prefs.gridItemSize) {
    case "large":
      return 3;
    case "medium":
      return 5;
    case "small":
      return 8;
    default:
      return 5;
  }
}

/**
 * 로컬 폴더 경로 가져오기 (~ 확장)
 */
export function getLocalFolderPath(): string {
  const prefs = getPreferences();
  let path = prefs.localFolderPath;

  // ~ 를 홈 디렉토리로 확장
  if (path.startsWith("~")) {
    const home = process.env.HOME || "";
    path = path.replace("~", home);
  }

  return path;
}
