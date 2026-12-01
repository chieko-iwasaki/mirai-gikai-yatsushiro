"use client";

import { buildNicknameDialogText } from "@mirai-gikai/shared/config/interview-tone";
import { ShieldAlert, User } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { siteConfig } from "@/config/site.config";

const tone = siteConfig.interviewTone;

/** ニックネーム未入力（匿名）のときに使う呼び名 */
export const ANONYMOUS_NICKNAME = siteConfig.interviewTone.anonymousNickname;

interface NicknameDialogProps {
  isOpen: boolean;
  /** 同意画面等で事前に入力されたニックネームの初期値 */
  initialNickname?: string | null;
  /** 入力されたニックネーム（未入力なら ANONYMOUS_NICKNAME）を返す */
  onConfirm: (nickname: string) => void;
}

export function NicknameDialog({
  isOpen,
  initialNickname,
  onConfirm,
}: NicknameDialogProps) {
  const [nickname, setNickname] = useState(initialNickname?.trim() ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(nickname.trim() || ANONYMOUS_NICKNAME);
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="sm:max-w-md rounded-2xl bg-white border border-mirai-border p-6 shadow-lg">
        <DialogHeader className="space-y-2 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-brand-light border border-brand-accent flex items-center justify-center text-primary">
            <User className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-mirai-text">
            {tone.nicknameDialogTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-mirai-text-secondary leading-relaxed">
            {buildNicknameDialogText(tone)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Input
              type="text"
              placeholder={tone.nicknamePlaceholder}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="text-sm rounded-xl border-mirai-border focus:border-primary"
              autoFocus
            />
          </div>

          <div className="bg-mirai-surface/60 border border-mirai-border rounded-xl p-3 flex items-start gap-2 text-xs text-mirai-text-muted">
            <ShieldAlert className="w-4 h-4 text-mirai-reaction-active shrink-0 mt-0.5" />
            <span>{tone.nicknamePrivacyNote}</span>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="submit"
              className="w-full bg-brand hover:bg-brand/90 text-white font-bold rounded-xl py-2"
            >
              {tone.nicknameSubmitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
