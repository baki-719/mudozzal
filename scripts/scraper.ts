#!/usr/bin/env npx tsx

// 즉시 출력 (버퍼링 방지)
process.stdout.write("🚀 스크래퍼 시작...\n");

import { chromium, Browser, Page } from "playwright";
import * as fs from "fs";
import * as path from "path";
import { pipeline } from "stream/promises";
import { Readable } from "stream";
import {
  ScrapedMeme,
  MemeMetadata,
  MetadataFile,
  ScraperOptions,
  CAST_KEYWORDS,
  REGULAR_CAST,
} from "./types.ts";

const BASE_URL = "https://www.jjalbang.today";
const TAG_URL = `${BASE_URL}/tag/무한도전`;

/**
 * CLI 인자 파싱
 */
function parseArgs(): ScraperOptions & { concurrency: number; upgradeExisting: boolean } {
  const args = process.argv.slice(2);
  const options: ScraperOptions & { concurrency: number; upgradeExisting: boolean } = {
    outputDir: path.join(process.env.HOME || "~", "Pictures", "mudozzal"),
    pages: 0, // 0 = 전체
    skipExisting: true,
    dryRun: false,
    delay: 1500,
    headless: true,
    concurrency: 5,
    upgradeExisting: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--output":
      case "-o":
        options.outputDir = args[++i];
        break;
      case "--pages":
      case "-p":
        options.pages = parseInt(args[++i], 10);
        break;
      case "--skip-existing":
        options.skipExisting = true;
        break;
      case "--no-skip":
        options.skipExisting = false;
        break;
      case "--dry-run":
      case "-d":
        options.dryRun = true;
        break;
      case "--delay":
        options.delay = parseInt(args[++i], 10);
        break;
      case "--no-headless":
        options.headless = false;
        break;
      case "--concurrency":
      case "-c":
        options.concurrency = parseInt(args[++i], 10);
        break;
      case "--upgrade-existing":
        options.upgradeExisting = true;
        break;
      case "--help":
      case "-h":
        console.log(`
무한도전 짤 수집 스크립트

사용법:
  npx tsx scraper.ts [옵션]

옵션:
  -o, --output <경로>   저장 경로 (기본: ~/Pictures/mudozzal)
  -p, --pages <수>      수집할 페이지 수 (기본: 0=전체)
  -d, --dry-run         다운로드 없이 목록만 출력
  --skip-existing       이미 있는 파일 건너뛰기 (기본값)
  --no-skip             이미 있는 파일도 다시 다운로드
  --delay <ms>          요청 간 딜레이 (기본: 1500ms)
  --no-headless         브라우저 창 표시
  -c, --concurrency <N> 동시 처리 개수 (기본: 5)
  --upgrade-existing    기존 썸네일을 원본으로 교체
  -h, --help            도움말 표시
`);
        process.exit(0);
    }
  }

  return options;
}

/**
 * 디렉토리 생성
 */
