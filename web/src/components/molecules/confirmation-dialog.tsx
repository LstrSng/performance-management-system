"use client";

import { XIcon } from "lucide-react";

import {
  DIALOG_BOX_CLASS,
  DIALOG_CLOSE_CLASS,
  DIALOG_DESTRUCTIVE_CLASS,
  DIALOG_FOOTER_CLASS,
  DIALOG_HEAD_CLASS,
  DIALOG_TITLE_CLASS,
  DIALOG_WORDS_CLASS,
} from "@/components/molecules/dialog-layout";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  /** The words of the button that changes nothing. */
  cancelLabel?: string;
  /** True when confirming throws work away: the button is red. */
  isDestructive?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  isDestructive = false,
  onClose,
  onConfirm,
}: ConfirmationDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <AlertDialogContent className={`${DIALOG_BOX_CLASS} data-[size=default]:sm:max-w-md`}>
        <div data-slot="dialog-head" className={DIALOG_HEAD_CLASS}>
          <AlertDialogTitle className={DIALOG_TITLE_CLASS}>{title}</AlertDialogTitle>
          <AlertDialogCancel variant="ghost" size="icon" aria-label="Close" className={DIALOG_CLOSE_CLASS}>
            <XIcon aria-hidden="true" />
          </AlertDialogCancel>
        </div>
        <AlertDialogDescription className={DIALOG_WORDS_CLASS}>{description}</AlertDialogDescription>
        <AlertDialogFooter className={DIALOG_FOOTER_CLASS}>
          <AlertDialogCancel className="min-h-pms-touch">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={isDestructive ? "destructive" : "default"}
            className={`min-h-pms-touch ${isDestructive ? DIALOG_DESTRUCTIVE_CLASS : ""}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
