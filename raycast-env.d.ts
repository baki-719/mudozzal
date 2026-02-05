/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** 밈 폴더 경로 - 밈 이미지와 metadata.json이 있는 폴더 경로 */
  "localFolderPath": string,
  /** 그리드 크기 - 밈 이미지 표시 크기 */
  "gridItemSize": "small" | "medium" | "large",
  /** 데이터 소스 - 밈 데이터를 가져올 소스 */
  "providerType": "local" | "api",
  /** API 엔드포인트 - API Provider 사용 시 엔드포인트 URL */
  "apiEndpoint"?: string,
  /** API 키 - API Provider 사용 시 인증 키 */
  "apiKey"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `search` command */
  export type Search = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `search` command */
  export type Search = {}
}

