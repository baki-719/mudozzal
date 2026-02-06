import * as fs from "fs";
import * as path from "path";
import { environment, LocalStorage } from "@raycast/api";

const DOWNLOAD_COMPLETE_KEY = "mudozzal-images-downloaded";
const IMAGE_BASE_URL = "https://raw.githubusercontent.com/baki-719/mudozzal-assets/main/memes";

export interface DownloadProgress {
  current: number;
  total: number;
  percentage: number;
  currentFile: string;
}

/**
 * 이미지 다운로더
 * 첫 실행 시 모든 이미지를 로컬에 다운로드
 */
export class ImageDownloader {
  private cacheDir: string;

  constructor() {
    this.cacheDir = path.join(environment.supportPath, "images");
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  /**
   * 다운로드 완료 여부 확인
   */
  async isDownloadComplete(): Promise<boolean> {
    const completed = await LocalStorage.getItem<boolean>(DOWNLOAD_COMPLETE_KEY);
    return completed === true;
  }

  /**
   * 이미지 로컬 경로 반환
   */
  getLocalPath(filename: string): string {
    return path.join(this.cacheDir, filename);
  }

  /**
   * 이미지가 로컬에 존재하는지 확인
   */
  hasLocalImage(filename: string): boolean {
    return fs.existsSync(this.getLocalPath(filename));
  }

  /**
   * 모든 이미지 다운로드 (진행률 콜백 포함)
   */
  async downloadAllImages(
    filenames: string[],
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<void> {
    const total = filenames.length;
    let downloaded = 0;

    // 동시 다운로드 제한 (10개씩)
    const concurrency = 10;
    for (let i = 0; i < filenames.length; i += concurrency) {
      const batch = filenames.slice(i, i + concurrency);

      await Promise.all(
        batch.map(async (filename) => {
          const localPath = this.getLocalPath(filename);

          // 이미 다운로드된 파일 스킵
          if (fs.existsSync(localPath)) {
            downloaded++;
            onProgress?.({
              current: downloaded,
              total,
              percentage: Math.round((downloaded / total) * 100),
              currentFile: filename,
            });
            return;
          }

          try {
            const url = `${IMAGE_BASE_URL}/${encodeURIComponent(filename)}`;
            const response = await fetch(url);

            if (response.ok) {
              const buffer = await response.arrayBuffer();
              fs.writeFileSync(localPath, Buffer.from(buffer));
            }
          } catch (error) {
            console.error(`Failed to download ${filename}:`, error);
          }

          downloaded++;
          onProgress?.({
            current: downloaded,
            total,
            percentage: Math.round((downloaded / total) * 100),
            currentFile: filename,
          });
        })
      );
    }

    // 완료 표시
    await LocalStorage.setItem(DOWNLOAD_COMPLETE_KEY, true);
  }

  /**
   * 캐시 초기화 (재다운로드 필요 시)
   */
  async clearCache(): Promise<void> {
    if (fs.existsSync(this.cacheDir)) {
      fs.rmSync(this.cacheDir, { recursive: true });
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
    await LocalStorage.removeItem(DOWNLOAD_COMPLETE_KEY);
  }

  /**
   * 캐시 크기 확인 (bytes)
   */
  getCacheSize(): number {
    if (!fs.existsSync(this.cacheDir)) return 0;
    const files = fs.readdirSync(this.cacheDir);
    return files.reduce((total, file) => {
      try {
        const stat = fs.statSync(path.join(this.cacheDir, file));
        return total + stat.size;
      } catch {
        return total;
      }
    }, 0);
  }
}

// 싱글톤 인스턴스
export const imageDownloader = new ImageDownloader();