function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 디렉토리 생성: ${dir}`);
  }
}

/**
 * 태그에서 출연진 추출
 */
function extractCastFromTags(tags: string[]): string[] {
  const cast = new Set<string>();

  for (const tag of tags) {
    for (const [member, keywords] of Object.entries(CAST_KEYWORDS)) {
      if (keywords.some((kw) => tag.includes(kw))) {
        cast.add(member);
      }
    }
  }

  return Array.from(cast);
}

/**
 * 파일명 생성 (안전한 문자만 사용)
 */
function sanitizeFilename(name: string, ext: string): string {
  // 특수문자 제거, 공백을 언더스코어로
  const sanitized = name
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_")
    .substring(0, 100); // 최대 100자
  return `${sanitized}.${ext}`;
}

/**
 * 배열을 청크로 분할
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/** 다운로드 실패 카운터 */
let failedDownloads = 0;
let failedUrls: string[] = [];

/**
 * 이미지 다운로드
 */
async function downloadImage(
  url: string,
  filepath: string,
  quiet: boolean = false
): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      failedDownloads++;
      failedUrls.push(url);
      if (!quiet) {
        // 404는 조용히 스킵, 다른 에러만 표시
        if (response.status !== 404) {
          console.error(`❌ 다운로드 실패: ${url} (${response.status})`);
        }
      }
      return false;
    }

    const buffer = await response.arrayBuffer();
    fs.writeFileSync(filepath, Buffer.from(buffer));
    return true;
  } catch (error) {
    failedDownloads++;
    failedUrls.push(url);
    if (!quiet) {
      console.error(`❌ 다운로드 에러: ${url}`, error);
    }
    return false;
  }
}

/**
 * 상세 페이지에서 원본 이미지 URL 추출
 */
async function getOriginalImageUrl(page: Page, sourceUrl: string): Promise<string | null> {
  try {
    await page.goto(sourceUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(1000);

    const originalUrl = await page.evaluate(() => {
      // Schema.org 메타데이터에서 이미지 URL 추출
      const script = document.querySelector('script[type="application/ld+json"]');
      if (script) {
        try {
          const data = JSON.parse(script.textContent || '');
          if (data.image) return data.image;
        } catch {}
      }
      // 또는 메인 이미지에서 추출
      const img = document.querySelector('img[src*="/files/jjalbox/"]') as HTMLImageElement;
      return img?.src || null;
    });

    return originalUrl;
  } catch {
    return null;
  }
}

/**
 * 페이지에서 짤 목록 추출
 */
async function scrapePage(page: Page): Promise<ScrapedMeme[]> {
  return await page.evaluate(() => {
    const memes: ScrapedMeme[] = [];
    const items = document.querySelectorAll("a[href^='/jjalview/']");

    items.forEach((item) => {
      const link = item as HTMLAnchorElement;
      const img = item.querySelector("img") as HTMLImageElement | null;

      if (!img) return;

      // ID 추출
      const match = link.href.match(/\/jjalview\/(\d+)/);
      if (!match) return;

      const sourceId = match[1];

      // 이미지 URL (lazy loading 대응)
      let imageUrl = img.dataset.src || img.src;
      if (imageUrl.startsWith("/")) {
        imageUrl = `https://www.jjalbang.today${imageUrl}`;
      }

      // 썸네일 URL을 그대로 사용 (원본 URL 변환 시 404 에러 발생)
      // 원본 파일명이 썸네일과 완전히 다르기 때문에 썸네일을 직접 다운로드
      const downloadUrl = imageUrl;

      // 제목
      const title = img.alt || img.title || `짤_${sourceId}`;

      // 태그 추출 (같은 컨테이너 내 태그 링크들)
      const tags: string[] = [];
      const parent = item.closest(".jjal-item, .item, article") || item.parentElement;
      if (parent) {
        parent.querySelectorAll("a[href^='/tag/']").forEach((tagLink) => {
          const tagMatch = tagLink.getAttribute("href")?.match(/\/tag\/(.+)/);
          if (tagMatch) {
            try {
              tags.push(decodeURIComponent(tagMatch[1]));
            } catch {
              // 디코딩 실패 시 원본 문자열 사용
              tags.push(tagMatch[1]);
            }
          }
        });
      }

      memes.push({
        sourceId,
        title,
        imageUrl: downloadUrl,
        thumbnailUrl: imageUrl,
        tags,
        sourceUrl: link.href,
      });
    });

    return memes;
  });
}

/**
 * 병렬로 이미지 다운로드
 */
