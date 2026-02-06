#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const MEMES_DIR = path.join(__dirname, '..', 'assets', 'memes');
const QUALITY = 70; // 압축 품질 (1-100)

console.log('🗜️ 이미지 압축 시작...\n');

// 압축 전 크기
const beforeSize = execSync(`du -sh "${MEMES_DIR}"`).toString().trim();
console.log(`📊 압축 전: ${beforeSize}\n`);

// JPG 파일 목록
const files = fs.readdirSync(MEMES_DIR).filter(f =>
  f.toLowerCase().endsWith('.jpg') || f.toLowerCase().endsWith('.jpeg')
);

console.log(`📁 처리할 파일: ${files.length}개\n`);

let processed = 0;
let errors = 0;
let savedBytes = 0;

for (const file of files) {
  const filePath = path.join(MEMES_DIR, file);
  const beforeStat = fs.statSync(filePath);

  try {
    // macOS sips 명령어로 압축
    execSync(`sips -s format jpeg -s formatOptions ${QUALITY} "${filePath}" --out "${filePath}" 2>/dev/null`, {
      stdio: 'pipe'
    });

    const afterStat = fs.statSync(filePath);
    const saved = beforeStat.size - afterStat.size;
    savedBytes += saved;

    processed++;

    // 진행률 표시 (10개마다)
    if (processed % 50 === 0) {
      console.log(`  진행: ${processed}/${files.length} (${Math.round(processed/files.length*100)}%)`);
    }
  } catch (err) {
    errors++;
  }
}

console.log('');

// 압축 후 크기
const afterSize = execSync(`du -sh "${MEMES_DIR}"`).toString().trim();

console.log('✅ 완료!');
console.log(`📊 압축 전: ${beforeSize}`);
console.log(`📊 압축 후: ${afterSize}`);
console.log(`💾 절약: ${(savedBytes / 1024 / 1024).toFixed(1)}MB`);
console.log(`📁 처리: ${processed}개 성공, ${errors}개 실패`);
