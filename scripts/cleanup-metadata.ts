#!/usr/bin/env tsx

import * as fs from "fs";
import * as path from "path";

interface MemeMetadata {
  id: string;
  title: string;
  filename: string;
  tags?: string[];
  dialogue?: string;
  cast?: string[];
  episode?: {
    number?: number;
    special?: string;
  };
  timestamp?: string;
  popularity?: number;
}

interface MetadataFile {
  version: string;
  lastUpdated: string;
  totalCount: number;
  regularCast: string[];
  popularTags: string[];
  memes: MemeMetadata[];
}

const ASSETS_PATH = path.join(
  process.env.HOME!,
  ".config/raycast/extensions/mudozzal/assets"
);
const MEMES_PATH = path.join(ASSETS_PATH, "memes");
const METADATA_PATH = path.join(ASSETS_PATH, "metadata.json");

async function cleanupMetadata() {
  console.log("🔍 메타데이터 정리 시작...\n");

  // 1. metadata.json 읽기
  const rawData = fs.readFileSync(METADATA_PATH, "utf-8");
  const metadata: MetadataFile = JSON.parse(rawData);

  console.log(`📊 전체 항목 수: ${metadata.memes.length}`);

  // 2. 실제 파일이 존재하는지 확인
  const validMemes: MemeMetadata[] = [];
  const missingFiles: string[] = [];

  for (const meme of metadata.memes) {
    const filePath = path.join(MEMES_PATH, meme.filename);

    if (fs.existsSync(filePath)) {
      validMemes.push(meme);
    } else {
      missingFiles.push(`${meme.id}: ${meme.filename}`);
      console.log(`❌ 파일 없음: ${meme.filename}`);
    }
  }

  console.log(`\n✅ 유효한 항목: ${validMemes.length}`);
  console.log(`❌ 누락된 파일: ${missingFiles.length}`);

  if (missingFiles.length === 0) {
    console.log("\n🎉 정리할 항목이 없습니다!");
    return;
  }

  // 3. 인기 태그 재계산
  const tagCount = new Map<string, number>();
  validMemes.forEach((m) => {
    m.tags?.forEach((t) => {
      tagCount.set(t, (tagCount.get(t) || 0) + 1);
    });
  });
  const popularTags = Array.from(tagCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([tag]) => tag);

  // 4. 새 metadata.json 생성
  const cleanedMetadata: MetadataFile = {
    version: metadata.version,
    lastUpdated: new Date().toISOString(),
    totalCount: validMemes.length,
    regularCast: metadata.regularCast,
    popularTags,
    memes: validMemes,
  };

  // 5. 백업 생성
  const backupPath = METADATA_PATH + `.backup.${Date.now()}`;
  fs.copyFileSync(METADATA_PATH, backupPath);
  console.log(`\n💾 백업 생성: ${backupPath}`);

  // 6. 정리된 metadata.json 저장
  fs.writeFileSync(
    METADATA_PATH,
    JSON.stringify(cleanedMetadata, null, 2),
    "utf-8"
  );

  console.log(`\n✅ metadata.json 업데이트 완료!`);
  console.log(`   ${metadata.totalCount} → ${cleanedMetadata.totalCount} (${missingFiles.length}개 제거)`);

  console.log("\n🗑️  제거된 항목:");
  missingFiles.forEach((file) => console.log(`   - ${file}`));
}

cleanupMetadata().catch((error) => {
  console.error("❌ 에러 발생:", error);
  process.exit(1);
});