async function downloadInParallel(
  browser: Browser,
  memes: ScrapedMeme[],
  options: ScraperOptions & { concurrency: number; upgradeExisting: boolean },
  existingIds: Set<string>,
  existingMetadata: MemeMetadata[] | null
): Promise<{ newMemes: MemeMetadata[]; downloadCount: number; skipCount: number }> {
  const newMemes: MemeMetadata[] = existingMetadata || [];
  let downloadCount = 0;
  let skipCount = 0;
  let processedCount = 0;

  // 청크로 분할하여 병렬 처리
  const chunks = chunkArray(memes, options.concurrency);

  for (const chunk of chunks) {
    await Promise.all(
      chunk.map(async (scraped) => {
        const memeId = `jjal-${scraped.sourceId}`;

        // 이미 있으면 건너뛰기 (업그레이드 모드가 아닐 때)
        if (options.skipExisting && !options.upgradeExisting && existingIds.has(memeId)) {
          skipCount++;
          processedCount++;
          return;
        }

        // 파일 확장자 추출
        const urlPath = new URL(scraped.imageUrl).pathname;
        const ext = path.extname(urlPath).slice(1) || "jpg";
        const filename = sanitizeFilename(`${scraped.sourceId}_${scraped.title}`, ext);
        const filepath = path.join(options.outputDir, filename);

        // 업그레이드 모드가 아닐 때: 이미 파일이 있으면 건너뛰기
        if (options.skipExisting && !options.upgradeExisting && fs.existsSync(filepath)) {
          skipCount++;
          processedCount++;
          return;
        }

        // 새 브라우저 컨텍스트 생성
        const context = await browser.newContext({
          userAgent:
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        });
        const detailPage = await context.newPage();

        try {
          // 원본 이미지 URL 추출
          const originalUrl = await getOriginalImageUrl(detailPage, scraped.sourceUrl);
          const downloadUrl = originalUrl || scraped.imageUrl;

          processedCount++;
          console.log(
            `⬇️  [${processedCount}/${memes.length}] ${scraped.title.substring(0, 30)}...`
          );

          // 다운로드
          const success = await downloadImage(downloadUrl, filepath, true);

          if (success) {
            downloadCount++;

            // 메타데이터에 이미 있으면 업데이트만
            const existingIndex = newMemes.findIndex((m) => m.id === memeId);
            if (existingIndex >= 0 && options.upgradeExisting) {
              // 기존 메타데이터 유지, 파일명만 업데이트
              newMemes[existingIndex].filename = filename;
            } else if (existingIndex < 0) {
              // 출연진 추출
              const cast = extractCastFromTags(scraped.tags);

              // 새 메타데이터 추가
              const memeMetadata: MemeMetadata = {
                id: memeId,
                title: scraped.title,
                filename,
                tags: scraped.tags.filter((t) => t !== "무한도전"), // 기본 태그 제외
                cast,
                createdAt: new Date().toISOString(),
                sourceUrl: scraped.sourceUrl,
              };

              newMemes.push(memeMetadata);
              existingIds.add(memeId);
            }
          }

          // Rate limiting
          await new Promise((r) => setTimeout(r, options.delay));
        } finally {
          await context.close();
        }
      })
    );
  }

  return { newMemes, downloadCount, skipCount };
}

/**
 * 무한 스크롤로 페이지 로드
 */
async function loadMorePages(
  page: Page,
  targetPages: number,
  delay: number
): Promise<void> {
  let currentPage = 1;
  let lastHeight = 0;
  let noChangeCount = 0;

  console.log(`🔄 페이지 로딩 시작 (목표: ${targetPages === 0 ? "전체" : targetPages}페이지)`);

  while (targetPages === 0 || currentPage < targetPages) {
    // 스크롤 다운
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(delay);

    // 새 콘텐츠 로드 확인
    const newHeight = await page.evaluate(() => document.body.scrollHeight);

    if (newHeight === lastHeight) {
      noChangeCount++;
      if (noChangeCount >= 3) {
        console.log("📄 더 이상 로드할 페이지 없음");
        break;
      }
    } else {
      noChangeCount = 0;
      currentPage++;
      console.log(`📄 페이지 ${currentPage} 로드됨`);
    }

    lastHeight = newHeight;
  }
}

/**
 * 메타데이터 파일 생성/업데이트
 */
