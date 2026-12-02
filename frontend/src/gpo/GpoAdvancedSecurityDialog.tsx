import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DirectoryObjectSummary, GpoAdvancedAce, GpoAdvancedRightsFlags, GpoObject } from "@samba-admin/shared";
import { api, encodeDn } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WindowsDialog, WindowsButton } from "../components/WindowsDialog";
import { ObjectPickerDialog } from "../directory/ObjectPickerDialog";
import { principalDisplayName } from "./principalName";

const EMPTY_FLAGS: GpoAdvancedRightsFlags = { read: false, write: false, createAllChild: false, deleteAllChild: false, applyGroupPolicy: false };

const RIGHT_ROWS: (keyof GpoAdvancedRightsFlags)[] = ["read", "write", "createAllChild", "deleteAllChild", "applyGroupPolicy"];

/** Mirrors real GPMC's Delegierung > "Erweitert..." (Advanced Security Settings) dialog. */
export function GpoAdvancedSecurityDialog({ gpo, onClose }: { gpo: GpoObject; onClose: () => void }) {
  const { t } = useTranslation();
  const [selectedSid, setSelectedSid] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [allow, setAllow] = useState<GpoAdvancedRightsFlags>(EMPTY_FLAGS);
  const [deny, setDeny] = useState<GpoAdvancedRightsFlags>(EMPTY_FLAGS);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const query = useQuery({
    queryKey: ["gpo-advanced-security", gpo.guid],
    queryFn: () => api.get<GpoAdvancedAce[]>(`/api/directory/gpos/${gpo.guid}/advanced-security`),
  });
  const entries = query.data ?? [];
  const selected = entries.find((e) => e.sid === selectedSid) ?? entries[0];
  const selectedName = selected ? principalDisplayName(selected.name, selected.wellKnownNameId, (key) => t(key)) : "";

  useEffect(() => {
    if (selected) {
      setAllow(selected.allow);
      setDeny(selected.deny);
    }
  }, [selected?.sid, selected?.allow, selected?.deny]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpo-advanced-security", gpo.guid] });

  const saveMutation = useMutation({
    mutationFn: () => api.put(`/api/directory/gpos/${gpo.guid}/advanced-security/${encodeDn(selected!.sid)}`, { allow, deny }),
    onSuccess: () => {
      pushToast("success", t("gpo.advancedSecurity.saved"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const removeMutation = useMutation({
    mutationFn: (sid: string) => api.delete(`/api/directory/gpos/${gpo.guid}/advanced-security/${encodeDn(sid)}`),
    onSuccess: () => {
      pushToast("success", t("gpo.advancedSecurity.removed"));
      setSelectedSid(null);
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const addMutation = useMutation({
    mutationFn: (sid: string) => api.put(`/api/directory/gpos/${gpo.guid}/advanced-security/${encodeDn(sid)}`, { allow: { ...EMPTY_FLAGS, read: true }, deny: EMPTY_FLAGS }),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.added"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  function handlePicked(objects: DirectoryObjectSummary[]) {
    setShowPicker(false);
    for (const obj of objects) {
      if (!obj.objectSid) {
        pushToast("error", t("gpo.scope.sidNotFound", { name: obj.name }));
        continue;
      }
      addMutation.mutate(obj.objectSid);
    }
  }

  return (
    <WindowsDialog
      title={t("gpo.advancedSecurity.title", { name: gpo.displayName })}
      onClose={onClose}
      maxWidthClassName="max-w-3xl"
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!selected || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            {saveMutation.isPending ? t("common.loading") : t("gpo.advancedSecurity.apply")}
          </WindowsButton>
          <WindowsButton type="button" onClick={onClose}>
            {t("common.close")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-sm text-slate-600 dark:text-slate-400">{t("gpo.advancedSecurity.principalNames")}</p>
          <div className="max-h-32 overflow-y-auto rounded-sm border border-slate-300 dark:border-slate-600">
            {entries.map((entry) => (
              <div
                key={entry.sid}
                onClick={() => setSelectedSid(entry.sid)}
                className={`cursor-pointer px-2 py-1 text-sm ${
                  selected?.sid === entry.sid ? "bg-indigo-100 dark:bg-indigo-900/50" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                {principalDisplayName(entry.name, entry.wellKnownNameId, (key) => t(key))}
                {entry.inherited && <span className="ml-2 text-xs text-slate-400">({t("gpo.advancedSecurity.inherited")})</span>}
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <WindowsButton type="button" onClick={() => setShowPicker(true)}>
              {t("gpo.scope.add")}
            </WindowsButton>
            <WindowsButton
              type="button"
              disabled={!selected || selected.inherited}
              onClick={() => {
                if (selected && confirm(t("gpo.advancedSecurity.confirmRemove", { name: selectedName }))) removeMutation.mutate(selected.sid);
              }}
            >
              {t("gpo.scope.remove")}
            </WindowsButton>
          </div>
        </div>

        {selected && (
          <div>
            <p className="mb-1 text-sm text-slate-600 dark:text-slate-400">{t("gpo.advancedSecurity.permissionsFor", { name: selectedName })}</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-300 dark:border-slate-600">
                  <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300" />
                  <th className="w-20 px-2 py-1 text-center font-medium text-slate-600 dark:text-slate-300">{t("gpo.advancedSecurity.allow")}</th>
                  <th className="w-20 px-2 py-1 text-center font-medium text-slate-600 dark:text-slate-300">{t("gpo.advancedSecurity.deny")}</th>
                </tr>
              </thead>
              <tbody>
                {RIGHT_ROWS.map((row) => (
                  <tr key={row} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1 text-slate-700 dark:text-slate-300">{t(`gpo.advancedSecurity.right.${row}`)}</td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        disabled={selected.inherited}
                        checked={allow[row]}
                        onChange={(e) => setAllow((f) => ({ ...f, [row]: e.target.checked }))}
                      />
                    </td>
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        disabled={selected.inherited}
                        checked={deny[row]}
                        onChange={(e) => setDeny((f) => ({ ...f, [row]: e.target.checked }))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-400">
              {t("gpo.advancedSecurity.specialRightsHint")}
            </p>
          </div>
        )}
      </div>

      {showPicker && <ObjectPickerDialog title={t("gpo.scope.selectGroups")} type="group" onSelect={handlePicked} onClose={() => setShowPicker(false)} />}
    </WindowsDialog>
  );
}
