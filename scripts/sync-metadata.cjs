#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const assetsPath = path.join(process.env.HOME, '.config/raycast/extensions/mudozzal/assets');
const metadataPath = path.join(assetsPath, 'metadata.json');
const memesPath = path.join(assetsPath, 'memes');

console.log('🔍 metadata.json과 실제 파일 동기화 중...\n');

const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
console.log(`📊 metadata.json: ${metadata.memes.length}개`);

const actualFiles = fs.readdirSync(memesPath).filter(f =>
  f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png') ||
  f.endsWith('.gif') || f.endsWith('.webp')
);
console.log(`📁 실제 파일: ${actualFiles.length}개\n`);

// 실제 존재하는 파일만 필터링
const validMemes = [];
const removedMemes = [];

metadata.memes.forEach(m => {
  if (fs.existsSync(path.join(memesPath, m.filename))) {
    validMemes.push(m);
  } else {
    removedMemes.push(m.filename);
  }
});

if (removedMemes.length > 0) {
  console.log(`❌ 제거될 항목 (${removedMemes.length}개):`);
  removedMemes.forEach(f => console.log(`   - ${f}`));
  console.log('');
}

// 인기 태그 재계산
const tagCount = new Map();
validMemes.forEach(m => {
  (m.tags || []).forEach(t => {
    tagCount.set(t, (tagCount.get(t) || 0) + 1);
  });
});
const popularTags = Array.from(tagCount.entries())
  .sort((a, b) => b[1] - a[1])
  .slice(0, 20)
  .map(([tag]) => tag);

// 백업 생성
const backupPath = metadataPath + '.backup.' + Date.now();
fs.copyFileSync(metadataPath, backupPath);
console.log(`💾 백업 생성: ${path.basename(backupPath)}\n`);

// 정리된 metadata.json 저장
const cleaned = {
  ...metadata,
  totalCount: validMemes.length,
  popularTags,
  memes: validMemes,
  lastUpdated: new Date().toISOString()
};

fs.writeFileSync(metadataPath, JSON.stringify(cleaned, null, 2));

console.log(`✅ 완료!`);
console.log(`   ${metadata.memes.length} → ${validMemes.length}개`);
console.log(`   제거: ${removedMemes.length}개\n`);
