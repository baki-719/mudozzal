import * as fs from "fs";
import { promises as fsPromises } from "fs";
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

/**
 * 로컬 폴더 기반 Provider
 * 이미지와 metadata.json이 있는 로컬 폴더에서 데이터를 로드
 */
export class LocalProvider implements IMemeProvider {
  readonly id = "local";
  readonly name = "로컬 폴더";

  private localPath: string;
  private metadataFilePath: string;
  private metadata: Map<string, MemeMetadata> = new Map();
  private allMemes: MemeImage[] = [];
  private castMembers: CastMember[] = [];
  private tags: string[] = [];
  private ready = false;

  constructor(options: ProviderOptions) {
    if (!options.localPath) {
      throw new Error("LocalProvider requires localPath option");
    }
    this.localPath = options.localPath;
    // metadataPath가 제공되면 사용, 아니면 localPath 내에서 찾기
    this.metadataFilePath = options.metadataPath || path.join(this.localPath, "metadata.json");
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
    // 기존 메타데이터와 allMemes 초기화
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

    console.log(`📊 Provider initialized: ${this.allMemes.length} memes loaded`);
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
    // 메타데이터의 regularCast + 실제 데이터에서 추출
    const castSet = new Set<CastMember>(this.castMembers);
    this.allMemes.forEach((m) => {
      m.cast?.forEach((c) => castSet.add(c));
    });
    return Array.from(castSet);
  }

  async getTags(): Promise<string[]> {
    // 메타데이터의 popularTags + 실제 데이터에서 추출
    const tagSet = new Set<string>(this.tags);
    this.allMemes.forEach((m) => {
      m.tags?.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }

  async deleteMeme(id: string): Promise<boolean> {
    const meta = this.metadata.get(id);
    if (!meta) {
      console.warn(`Meme not found: ${id}`);
      return false;
    }

    try {
      // 1. 이미지 파일 삭제 (비동기)
      const filePath = path.join(this.localPath, meta.filename);

      if (fs.existsSync(filePath)) {
        await fsPromises.unlink(filePath);
      }

      // 2. 메모리 상태 업데이트
      this.metadata.delete(id);
      this.allMemes = this.allMemes.filter((m) => m.id !== id);

      // 3. metadata.json 저장
      await this.saveMetadata();

      return true;
    } catch (error) {
      console.error(`Failed to delete meme ${id}:`, error);
      return false;
    }
  }

  private async saveMetadata(): Promise<void> {
    const metadataPath = this.metadataFilePath;

    // 인기 태그 재계산
    const tagCount = new Map<string, number>();
    this.allMemes.forEach((m) => {
      m.tags?.forEach((t) => {
        tagCount.set(t, (tagCount.get(t) || 0) + 1);
      });
    });
    const popularTags = Array.from(tagCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([tag]) => tag);

    const data: MetadataFile = {
      version: "1.0.0",
      lastUpdated: new Date().toISOString(),
      totalCount: this.allMemes.length,
      regularCast: this.castMembers,
      popularTags,
      memes: Array.from(this.metadata.values()),
    };

    await fsPromises.writeFile(metadataPath, JSON.stringify(data, null, 2), "utf-8");
  }

  private transformToMemeImage(meta: MemeMetadata): MemeImage | null {
    const imagePath = path.join(this.localPath, meta.filename);

    // 파일 존재 확인 (조용히 건너뛰기)
    if (!fs.existsSync(imagePath)) {
      return null;
    }

    // 확장자에서 포맷 추출
    const ext = path.extname(meta.filename).slice(1).toLowerCase();
    const format = (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)
      ? ext === "jpeg"
        ? "jpg"
        : ext
      : "jpg") as ImageFormat;

    return {
      id: meta.id,
      title: meta.title,
      filename: meta.filename,
      localPath: imagePath,
      // file:// URL for Raycast Grid
      imageUrl: imagePath,
      thumbnailUrl: imagePath,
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
        return results; // 기본 순서 유지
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
