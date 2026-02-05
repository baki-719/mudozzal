#!/bin/bash

# 무한도전 짤 - 이미지를 assets 폴더로 이동하는 스크립트
# 사용법: ./migrate-to-assets.sh

set -e

SOURCE_DIR="$HOME/Pictures/mudozzal"
DEST_DIR="$(dirname "$0")/assets/memes"
METADATA_DEST="$(dirname "$0")/assets"

echo "🚀 무한도전 짤 마이그레이션 시작"
echo ""
echo "📁 소스: $SOURCE_DIR"
echo "📁 대상: $DEST_DIR"
echo ""

# 소스 폴더 확인
if [ ! -d "$SOURCE_DIR" ]; then
    echo "❌ 소스 폴더가 없습니다: $SOURCE_DIR"
    exit 1
fi

# 대상 폴더 생성
mkdir -p "$DEST_DIR"

# 이미지 개수 확인
IMAGE_COUNT=$(find "$SOURCE_DIR" -maxdepth 1 -type f \( -name "*.jpg" -o -name "*.jpeg" -o -name "*.png" -o -name "*.gif" \) | wc -l | tr -d ' ')
echo "📷 이미지 $IMAGE_COUNT개 발견"
echo ""

# 이미지 복사
echo "📦 이미지 복사 중..."
find "$SOURCE_DIR" -maxdepth 1 -type f \( -name "*.jpg" -o -name "*.jpeg" -o -name "*.png" -o -name "*.gif" \) -exec cp {} "$DEST_DIR/" \;

# metadata.json 복사
if [ -f "$SOURCE_DIR/metadata.json" ]; then
    echo "📋 metadata.json 복사 중..."
    cp "$SOURCE_DIR/metadata.json" "$METADATA_DEST/"
else
    echo "⚠️  metadata.json이 없습니다"
fi

# 결과 확인
COPIED_COUNT=$(find "$DEST_DIR" -maxdepth 1 -type f \( -name "*.jpg" -o -name "*.jpeg" -o -name "*.png" -o -name "*.gif" \) | wc -l | tr -d ' ')
echo ""
echo "✅ 완료!"
echo "   - 복사된 이미지: $COPIED_COUNT개"
echo "   - 위치: $DEST_DIR"

# 폴더 크기 확인
SIZE=$(du -sh "$DEST_DIR" | cut -f1)
echo "   - 총 크기: $SIZE"
echo ""
echo "💡 다음 단계:"
echo "   1. npm run dev 로 테스트"
echo "   2. 원본 폴더 삭제: rm -rf $SOURCE_DIR"
