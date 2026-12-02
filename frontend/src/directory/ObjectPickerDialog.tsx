import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { DirectoryObjectSummary, DirectoryObjectType, SetupSummary } from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";
import { dnToPath } from "./dnPath";

const TYPE_OBJECT_KEYS: Record<DirectoryObjectType, string> = {
  domain: "directory.type.domain",
  ou: "directory.type.ou",
  container: "directory.type.container",
  user: "directory.type.user",
  group: "directory.type.groupsAndPrincipals",
  computer: "directory.type.computer",
};

/** Mirrors ADUC's "Objekte auswählen" search/browse dialog (e.g. "Gruppen auswählen" from the "Mitglied von" tab). */
export function ObjectPickerDialog({
  title,
  type,
  multiple = true,
  onSelect,
  onClose,
}: {
  title: string;
  type: DirectoryObjectType;
  multiple?: boolean;
  onSelect: (objects: DirectoryObjectSummary[]) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Map<string, DirectoryObjectSummary>>(new Map());
  const summaryQuery = useQuery({ queryKey: ["setup-summary"], queryFn: () => api.get<SetupSummary>("/api/setup/summary") });
  const searchQuery = useQuery({
    queryKey: ["object-picker-search", type, query],
    queryFn: () => api.get<DirectoryObjectSummary[]>(`/api/directory/search?q=${encodeURIComponent(query)}&type=${type}`),
    enabled: false,
  });

  function toggle(obj: DirectoryObjectSummary) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(obj.dn)) {
        next.delete(obj.dn);
      } else {
        if (!multiple) next.clear();
        next.set(obj.dn, obj);
      }
      return next;
    });
  }

  function parentPath(dn: string): string {
    const parent = dn.slice(dn.indexOf(",") + 1);
    return dnToPath(parent);
  }

  return (
    <WindowsDialog
      title={title}
      onClose={onClose}
      maxWidthClassName="max-w-2xl"
      footer={
        <>
          <WindowsButton variant="primary" disabled={selected.size === 0} onClick={() => onSelect([...selected.values()])}>
            OK
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("directory.objectType")}</WinLabel>
          <WinInput value={t(TYPE_OBJECT_KEYS[type])} disabled />
        </div>
        <div>
          <WinLabel>{t("directory.searchPath")}</WinLabel>
          <WinInput value={summaryQuery.data?.realm ?? ""} disabled />
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <WinLabel>{t("directory.name")}</WinLabel>
            <WinInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchQuery.refetch()}
              autoFocus
            />
          </div>
          <WindowsButton type="button" onClick={() => searchQuery.refetch()}>
            {t("directory.searchNow")}
          </WindowsButton>
        </div>

        <div>
          <p className="mb-1 text-sm text-slate-600 dark:text-slate-400">{t("directory.searchResults")}</p>
          <div className="max-h-64 overflow-y-auto rounded-sm border border-slate-300 dark:border-slate-600">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="w-8 px-2 py-1" />
                  <th className="px-2 py-1">{t("directory.name")}</th>
                  <th className="px-2 py-1">{t("directory.description")}</th>
                  <th className="px-2 py-1">{t("directory.folder")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(searchQuery.data ?? []).map((obj) => (
                  <tr
                    key={obj.dn}
                    onClick={() => toggle(obj)}
                    className={`cursor-pointer ${
                      selected.has(obj.dn) ? "bg-indigo-50 dark:bg-indigo-950" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <td className="px-2 py-1">
                      <input type="checkbox" readOnly checked={selected.has(obj.dn)} />
                    </td>
                    <td className="px-2 py-1 text-slate-800 dark:text-slate-100">{obj.name}</td>
                    <td className="px-2 py-1 text-slate-500 dark:text-slate-400">{obj.description ?? ""}</td>
                    <td className="px-2 py-1 text-slate-500 dark:text-slate-400">{parentPath(obj.dn)}</td>
                  </tr>
                ))}
                {searchQuery.isFetched && (searchQuery.data ?? []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-4 text-center text-slate-400">
                      {t("directory.noResults")}
                    </td>
                  </tr>
                )}
                {!searchQuery.isFetched && (
                  <tr>
                    <td colSpan={4} className="px-2 py-4 text-center text-slate-400">
                      {t("directory.clickSearchToShowResults")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </WindowsDialog>
  );
}
