#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const assetsPath = path.join(process.env.HOME, '.config/raycast/extensions/mudozzal/assets');
const metadataPath = path.join(assetsPath, 'metadata.json');

console.log('🏷️  태그 자동 추가 시작...\n');

const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));

// 감정/반응 키워드
const emotionKeywords = {
  '웃음': ['ㅋㅋ', '하하', '웃음', '웃긴', 'ㅎㅎ', '폭소'],
  '당황': ['당황', '멘붕', '어이없'],
  '화남': ['화', '빡침', '열받', '짜증'],
  '슬픔': ['슬픔', '눈물', '우는'],
  '놀람': ['놀람', '헐', '깜짝'],
  '기쁨': ['기쁨', '행복', '신남', '좋아'],
  '실망': ['실망', '아쉬움'],
  '무표정': ['무표정', '무덤덤'],
};

// 상황 키워드
const situationKeywords = {
  '싸움': ['싸움', '싸우', '대결', '배틀'],
  '게임': ['게임', '미션', '도전'],
  '먹방': ['먹', '음식', '식사', '맛'],
  '춤': ['춤', '댄스', '노래'],
  '운동': ['운동', '달리기', '축구', '농구'],
  '여행': ['여행', '해외', '국내'],
  '특집': ['특집', '스페셜'],
  '레이스': ['레이스', '경주', '달리기'],
};

// 명언/대사 키워드
const dialogueKeywords = {
  '명언': ['명언', '조언', '인생', '진리'],
  '드립': ['드립', '개그', '유머'],
  '현실': ['현실', '팩트', '진실'],
  '반전': ['반전', '역전', '뒤집'],
};

// 멤버 관련
const memberRelations = {
  '유재석': ['유느님', '유재석', '유산슬', '유뽀'],
  '박명수': ['박명수', '명수', '박명슬'],
  '정준하': ['정준하', '준하', '춘자'],
  '하하': ['하하', '하동훈'],
  '노홍철': ['노홍철', '홍철', '노홍자'],
  '정형돈': ['정형돈', '형돈', '데프콘'],
  '길': ['길', '리쌍'],
};

let enhanced = 0;
let totalTagsAdded = 0;

metadata.memes.forEach(meme => {
  const originalTagCount = meme.tags ? meme.tags.length : 0;
  const tags = new Set(meme.tags || []);

  const searchText = `${meme.title} ${meme.dialogue || ''} ${meme.filename}`.toLowerCase();

  // 감정 태그 추가
  Object.entries(emotionKeywords).forEach(([tag, keywords]) => {
    if (keywords.some(kw => searchText.includes(kw))) {
      tags.add(tag);
    }
  });

  // 상황 태그 추가
  Object.entries(situationKeywords).forEach(([tag, keywords]) => {
    if (keywords.some(kw => searchText.includes(kw))) {
      tags.add(tag);
    }
  });

  // 명언/대사 태그 추가
  Object.entries(dialogueKeywords).forEach(([tag, keywords]) => {
    if (keywords.some(kw => searchText.includes(kw))) {
      tags.add(tag);
    }
  });

  // 멤버 태그 추가 (cast에 없는 경우)
  Object.entries(memberRelations).forEach(([member, keywords]) => {
    if (keywords.some(kw => searchText.includes(kw))) {
      if (!meme.cast || !meme.cast.includes(member)) {
        tags.add(member);
      }
    }
  });

  // 일반 키워드 추출 (언더스코어로 구분된 것들)
  const fileKeywords = meme.filename
    .replace(/\d+_/, '') // 숫자_ 제거
    .replace(/\.(jpg|png|gif|webp)$/, '') // 확장자 제거
    .split('_')
    .filter(w => w.length > 1 && w.length < 10); // 너무 짧거나 긴 것 제외

  fileKeywords.forEach(kw => {
    if (!['무한도전', '무도', 'the', 'of'].includes(kw)) {
      tags.add(kw);
    }
  });

  meme.tags = Array.from(tags);

  const newTagCount = meme.tags.length;
  if (newTagCount > originalTagCount) {
    enhanced++;
    totalTagsAdded += (newTagCount - originalTagCount);
  }
});

// 인기 태그 재계산
const tagCount = new Map();
metadata.memes.forEach(m => {
  (m.tags || []).forEach(t => {
    tagCount.set(t, (tagCount.get(t) || 0) + 1);
  });
});
const popularTags = Array.from(tagCount.entries())
  .sort((a, b) => b[1] - a[1])
  .slice(0, 30) // 더 많은 인기 태그 저장
  .map(([tag]) => tag);

// 백업
const backupPath = metadataPath + '.backup.' + Date.now();
fs.copyFileSync(metadataPath, backupPath);
console.log(`💾 백업: ${path.basename(backupPath)}\n`);

// 저장
const updated = {
  ...metadata,
  popularTags,
  lastUpdated: new Date().toISOString()
};

fs.writeFileSync(metadataPath, JSON.stringify(updated, null, 2));

console.log(`✅ 완료!`);
console.log(`   향상된 항목: ${enhanced}개`);
console.log(`   추가된 태그: ${totalTagsAdded}개`);
console.log(`   인기 태그 수: ${popularTags.length}개`);
console.log(`\n🏷️  상위 10개 인기 태그:`);
popularTags.slice(0, 10).forEach((tag, i) => {
  console.log(`   ${i + 1}. ${tag} (${tagCount.get(tag)}회)`);
});
