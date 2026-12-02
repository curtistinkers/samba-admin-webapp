import { useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AdmxImportResult } from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";

/** Imports a third-party ADMX/ADML template bundle (Chrome, Adobe Reader, ...) as a .zip into the domain's Central Store (SYSVOL PolicyDefinitions). Real GPMC has no equivalent wizard in the modern ADMX model — this is a value-add so an admin doesn't have to manually copy files onto SYSVOL over a file share. */
export function AdmxImportDialog({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("file", file!);
      return api.upload<AdmxImportResult>("/api/gpo/admx-templates/import", formData);
    },
    onSuccess: (result) => {
      pushToast("success", t("gpo.admxImport.success", { count: result.admxFilesAdded.length }));
      queryClient.invalidateQueries({ queryKey: ["gpo-admx-root-categories"] });
      onDone();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setFile(e.target.files?.[0] ?? null);
  }

  const isZip = file?.name.toLowerCase().endsWith(".zip") ?? false;

  return (
    <WindowsDialog
      title={t("gpo.admxImport.title")}
      onClose={onDone}
      footer={
        <>
          <WindowsButton variant="primary" disabled={!isZip || mutation.isPending} onClick={() => mutation.mutate()}>
            {t("gpo.admxImport.import")}
          </WindowsButton>
          <WindowsButton onClick={onDone}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t("gpo.admxImport.description")}
        </p>
        <div>
          <input type="file" accept=".zip" onChange={handleFileChange} className="block w-full text-sm text-slate-700 dark:text-slate-300" />
          {file && !isZip && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{t("gpo.admxImport.zipRequired")}</p>}
        </div>
      </div>
    </WindowsDialog>
  );
}
