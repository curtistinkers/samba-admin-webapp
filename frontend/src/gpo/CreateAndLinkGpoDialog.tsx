import { useState } from "react";
import { useTranslation } from "react-i18next";
import { WindowsDialog, WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";
import { useGpoCreateJob } from "./useGpoCreateJob";

/** Mirrors real GPMC's "Gruppenrichtlinienobjekt hier erstellen und verknüpfen..." (right-click an OU). */
export function CreateAndLinkGpoDialog({ targetDn, targetName, onDone }: { targetDn: string; targetName: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [displayName, setDisplayName] = useState("");
  const { start, pending } = useGpoCreateJob(onDone);

  const valid = displayName.trim().length > 0;

  function submit() {
    if (valid && !pending) start({ displayName, linkToDn: targetDn });
  }

  return (
    <WindowsDialog
      title={t("gpo.dialog.newTitle")}
      icon={<span className="text-2xl">📋</span>}
      createIn={targetName}
      onClose={pending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!valid || pending} onClick={submit}>
            {pending ? t("common.loading") : t("gpo.dialog.ok")}
          </WindowsButton>
          <WindowsButton type="button" disabled={pending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.dialog.name")}</WinLabel>
          <WinInput
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            disabled={pending}
            autoFocus
          />
        </div>
        {pending && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t("gpo.dialog.creatingDescription")}
          </p>
        )}
      </div>
    </WindowsDialog>
  );
}
