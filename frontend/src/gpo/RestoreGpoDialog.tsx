import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { GpoBackupManifest } from "@samba-admin/shared";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinCheckbox } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";
import { useGpoJob } from "./useGpoJob";

/**
 * Mirrors real GPMC's "Wiederherstellen" (Restore) — reads back a manifest produced by our own
 * "Sichern" (Backup) action. Not compatible with real GPMC's Backup.xml/gpreport.xml format.
 */
export function RestoreGpoDialog({ onDone }: { onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const [manifest, setManifest] = useState<GpoBackupManifest | null>(null);
  const [fileName, setFileName] = useState("");
  const [asNew, setAsNew] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState("");
  const pushToast = useToastStore((s) => s.push);

  const { start, pending } = useGpoJob<{ manifest: GpoBackupManifest; asNew: boolean; newDisplayName?: string }>(
    "/api/gpo/restore-job",
    t("gpo.restore.success"),
    onDone
  );

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as GpoBackupManifest;
      if (parsed.formatVersion !== 1) throw new Error(t("gpo.restore.unknownFormat"));
      setManifest(parsed);
      setNewDisplayName(parsed.displayName);
    } catch (err) {
      pushToast("error", t("gpo.restore.invalidFile", { error: (err as Error).message }));
      setManifest(null);
    }
  }

  const valid = manifest !== null;

  return (
    <WindowsDialog
      title={t("gpo.restore.title")}
      onClose={pending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton
            type="button"
            variant="primary"
            disabled={!valid || pending}
            onClick={() => start({ manifest: manifest!, asNew, newDisplayName: asNew ? newDisplayName : undefined })}
          >
            {pending ? t("gpo.restore.restoring") : t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton type="button" disabled={pending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.restore.backupFile")}</WinLabel>
          <input type="file" accept=".json" onChange={handleFile} disabled={pending} className="text-sm" />
          {fileName && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{fileName}</p>}
        </div>
        {manifest && (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t("gpo.restore.contains")}: <span className="font-medium text-slate-800 dark:text-slate-200">{manifest.displayName}</span> ({t("gpo.restore.backedUpAt")}{" "}
              {new Date(manifest.backedUpAt).toLocaleString(i18n.language)})
            </p>
            <WinCheckbox label={t("gpo.restore.asNew")} checked={asNew} onChange={(e) => setAsNew(e.target.checked)} disabled={pending} />
            {asNew && (
              <div>
                <WinLabel>{t("gpo.restore.newName")}</WinLabel>
                <WinInput value={newDisplayName} onChange={(e) => setNewDisplayName(e.target.value)} disabled={pending} />
              </div>
            )}
          </>
        )}
        {pending && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t("gpo.restore.progressDescription")}
          </p>
        )}
      </div>
    </WindowsDialog>
  );
}
