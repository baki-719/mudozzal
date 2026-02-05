import {
  Action,
  ActionPanel,
  Alert,
  Clipboard,
  confirmAlert,
  Icon,
  showHUD,
  showToast,
  Toast,
  open,
} from "@raycast/api";
import * as fs from "fs";
import type { MemeImage } from "../types";
import { getProvider, resetProvider } from "../providers";

interface MemeActionsProps {
  meme: MemeImage;
  isFavorite: boolean;
  onFavoriteToggle: () => void;
  onMemeUsed: () => void;
  onMemeDeleted?: () => void;
}

export function MemeActions({
  meme,
  isFavorite,
  onFavoriteToggle,
  onMemeUsed,
  onMemeDeleted,
}: MemeActionsProps) {
  /**
   * 이미지를 클립보드에 복사
   * 로컬 파일이 있으면 직접 복사, 없으면 원격에서 다운로드 후 복사
   */
  const copyImageToClipboard = async () => {
    try {
      if (meme.localPath && fs.existsSync(meme.localPath)) {
        // 로컬 파일을 클립보드에 복사
        await Clipboard.copy({ file: meme.localPath });
        onMemeUsed();
        await showHUD("📋 이미지를 클립보드에 복사했습니다");
      } else if (meme.imageUrl) {
        // 원격 이미지: 다운로드 → 임시파일 → 클립보드 복사
        await showToast({
          style: Toast.Style.Animated,
          title: "이미지 다운로드 중...",
        });

        const response = await fetch(meme.imageUrl);
        if (!response.ok) {
          throw new Error(`다운로드 실패: ${response.status}`);
        }

        const buffer = await response.arrayBuffer();
        const ext = meme.filename.split(".").pop() || "jpg";
        const tempPath = `/tmp/mudozzal-${Date.now()}.${ext}`;

        await fs.promises.writeFile(tempPath, Buffer.from(buffer));
        await Clipboard.copy({ file: tempPath });

        // 임시 파일 정리 (5초 후)
        setTimeout(() => {
          fs.unlink(tempPath, () => {});
        }, 5000);

        onMemeUsed();
        await showHUD("📋 이미지를 클립보드에 복사했습니다");
      } else {
        throw new Error("이미지 경로를 찾을 수 없습니다");
      }
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "복사 실패",
        message: String(error),
      });
    }
  };

  /**
   * 대사 복사
   */
  const copyDialogue = async () => {
    if (meme.dialogue) {
      await Clipboard.copy(meme.dialogue);
      await showHUD(`📋 "${meme.dialogue}" 복사됨`);
    }
  };

  /**
   * 파일 경로 복사
   */
  const copyFilePath = async () => {
    if (meme.localPath) {
      await Clipboard.copy(meme.localPath);
      await showHUD("📋 파일 경로가 복사되었습니다");
    }
  };

  /**
   * Finder에서 열기
   */
  const openInFinder = async () => {
    if (meme.localPath) {
      await open(meme.localPath, "Finder");
    }
  };

  /**
   * 이미지 미리보기 (Quick Look)
   */
  const quickLook = async () => {
    if (meme.localPath) {
      await open(meme.localPath);
    }
  };

  /**
   * 이미지 삭제
   */
  const handleDelete = async () => {
    const confirmed = await confirmAlert({
      title: "이미지 삭제",
      message: `"${meme.title}"을(를) 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`,
      primaryAction: {
        title: "삭제",
        style: Alert.ActionStyle.Destructive,
      },
    });

    if (!confirmed) return;

    try {
      const provider = await getProvider();
      const success = await provider.deleteMeme(meme.id);

      if (!success) {
        throw new Error("삭제에 실패했습니다");
      }

      // HUD를 먼저 표시 (UI 블로킹 전에)
      await showHUD("🗑️ 삭제되었습니다");

      // Provider 리셋
      resetProvider();

      // UI 새로고침 (revalidate 호출)
      onMemeDeleted?.();
    } catch (error) {
      console.error("삭제 실패:", error);
      await showToast({
        style: Toast.Style.Failure,
        title: "삭제 실패",
        message: String(error),
      });
    }
  };

  return (
    <ActionPanel>
      <ActionPanel.Section title="복사">
        <Action
          title="이미지 복사"
          icon={Icon.Clipboard}
          onAction={copyImageToClipboard}
        />
        {meme.dialogue && (
          <Action
            title="대사 복사"
            icon={Icon.Text}
            shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
            onAction={copyDialogue}
          />
        )}
        {meme.localPath && (
          <Action
            title="파일 경로 복사"
            icon={Icon.Link}
            shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
            onAction={copyFilePath}
          />
        )}
      </ActionPanel.Section>

      <ActionPanel.Section title="관리">
        <Action
          title={isFavorite ? "즐겨찾기에서 제거" : "즐겨찾기에 추가"}
          icon={isFavorite ? Icon.StarDisabled : Icon.Star}
          shortcut={{ modifiers: ["cmd"], key: "s" }}
          onAction={onFavoriteToggle}
        />
        {/* 로컬 파일이 있을 때만 삭제 가능 (원격 이미지는 삭제 불가) */}
        {meme.localPath && (
          <Action
            title="이미지 삭제"
            icon={Icon.Trash}
            style={Action.Style.Destructive}
            shortcut={{ modifiers: ["cmd", "shift"], key: "backspace" }}
            onAction={handleDelete}
          />
        )}
      </ActionPanel.Section>

      <ActionPanel.Section title="열기">
        {meme.localPath && (
          <>
            <Action
              title="미리보기"
              icon={Icon.Eye}
              shortcut={{ modifiers: ["cmd"], key: "y" }}
              onAction={quickLook}
            />
            <Action
              title="Finder에서 열기"
              icon={Icon.Finder}
              shortcut={{ modifiers: ["cmd", "shift"], key: "o" }}
              onAction={openInFinder}
            />
          </>
        )}
      </ActionPanel.Section>

      <ActionPanel.Section title="정보">
        {meme.cast && meme.cast.length > 0 && (
          <Action.CopyToClipboard
            title={`출연진: ${meme.cast.join(", ")}`}
            content={meme.cast.join(", ")}
            icon={Icon.Person}
            shortcut={{ modifiers: ["cmd", "opt"], key: "1" }}
          />
        )}
        {meme.tags && meme.tags.length > 0 && (
          <Action.CopyToClipboard
            title={`태그: ${meme.tags.slice(0, 5).join(", ")}${meme.tags.length > 5 ? "..." : ""}`}
            content={meme.tags.join(", ")}
            icon={Icon.Tag}
            shortcut={{ modifiers: ["cmd", "opt"], key: "2" }}
          />
        )}
        {meme.episode && (
          <Action.CopyToClipboard
            title={`에피소드: ${meme.episode.special || meme.episode.number || "정보 없음"}`}
            content={meme.episode.special || String(meme.episode.number) || ""}
            icon={Icon.Video}
            shortcut={{ modifiers: ["cmd", "opt"], key: "3" }}
          />
        )}
      </ActionPanel.Section>
    </ActionPanel>
  );
}
