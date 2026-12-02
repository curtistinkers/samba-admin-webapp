import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, GpoScopeLink, GpoSecurityPrincipal, WmiFilterRef, DirectoryObjectSummary } from "@samba-admin/shared";
import { api, encodeDn } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WindowsButton, WinSelect } from "../components/WindowsDialog";
import { ObjectPickerDialog } from "../directory/ObjectPickerDialog";
import { WmiFiltersManagerDialog } from "./WmiFiltersManagerDialog";
import { principalDisplayName } from "./principalName";

/** Mirrors real GPMC's GPO Properties > Bereich tab: Verknüpfungen, Sicherheitsfilterung, WMI-Filterung. */
export function GpoScopeTab({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [showSecurityPicker, setShowSecurityPicker] = useState(false);
  const [showWmiFilters, setShowWmiFilters] = useState(false);

  const linksQuery = useQuery({
    queryKey: ["gpo-scope-links", gpo.guid],
    queryFn: () => api.get<GpoScopeLink[]>(`/api/directory/gpos/${gpo.guid}/links`),
  });
  const securityQuery = useQuery({
    queryKey: ["gpo-security-filtering", gpo.guid],
    queryFn: () => api.get<GpoSecurityPrincipal[]>(`/api/directory/gpos/${gpo.guid}/security-filtering`),
  });
  const wmiFiltersQuery = useQuery({
    queryKey: ["wmi-filters"],
    queryFn: () => api.get<WmiFilterRef[]>("/api/directory/wmi-filters"),
  });
  const detailsQuery = useQuery({
    queryKey: ["gpo-details", gpo.guid],
    queryFn: () => api.get<{ wmiFilter?: WmiFilterRef }>(`/api/directory/gpos/${gpo.guid}/details`),
  });

  const invalidateLinks = () => queryClient.invalidateQueries({ queryKey: ["gpo-scope-links", gpo.guid] });
  const invalidateSecurity = () => queryClient.invalidateQueries({ queryKey: ["gpo-security-filtering", gpo.guid] });

  const addLinkMutation = useMutation({
    mutationFn: (targetDn: string) => api.post(`/api/directory/gpos/${gpo.guid}/links`, { targetDn }),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.linkCreated"));
      invalidateLinks();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const updateLinkMutation = useMutation({
    mutationFn: ({ targetDn, ...body }: { targetDn: string; enforced?: boolean; linkEnabled?: boolean }) =>
      api.put(`/api/directory/gpos/${gpo.guid}/links/${encodeDn(targetDn)}`, body),
    onSuccess: invalidateLinks,
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const removeLinkMutation = useMutation({
    mutationFn: (targetDn: string) => api.delete(`/api/directory/gpos/${gpo.guid}/links/${encodeDn(targetDn)}`),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.linkRemoved"));
      invalidateLinks();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const addSecurityMutation = useMutation({
    mutationFn: (sid: string) => api.post(`/api/directory/gpos/${gpo.guid}/security-filtering`, { sid }),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.securityUpdated"));
      invalidateSecurity();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const removeSecurityMutation = useMutation({
    mutationFn: (sid: string) => api.delete(`/api/directory/gpos/${gpo.guid}/security-filtering/${encodeURIComponent(sid)}`),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.securityRemoved"));
      invalidateSecurity();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const wmiFilterMutation = useMutation({
    mutationFn: (filterDn: string | null) => api.put(`/api/directory/gpos/${gpo.guid}/wmi-filter`, { filterDn }),
    onSuccess: () => {
      pushToast("success", t("gpo.scope.wmiUpdated"));
      queryClient.invalidateQueries({ queryKey: ["gpo-details", gpo.guid] });
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  function handlePickLinkTarget(objects: DirectoryObjectSummary[]) {
    setShowLinkPicker(false);
    for (const obj of objects) addLinkMutation.mutate(obj.dn);
  }

  function handlePickSecurityPrincipal(objects: DirectoryObjectSummary[]) {
    setShowSecurityPicker(false);
    for (const obj of objects) {
      if (!obj.objectSid) {
        pushToast("error", t("gpo.scope.sidNotFound", { name: obj.name }));
        continue;
      }
      addSecurityMutation.mutate(obj.objectSid);
    }
  }

  const links = linksQuery.data ?? [];
  const securityPrincipals = securityQuery.data ?? [];
  const wmiFilters = wmiFiltersQuery.data ?? [];
  const currentWmiFilterDn = detailsQuery.data?.wmiFilter?.dn ?? "";

  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.scope.links")}</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          {t("gpo.scope.linksDescription")}
        </p>
        <div className="mb-2 flex gap-2">
          <WindowsButton onClick={() => setShowLinkPicker(true)}>{t("gpo.scope.add")}</WindowsButton>
        </div>
        {linksQuery.isLoading ? (
          <p className="text-sm text-slate-400">{t("common.loading")}</p>
        ) : links.length === 0 ? (
          <p className="text-sm text-slate-400">{t("gpo.scope.noLinks")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scope.path")}</th>
                <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scope.enforced")}</th>
                <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scope.linkEnabled")}</th>
                <th className="px-2 py-1" />
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.targetDn} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-2 py-1 text-slate-700 dark:text-slate-300">{link.targetName}</td>
                  <td className="px-2 py-1">
                    <input
                      type="checkbox"
                      checked={link.enforced}
                      onChange={(e) => updateLinkMutation.mutate({ targetDn: link.targetDn, enforced: e.target.checked })}
                    />
                  </td>
                  <td className="px-2 py-1">
                    <input
                      type="checkbox"
                      checked={link.linkEnabled}
                      onChange={(e) => updateLinkMutation.mutate({ targetDn: link.targetDn, linkEnabled: e.target.checked })}
                    />
                  </td>
                  <td className="px-2 py-1 text-right">
                    <button
                      className="text-xs text-red-600 hover:underline"
                      onClick={() => {
                        if (confirm(t("gpo.scope.confirmRemoveLink", { name: link.targetName }))) removeLinkMutation.mutate(link.targetDn);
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
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.scope.securityFiltering")}</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          {t("gpo.scope.securityDescription")}
        </p>
        {securityQuery.isLoading ? (
          <p className="text-sm text-slate-400">{t("common.loading")}</p>
        ) : (
          <table className="mb-2 w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scope.name")}</th>
                <th className="px-2 py-1" />
              </tr>
            </thead>
            <tbody>
              {securityPrincipals.map((p) => (
                <tr key={p.sid} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-2 py-1 text-slate-700 dark:text-slate-300">
                    {principalDisplayName(p.name, p.wellKnownNameId, (key) => t(key))}
                  </td>
                  <td className="px-2 py-1 text-right">
                    <button
                      className="text-xs text-red-600 hover:underline"
                      onClick={() => {
                        if (
                          confirm(
                            t("gpo.scope.confirmRemovePrincipal", {
                              name: principalDisplayName(p.name, p.wellKnownNameId, (key) => t(key)),
                            }),
                          )
                        ) {
                          removeSecurityMutation.mutate(p.sid);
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
          <WindowsButton onClick={() => setShowSecurityPicker(true)}>{t("gpo.scope.add")}</WindowsButton>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.scope.wmiFiltering")}</h3>
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{t("gpo.scope.wmiDescription")}</p>
        <div className="flex items-center gap-2">
          <WinSelect
            value={currentWmiFilterDn}
            onChange={(e) => wmiFilterMutation.mutate(e.target.value || null)}
            className="max-w-xs"
          >
            <option value="">&lt;{t("gpo.scope.none")}&gt;</option>
            {wmiFilters.map((f) => (
              <option key={f.dn} value={f.dn}>
                {f.name}
              </option>
            ))}
          </WinSelect>
          <WindowsButton type="button" onClick={() => setShowWmiFilters(true)}>
            {t("gpo.scope.open")}
          </WindowsButton>
        </div>
      </section>

      {showWmiFilters && <WmiFiltersManagerDialog onClose={() => setShowWmiFilters(false)} />}

      {showLinkPicker && (
        <ObjectPickerDialog title={t("gpo.scope.selectOus")} type="ou" onSelect={handlePickLinkTarget} onClose={() => setShowLinkPicker(false)} />
      )}
      {showSecurityPicker && (
        <ObjectPickerDialog
          title={t("gpo.scope.selectGroups")}
          type="group"
          onSelect={handlePickSecurityPrincipal}
          onClose={() => setShowSecurityPicker(false)}
        />
      )}
    </div>
  );
}
