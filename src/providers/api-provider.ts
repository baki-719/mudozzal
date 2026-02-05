import type {
  IMemeProvider,
  ProviderOptions,
  MemeImage,
  SearchResult,
  SearchOptions,
  CastMember,
  ImageFormat,
} from "../types";

/**
 * API 기반 Provider - 미래 클라우드 마이그레이션용 템플릿
 * LocalProvider와 동일한 인터페이스를 구현하므로 전환이 용이
 */
export class ApiProvider implements IMemeProvider {
  readonly id = "api";
  readonly name = "무한도전 짤 API";

  private apiEndpoint: string;
  private apiKey?: string;
  private ready = false;

  constructor(options: ProviderOptions) {
    if (!options.apiEndpoint) {
      throw new Error("ApiProvider requires apiEndpoint option");
    }
    this.apiEndpoint = options.apiEndpoint;
    this.apiKey = options.apiKey;
  }

  async initialize(): Promise<void> {
    // API 헬스체크
    try {
      const response = await this.fetchWithAuth("/health");
      if (!response.ok) {
        throw new Error("API is not available");
      }
      this.ready = true;
    } catch (error) {
      throw new Error(`Failed to connect to API: ${error}`);
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  async search(term: string, options?: SearchOptions): Promise<SearchResult> {
    const params = new URLSearchParams({
      q: term,
      offset: (options?.offset ?? 0).toString(),
      limit: (options?.limit ?? 50).toString(),
    });

    if (options?.filters?.cast?.length) {
      params.set("cast", options.filters.cast.join(","));
    }
    if (options?.filters?.tags?.length) {
      params.set("tags", options.filters.tags.join(","));
    }
    if (options?.sortBy) {
      params.set("sort", options.sortBy);
    }
    if (options?.sortOrder) {
      params.set("order", options.sortOrder);
    }

    const response = await this.fetchWithAuth(`/search?${params}`);
    const data = await response.json();
    return this.transformApiResponse(data);
  }

  async getMemes(ids: string[]): Promise<MemeImage[]> {
    const response = await this.fetchWithAuth(`/memes?ids=${ids.join(",")}`);
    const data = await response.json();
    return data.memes.map((m: ApiMeme) => this.transformApiMeme(m));
  }

  async getAll(options?: SearchOptions): Promise<SearchResult> {
    return this.search("", options);
  }

  async getCastMembers(): Promise<CastMember[]> {
    const response = await this.fetchWithAuth("/cast");
    const data = await response.json();
    return data.cast;
  }

  async getTags(): Promise<string[]> {
    const response = await this.fetchWithAuth("/tags");
    const data = await response.json();
    return data.tags;
  }

  async deleteMeme(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.apiEndpoint}/memes/${id}`, {
        method: "DELETE",
        headers: this.apiKey
          ? { Authorization: `Bearer ${this.apiKey}` }
          : {},
      });
      return response.ok;
    } catch (error) {
      console.error(`Failed to delete meme ${id}:`, error);
      return false;
    }
  }

  private async fetchWithAuth(path: string): Promise<Response> {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    if (this.apiKey) {
      headers["Authorization"] = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(`${this.apiEndpoint}${path}`, { headers });
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    return response;
  }

  private transformApiMeme(apiMeme: ApiMeme): MemeImage {
    return {
      id: apiMeme.id,
      title: apiMeme.title,
      filename: apiMeme.filename,
      imageUrl: apiMeme.image_url,
      thumbnailUrl: apiMeme.thumbnail_url || apiMeme.image_url,
      tags: apiMeme.tags || [],
      dialogue: apiMeme.dialogue,
      cast: apiMeme.cast || [],
      episode: apiMeme.episode,
      timestamp: apiMeme.timestamp,
      format: (apiMeme.format || "jpg") as ImageFormat,
      popularity: apiMeme.popularity,
    };
  }

  private transformApiResponse(response: ApiSearchResponse): SearchResult {
    return {
      results: response.memes.map((m) => this.transformApiMeme(m)),
      total: response.total,
      hasMore: response.has_more,
      nextOffset: response.next_offset,
    };
  }
}

/**
 * API 응답 타입 (내부용)
 */
interface ApiMeme {
  id: string;
  title: string;
  filename: string;
  image_url: string;
  thumbnail_url?: string;
  tags?: string[];
  dialogue?: string;
  cast?: CastMember[];
  episode?: {
    number?: number;
    title?: string;
    special?: string;
  };
  timestamp?: number;
  format?: string;
  popularity?: number;
}

interface ApiSearchResponse {
  memes: ApiMeme[];
  total: number;
  has_more: boolean;
  next_offset?: number;
}