function generateMetadata(
  memes: MemeMetadata[],
  outputDir: string
): MetadataFile {
  const allTags = new Map<string, number>();
  memes.forEach((m) => {
    m.tags.forEach((t) => {
      allTags.set(t, (allTags.get(t) || 0) + 1);
    });
  });

  // 인기 태그 (5회 이상 등장, 상위 20개)
  const popularTags = Array.from(allTags.entries())
    .filter(([_, count]) => count >= 5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([tag]) => tag);

  const metadata: MetadataFile = {
    version: "1.0.0",
    lastUpdated: new Date().toISOString(),
    totalCount: memes.length,
    regularCast: REGULAR_CAST,
    popularTags,
    memes,
  };

  const filepath = path.join(outputDir, "metadata.json");
  fs.writeFileSync(filepath, JSON.stringify(metadata, null, 2), "utf-8");
  console.log(`📝 메타데이터 저장: ${filepath}`);

  return metadata;
}

/**
 * 기존 메타데이터 로드
 */
function loadExistingMetadata(outputDir: string): MetadataFile | null {
  const filepath = path.join(outputDir, "metadata.json");
  if (!fs.existsSync(filepath)) return null;

  try {
    const content = fs.readFileSync(filepath, "utf-8");
    return JSON.parse(content) as MetadataFile;
  } catch {
    return null;
  }
}

/**
 * 메인 스크래퍼
 */
async function main(): Promise<void> {
  const options = parseArgs();

  console.log(`
🎬 무한도전 짤 수집기
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📁 저장 경로: ${options.outputDir}
📄 페이지 수: ${options.pages === 0 ? "전체" : options.pages}
⏱️  딜레이: ${options.delay}ms
🔄 동시 처리: ${options.concurrency}개
🔍 Dry Run: ${options.dryRun ? "Yes" : "No"}
⬆️  업그레이드 모드: ${options.upgradeExisting ? "Yes" : "No"}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);

  // 디렉토리 준비
  if (!options.dryRun) {
    ensureDir(options.outputDir);
  }

  // 기존 메타데이터 로드
  const existingMetadata = loadExistingMetadata(options.outputDir);
  const existingIds = new Set(existingMetadata?.memes.map((m) => m.id) || []);
  console.log(`📊 기존 데이터: ${existingIds.size}개`);

  // 브라우저 실행
  console.log("🌐 브라우저 시작...");
  const browser = await chromium.launch({ headless: options.headless });
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  try {
    // 페이지 접속
    console.log(`🔗 ${TAG_URL} 접속 중...`);
    await page.goto(TAG_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(3000);

    // 무한 스크롤로 더 많은 콘텐츠 로드
    await loadMorePages(page, options.pages, options.delay);

    // 짤 목록 추출
    console.log("🔍 짤 목록 추출 중...");
    const scrapedMemes = await scrapePage(page);
    console.log(`✅ ${scrapedMemes.length}개 짤 발견`);

    if (options.dryRun) {
      console.log("\n📋 수집될 짤 목록:");
      scrapedMemes.slice(0, 20).forEach((m, i) => {
        console.log(`  ${i + 1}. ${m.title} (${m.sourceId})`);
        console.log(`     태그: ${m.tags.slice(0, 5).join(", ")}`);
      });
      if (scrapedMemes.length > 20) {
        console.log(`  ... 외 ${scrapedMemes.length - 20}개`);
      }
      return;
    }

    // 이미지 다운로드 및 메타데이터 생성 (병렬 처리)
    const { newMemes, downloadCount, skipCount } = await downloadInParallel(
      browser,
      scrapedMemes,
      options,
      existingIds,
      existingMetadata?.memes || []
    );

    // 메타데이터 저장
    generateMetadata(newMemes, options.outputDir);

    console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ 수집 완료!
   - 새로 다운로드: ${downloadCount}개
   - 건너뛴 파일: ${skipCount}개
   - 다운로드 실패: ${failedDownloads}개
   - 전체 데이터: ${newMemes.length}개
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);

    // 실패한 URL이 많으면 로그 파일로 저장
    if (failedUrls.length > 0 && failedUrls.length <= 50) {
      const logPath = path.join(options.outputDir, "failed-urls.txt");
      fs.writeFileSync(logPath, failedUrls.join("\n"), "utf-8");
      console.log(`📋 실패한 URL 목록: ${logPath}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error("❌ 에러 발생:", error);
  process.exit(1);
});
