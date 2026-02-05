import {
  Action,
  ActionPanel,
  Clipboard,
  Icon,
  showHUD,
  showToast,
  Toast,
  open,
} from "@raycast/api";
import * as fs from "fs";
import type { MemeImage } from "../types";

interface MemeActionsProps {
  meme: MemeImage;
  isFavorite: boolean;
  onFavoriteToggle: () => void;
  onMemeUsed: () => void;
}

export function MemeActions({
  meme,
  isFavorite,
  onFavoriteToggle,
  onMemeUsed,
}: MemeActionsProps) {
  /**
   * 이미지를 클립보드에 복사
   */
  const copyImageToClipboard = async () => {
    try {
      if (meme.localPath && fs.existsSync(meme.localPath)) {
        // 로컬 파일을 클립보드에 복사
        await Clipboard.copy({ file: meme.localPath });
        onMemeUsed();
        await showHUD("📋 이미지를 클립보드에 복사했습니다");
      } else {
        // URL 복사 (API Provider의 경우)
        await Clipboard.copy(meme.imageUrl);
        onMemeUsed();
        await showHUD("📋 이미지 URL을 복사했습니다");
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
