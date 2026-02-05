import * as fs from "fs";
import * as path from "path";
import type {
  IMemeProvider,
  ProviderOptions,
  MemeImage,
  SearchResult,
  SearchOptions,
  CastMember,
  MemeMetadata,
  MetadataFile,
  ImageFormat,
} from "../types";
import { searchMemes } from "../lib/search-engine";
import { imageDownloader } from "../lib/image-downloader";

/**
 * 원격 이미지 Provider
 * metadata.json은 로컬에서 로드하고, 이미지는 GitHub Raw URL에서 로드
 * Raycast Store 배포를 위해 assets 용량을 최소화
 */
export class RemoteProvider implements IMemeProvider {
  readonly id = "remote";
  readonly name = "원격 이미지";

  /** GitHub Raw URL 베이스 */
  private static readonly IMAGE_BASE_URL =
    "https://raw.githubusercontent.com/baki-719/mudozzal-assets/main/memes";

  private metadataFilePath: string;
  private metadata: Map<string, MemeMetadata> = new Map();
  private allMemes: MemeImage[] = [];
  private castMembers: CastMember[] = [];
  private tags: string[] = [];
  private ready = false;

  constructor(options: ProviderOptions) {
    if (!options.metadataPath) {
      throw new Error("RemoteProvider requires metadataPath option");
    }
    this.metadataFilePath = options.metadataPath;
  }

  async initialize(): Promise<void> {
    const metadataPath = this.metadataFilePath;

    if (!fs.existsSync(metadataPath)) {
      throw new Error(`metadata.json not found at ${metadataPath}`);
    }

    const rawData = fs.readFileSync(metadataPath, "utf-8");
    const metadataFile: MetadataFile = JSON.parse(rawData);

    // 출연진 및 태그 저장
    this.castMembers = metadataFile.regularCast || [];
    this.tags = metadataFile.popularTags || [];

    // 메타데이터를 Map으로 인덱싱
    this.metadata.clear();

    this.allMemes = metadataFile.memes
      .map((meta) => {
        const meme = this.transformToMemeImage(meta);
        if (meme) {
          this.metadata.set(meme.id, meta);
        }
        return meme;
      })
      .filter((m): m is MemeImage => m !== null);

    console.log(`📊 RemoteProvider initialized: ${this.allMemes.length} memes loaded`);
    this.ready = true;
  }

  isReady(): boolean {
    return this.ready;
  }

  async search(term: string, options?: SearchOptions): Promise<SearchResult> {
    if (!term.trim()) {
      return this.getAll(options);
    }

    const filtered = searchMemes(this.allMemes, term, options?.filters);
    return this.paginateResults(filtered, options);
  }

  async getMemes(ids: string[]): Promise<MemeImage[]> {
    const idSet = new Set(ids);
    return this.allMemes.filter((m) => idSet.has(m.id));
  }

  async getAll(options?: SearchOptions): Promise<SearchResult> {
    let results = [...this.allMemes];

    // 필터 적용
    if (options?.filters) {
      results = this.applyFilters(results, options.filters);
    }

    // 정렬 적용
    results = this.sortResults(results, options?.sortBy, options?.sortOrder);

    return this.paginateResults(results, options);
  }

  async getCastMembers(): Promise<CastMember[]> {
    const castSet = new Set<CastMember>(this.castMembers);
    this.allMemes.forEach((m) => {
      m.cast?.forEach((c) => castSet.add(c));
    });
    return Array.from(castSet);
  }

  async getTags(): Promise<string[]> {
    const tagSet = new Set<string>(this.tags);
    this.allMemes.forEach((m) => {
      m.tags?.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }

  async deleteMeme(_id: string): Promise<boolean> {
    // 원격 Provider에서는 삭제 불가
    console.warn("RemoteProvider does not support deletion");
    return false;
  }

  private transformToMemeImage(meta: MemeMetadata): MemeImage | null {
    // 확장자에서 포맷 추출
    const ext = path.extname(meta.filename).slice(1).toLowerCase();
    const format = (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)
      ? ext === "jpeg"
        ? "jpg"
        : ext
      : "jpg") as ImageFormat;

    // 원격 URL 생성
    const imageUrl = `${RemoteProvider.IMAGE_BASE_URL}/${encodeURIComponent(meta.filename)}`;

    // 로컬 파일 경로 확인 (다운로드된 경우)
    const localPath = imageDownloader.getLocalPath(meta.filename);
    const hasLocal = imageDownloader.hasLocalImage(meta.filename);

    return {
      id: meta.id,
      title: meta.title,
      filename: meta.filename,
      // 로컬 파일이 있으면 로컬 경로 사용, 없으면 undefined
      localPath: hasLocal ? localPath : undefined,
      imageUrl,
      // 썸네일도 로컬 우선
      thumbnailUrl: hasLocal ? localPath : imageUrl,
      tags: meta.tags || [],
      dialogue: meta.dialogue,
      cast: meta.cast || [],
      episode: meta.episode,
      timestamp: meta.timestamp,
      format,
      popularity: meta.popularity,
    };
  }

  private applyFilters(
    memes: MemeImage[],
    filters: SearchOptions["filters"]
  ): MemeImage[] {
    if (!filters) return memes;

    let results = memes;

    // 출연진 필터
    if (filters.cast && filters.cast.length > 0) {
      const castSet = new Set(filters.cast);
      results = results.filter((m) =>
        m.cast?.some((c) => castSet.has(c))
      );
    }

    // 태그 필터
    if (filters.tags && filters.tags.length > 0) {
      const tagSet = new Set(filters.tags);
      results = results.filter((m) =>
        m.tags?.some((t) => tagSet.has(t))
      );
    }

    // 포맷 필터
    if (filters.format) {
      results = results.filter((m) => m.format === filters.format);
    }

    return results;
  }

  private sortResults(
    results: MemeImage[],
    sortBy?: SearchOptions["sortBy"],
    sortOrder?: SearchOptions["sortOrder"]
  ): MemeImage[] {
    const order = sortOrder === "asc" ? 1 : -1;

    switch (sortBy) {
      case "popularity":
        return [...results].sort(
          (a, b) => ((b.popularity || 0) - (a.popularity || 0)) * order
        );
      case "alphabetical":
        return [...results].sort(
          (a, b) => a.title.localeCompare(b.title) * order
        );
      case "random":
        return [...results].sort(() => Math.random() - 0.5);
      case "recent":
      default:
        return results;
    }
  }

  private paginateResults(
    results: MemeImage[],
    options?: SearchOptions
  ): SearchResult {
    const offset = options?.offset ?? 0;
    const limit = options?.limit ?? 50;
    const paginated = results.slice(offset, offset + limit);

    return {
      results: paginated,
      total: results.length,
      hasMore: offset + limit < results.length,
      nextOffset: offset + limit,
    };
  }
}
