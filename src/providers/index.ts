import * as path from "path";
import { environment } from "@raycast/api";
import type { IMemeProvider, ProviderType } from "../types";
import { LocalProvider } from "./local-provider";
import { ApiProvider } from "./api-provider";
import { getPreferences } from "../preferences";

/**
 * Provider Factory
 * 설정에 따라 적절한 Provider 인스턴스를 생성
 */
export function createProvider(type?: ProviderType): IMemeProvider {
  const prefs = getPreferences();

  // 명시적 타입 지정 또는 설정에서 가져오기
  const providerType = type ?? prefs.providerType ?? "local";

  switch (providerType) {
    case "local":
      // assets 폴더에서 이미지와 메타데이터 로드
      return new LocalProvider({
        localPath: path.join(environment.assetsPath, "memes"),
        metadataPath: path.join(environment.assetsPath, "metadata.json"),
      });

    case "api":
      return new ApiProvider({
        apiEndpoint: prefs.apiEndpoint,
        apiKey: prefs.apiKey,
      });

    default:
      throw new Error(`Unknown provider type: ${providerType}`);
  }
}

/**
 * 싱글톤 Provider 인스턴스
 * 초기화 후 재사용
 */
let providerInstance: IMemeProvider | null = null;

/**
 * Provider 인스턴스 가져오기 (자동 초기화)
 */
export async function getProvider(): Promise<IMemeProvider> {
  if (!providerInstance || !providerInstance.isReady()) {
    providerInstance = createProvider();
    await providerInstance.initialize();
  }
  return providerInstance;
}

/**
 * Provider 인스턴스 리셋 (설정 변경 시)
 */
export function resetProvider(): void {
  providerInstance = null;
}

// Provider 클래스 내보내기
export { LocalProvider } from "./local-provider";
export { ApiProvider } from "./api-provider";
