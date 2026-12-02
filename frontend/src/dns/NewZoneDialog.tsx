import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { WindowsDialog, WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";

/** Mirrors real DNS-Manager's "Neue Zone" wizard (right-click Forward-/Reverse-Lookupzonen > Neue Zone...). */
export function NewZoneDialog({ defaultReverse, onDone }: { defaultReverse: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const [reverse, setReverse] = useState(defaultReverse);
  const [zoneName, setZoneName] = useState("");
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const mutation = useMutation({
    mutationFn: () => api.post("/api/dns/zones", { zoneName: zoneName.trim() }),
    onSuccess: () => {
      pushToast("success", t("dns.zoneCreated"));
      queryClient.invalidateQueries({ queryKey: ["dns-zones"] });
      onDone();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = zoneName.trim().length > 0;

  return (
    <WindowsDialog
      title={t("dns.newZoneTitle")}
      onClose={mutation.isPending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!valid || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? t("dns.creating") : "OK"}
          </WindowsButton>
          <WindowsButton type="button" disabled={mutation.isPending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex gap-4 text-sm text-slate-800 dark:text-slate-200">
          <label className="flex items-center gap-2">
            <input type="radio" checked={!reverse} onChange={() => setReverse(false)} />
            {t("dns.forwardZone")}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={reverse} onChange={() => setReverse(true)} />
            {t("dns.reverseZone")}
          </label>
        </div>
        <div>
          <WinLabel>{t("dns.zoneName")}</WinLabel>
          <WinInput
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            placeholder={reverse ? t("dns.reverseZoneExample") : t("dns.forwardZoneExample")}
            autoFocus
          />
        </div>
      </div>
    </WindowsDialog>
  );
}
