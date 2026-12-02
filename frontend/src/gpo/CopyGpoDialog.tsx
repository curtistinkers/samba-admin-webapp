import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { GpoObject } from "@samba-admin/shared";
import { WindowsDialog, WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";
import { useGpoJob } from "./useGpoJob";

/** Mirrors real GPMC's "Kopieren" (Copy) action — duplicates a GPO's SYSVOL content, DACL, and WMI filter under a new GUID. */
export function CopyGpoDialog({ gpo, onDone }: { gpo: GpoObject; onDone: () => void }) {
  const { t } = useTranslation();
  const [displayName, setDisplayName] = useState(() => t("gpo.copy.defaultName", { name: gpo.displayName }));
  const { start, pending } = useGpoJob<{ displayName: string }>(`/api/gpo/${gpo.guid}/copy-job`, t("gpo.copy.success"), onDone);

  const valid = displayName.trim().length > 0;

  return (
    <WindowsDialog
      title={t("gpo.copy.title")}
      onClose={pending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!valid || pending} onClick={() => start({ displayName })}>
            {pending ? t("gpo.copy.copying") : t("gpo.dialog.ok")}
          </WindowsButton>
          <WindowsButton type="button" disabled={pending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.copy.name")}</WinLabel>
          <WinInput value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={pending} autoFocus />
        </div>
        {pending && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t("gpo.copy.description")}
          </p>
        )}
      </div>
    </WindowsDialog>
  );
}
