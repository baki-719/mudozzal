import { Detail } from "@raycast/api";
import type { DownloadProgress } from "../lib/image-downloader";

interface Props {
  progress: DownloadProgress | null;
}

/**
 * 이미지 다운로드 진행률 표시 컴포넌트
 * 첫 실행 시 모든 이미지를 다운로드할 때 표시
 */
export function DownloadProgressView({ progress }: Props) {
  const percentage = progress?.percentage ?? 0;
  const current = progress?.current ?? 0;
  const total = progress?.total ?? 0;

  // 진행률 바 생성 (20칸)
  const barLength = 20;
  const filled = Math.round((percentage / 100) * barLength);
  const progressBar = "█".repeat(filled) + "░".repeat(barLength - filled);

  return (
    <Detail
      markdown={`
# 🎬 무한도전 짤 다운로드 중...

처음 실행 시 한 번만 다운로드합니다.
다운로드 완료 후 **오프라인에서도 사용** 가능합니다.

---

## 진행률

\`\`\`
[${progressBar}] ${percentage}%
\`\`\`

**${current}** / **${total}** 파일 완료

${progress?.currentFile ? `\n현재: \`${progress.currentFile}\`` : ""}

---

> 잠시만 기다려 주세요. 약 1-3분 정도 소요됩니다.
      `}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="진행률" text={`${percentage}%`} />
          <Detail.Metadata.Label title="다운로드" text={`${current} / ${total}`} />
          <Detail.Metadata.Separator />
          <Detail.Metadata.Label title="예상 시간" text="1-3분" />
          <Detail.Metadata.Label title="저장 위치" text="Raycast 지원 폴더" />
        </Detail.Metadata>
      }
    />
  );
}
