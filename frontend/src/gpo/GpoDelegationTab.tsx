import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DirectoryObjectSummary, GpoDelegationEntry, GpoDelegationPermission, GpoObject } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WindowsButton, WinSelect } from "../components/WindowsDialog";
import { ObjectPickerDialog } from "../directory/ObjectPickerDialog";
import { GpoAdvancedSecurityDialog } from "./GpoAdvancedSecurityDialog";
import { principalDisplayName } from "./principalName";

/** Mirrors real GPMC's GPO Properties > Delegierung tab. */
export function GpoDelegationTab({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [showPicker, setShowPicker] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const query = useQuery({
    queryKey: ["gpo-delegation", gpo.guid],
    queryFn: () => api.get<GpoDelegationEntry[]>(`/api/directory/gpos/${gpo.guid}/delegation`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpo-delegation", gpo.guid] });

  const addMutation = useMutation({
    mutationFn: ({ sid, permission }: { sid: string; permission: GpoDelegationPermission }) =>
      api.post(`/api/directory/gpos/${gpo.guid}/delegation`, { sid, permission }),
    onSuccess: () => {
      pushToast("success", t("gpo.delegation.permissionAdded"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ sid, permission }: { sid: string; permission: GpoDelegationPermission }) =>
      api.put(`/api/directory/gpos/${gpo.guid}/delegation/${encodeURIComponent(sid)}`, { permission }),
    onSuccess: () => {
      pushToast("success", t("gpo.delegation.permissionUpdated"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const removeMutation = useMutation({
    mutationFn: (sid: string) => api.delete(`/api/directory/gpos/${gpo.guid}/delegation/${encodeURIComponent(sid)}`),
    onSuccess: () => {
      pushToast("success", t("gpo.delegation.permissionRemoved"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  function handlePick(objects: DirectoryObjectSummary[]) {
    setShowPicker(false);
    for (const obj of objects) {
      if (!obj.objectSid) {
        pushToast("error", t("gpo.scope.sidNotFound", { name: obj.name }));
        continue;
      }
      addMutation.mutate({ sid: obj.objectSid, permission: "read" });
    }
  }

  const entries = query.data ?? [];

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {t("gpo.delegation.description")}
      </p>
      {query.isLoading ? (
        <p className="text-sm text-slate-400">{t("common.loading")}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-300 dark:border-slate-600">
              <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scope.name")}</th>
              <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.delegation.permissions")}</th>
              <th className="px-2 py-1" />
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.sid} className="border-b border-slate-100 dark:border-slate-800">
                <td className="px-2 py-1 text-slate-700 dark:text-slate-300">
                  {principalDisplayName(entry.name, entry.wellKnownNameId, (key) => t(key))}
                </td>
                <td className="px-2 py-1">
                  {entry.inherited ? (
                    <span className="text-slate-500 dark:text-slate-400">{t(`gpo.delegation.permission.${entry.permission}`)}</span>
                  ) : (
                    <WinSelect
                      value={entry.permission}
                      onChange={(e) => updateMutation.mutate({ sid: entry.sid, permission: e.target.value as GpoDelegationPermission })}
                    >
                      {(["read", "edit", "editDeleteModifySecurity"] as const).map((value) => (
                        <option key={value} value={value}>
                          {t(`gpo.delegation.permission.${value}`)}
                        </option>
                      ))}
                    </WinSelect>
                  )}
                </td>
                <td className="px-2 py-1 text-right">
                  <button
                    className="text-xs text-red-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-300 dark:disabled:text-slate-600"
                    disabled={entry.inherited}
                    onClick={() => {
                      if (
                        confirm(
                          t("gpo.delegation.confirmRemove", {
                            name: principalDisplayName(entry.name, entry.wellKnownNameId, (key) => t(key)),
                          }),
                        )
                      ) {
                        removeMutation.mutate(entry.sid);
                      }
                    }}
                  >
                    {t("gpo.scope.remove")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex gap-2">
        <WindowsButton onClick={() => setShowPicker(true)}>{t("gpo.scope.add")}</WindowsButton>
        <WindowsButton onClick={() => setShowAdvanced(true)}>{t("gpo.delegation.advanced")}</WindowsButton>
      </div>

      {showPicker && <ObjectPickerDialog title={t("gpo.scope.selectGroups")} type="group" onSelect={handlePick} onClose={() => setShowPicker(false)} />}
      {showAdvanced && <GpoAdvancedSecurityDialog gpo={gpo} onClose={() => setShowAdvanced(false)} />}
    </div>
  );
}
