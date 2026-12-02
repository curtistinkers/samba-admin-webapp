import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { GpoDetails, GpoObject, GpoStatus } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WinLabel, WinSelect } from "../components/WindowsDialog";
import { principalDisplayName } from "./principalName";

/** Mirrors real GPMC's GPO Properties > Details tab. */
export function GpoDetailsTab({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const query = useQuery({
    queryKey: ["gpo-details", gpo.guid],
    queryFn: () => api.get<GpoDetails>(`/api/directory/gpos/${gpo.guid}/details`),
  });

  const statusMutation = useMutation({
    mutationFn: (status: GpoStatus) => api.put(`/api/directory/gpos/${gpo.guid}/status`, { status }),
    onSuccess: () => {
      pushToast("success", t("gpo.details.statusUpdated"));
      queryClient.invalidateQueries({ queryKey: ["gpo-details", gpo.guid] });
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const details = query.data;

  if (query.isLoading) return <p className="text-sm text-slate-400">{t("common.loading")}</p>;
  if (!details) return <p className="text-sm text-slate-400">{t("gpo.details.unavailable")}</p>;

  return (
    <div className="max-w-lg space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <WinLabel>{t("gpo.details.domain")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">{details.domain}</p>
        </div>
        <div>
          <WinLabel>{t("gpo.details.owner")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {principalDisplayName(details.owner, details.ownerWellKnownNameId, (key) => t(key))}
          </p>
        </div>
        <div>
          <WinLabel>{t("gpo.details.created")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">{details.createdTime ?? "—"}</p>
        </div>
        <div>
          <WinLabel>{t("gpo.details.modified")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">{details.modifiedTime ?? "—"}</p>
        </div>
        <div>
          <WinLabel>{t("gpo.details.identifier")}</WinLabel>
          <p className="break-all font-mono text-xs text-slate-700 dark:text-slate-300">{`{${gpo.guid}}`}</p>
        </div>
        <div>
          <WinLabel>{t("gpo.details.versions")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {details.adVersion} / {details.sysvolVersion}
          </p>
        </div>
      </div>
      <div>
        <WinLabel>{t("gpo.details.status")}</WinLabel>
        <WinSelect value={details.gpoStatus} onChange={(e) => statusMutation.mutate(e.target.value as GpoStatus)}>
          {(["enabled", "userDisabled", "computerDisabled", "allDisabled"] as const).map((value) => (
            <option key={value} value={value}>
              {t(`gpo.details.statusOptions.${value}`)}
            </option>
          ))}
        </WinSelect>
      </div>
    </div>
  );
}
