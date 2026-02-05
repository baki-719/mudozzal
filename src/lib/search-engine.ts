import type { MemeImage, SearchFilters } from "../types";

/**
 * 검색 점수 계산을 위한 가중치
 */
const WEIGHTS = {
  title: 10,
  dialogue: 8,
  tags: 5,
  cast: 3,
};

/**
 * 문자열 정규화 (검색용)
 */
function normalize(str: string): string {
  return str.toLowerCase().trim();
}

/**
 * 단일 밈의 검색 점수 계산
 */
function calculateScore(meme: MemeImage, term: string): number {
  const normalizedTerm = normalize(term);
  let score = 0;

  // 제목에서 검색
  if (normalize(meme.title).includes(normalizedTerm)) {
    score += WEIGHTS.title;
    // 제목이 정확히 일치하면 추가 점수
    if (normalize(meme.title) === normalizedTerm) {
      score += WEIGHTS.title;
    }
  }

  // 대사에서 검색
  if (meme.dialogue && normalize(meme.dialogue).includes(normalizedTerm)) {
    score += WEIGHTS.dialogue;
  }

  // 태그에서 검색
  if (meme.tags) {
    for (const tag of meme.tags) {
      if (normalize(tag).includes(normalizedTerm)) {
        score += WEIGHTS.tags;
        break; // 하나만 매칭되어도 점수 부여
      }
    }
  }

  // 출연진에서 검색
  if (meme.cast) {
    for (const member of meme.cast) {
      if (normalize(member).includes(normalizedTerm)) {
        score += WEIGHTS.cast;
        break;
      }
    }
  }

  return score;
}

/**
 * 여러 검색어로 검색 (공백으로 구분)
 */
function calculateMultiTermScore(meme: MemeImage, terms: string[]): number {
  let totalScore = 0;
  let matchedTerms = 0;

  for (const term of terms) {
    const score = calculateScore(meme, term);
    if (score > 0) {
      totalScore += score;
      matchedTerms++;
    }
  }

  // 모든 검색어가 매칭되면 보너스
  if (matchedTerms === terms.length && terms.length > 1) {
    totalScore *= 1.5;
  }

  return totalScore;
}

/**
 * 필터 적용
 */
function applyFilters(memes: MemeImage[], filters?: SearchFilters): MemeImage[] {
  if (!filters) return memes;

  return memes.filter((meme) => {
    // 출연진 필터
    if (filters.cast && filters.cast.length > 0) {
      const hasMatchingCast = meme.cast?.some((c) =>
        filters.cast!.includes(c)
      );
      if (!hasMatchingCast) return false;
    }

    // 태그 필터
    if (filters.tags && filters.tags.length > 0) {
      const hasMatchingTag = meme.tags?.some((t) =>
        filters.tags!.includes(t)
      );
      if (!hasMatchingTag) return false;
    }

    // 포맷 필터
    if (filters.format && meme.format !== filters.format) {
      return false;
    }

    return true;
  });
}

/**
 * 밈 검색 메인 함수
 * @param memes 검색 대상 밈 목록
 * @param term 검색어
 * @param filters 추가 필터
 * @returns 점수 순으로 정렬된 검색 결과
 */
export function searchMemes(
  memes: MemeImage[],
  term: string,
  filters?: SearchFilters
): MemeImage[] {
  // 필터 먼저 적용
  let filtered = applyFilters(memes, filters);

  // 검색어가 없으면 필터된 결과만 반환
  if (!term.trim()) {
    return filtered;
  }

  // 검색어를 공백으로 분리
  const terms = term
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .map((t) => normalize(t));

  if (terms.length === 0) {
    return filtered;
  }

  // 각 밈의 점수 계산
  const scored = filtered
    .map((meme) => ({
      meme,
      score: calculateMultiTermScore(meme, terms),
    }))
    .filter((item) => item.score > 0) // 점수가 0인 항목 제외
    .sort((a, b) => b.score - a.score); // 점수 내림차순 정렬

  return scored.map((item) => item.meme);
}

/**
 * 자동완성을 위한 태그 검색
 */
export function searchTags(tags: string[], term: string): string[] {
  if (!term.trim()) return tags.slice(0, 10);

  const normalizedTerm = normalize(term);
  return tags
    .filter((tag) => normalize(tag).includes(normalizedTerm))
    .slice(0, 10);
}

/**
 * 자동완성을 위한 출연진 검색
 */
export function searchCast(cast: string[], term: string): string[] {
  if (!term.trim()) return cast;

  const normalizedTerm = normalize(term);
  return cast.filter((member) => normalize(member).includes(normalizedTerm));
}
