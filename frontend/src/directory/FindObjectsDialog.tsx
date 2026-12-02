import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { DirectoryObjectSummary, DirectoryObjectType } from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect } from "../components/WindowsDialog";
import { dnToPath } from "./dnPath";

const TYPE_LABEL_KEYS: Record<DirectoryObjectType, string> = {
  domain: "directory.type.domain",
  ou: "directory.type.ou",
  container: "directory.type.container",
  user: "directory.type.user",
  group: "directory.type.group",
  computer: "directory.type.computer",
};

/** Mirrors real ADUC's "Suchen" (Find) dialog — domain-wide object search reachable from any OU's context menu. */
export function FindObjectsDialog({
  baseDnLabel,
  onOpenObject,
  onClose,
}: {
  baseDnLabel: string;
  onOpenObject: (obj: DirectoryObjectSummary) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<DirectoryObjectType | "">("");
  const typeOptions: { value: DirectoryObjectType | ""; label: string }[] = [
    { value: "", label: t("directory.findTypesAll") },
    { value: "user", label: t("directory.type.user") },
    { value: "group", label: t("directory.findGroups") },
    { value: "computer", label: t("directory.type.computer") },
    { value: "ou", label: t("directory.findOus") },
  ];

  const searchQuery = useQuery({
    queryKey: ["find-objects-search", type, query],
    queryFn: () => api.get<DirectoryObjectSummary[]>(`/api/directory/search?q=${encodeURIComponent(query)}${type ? `&type=${type}` : ""}`),
    enabled: false,
  });

  return (
    <WindowsDialog
      title={t("directory.search")}
      onClose={onClose}
      maxWidthClassName="max-w-3xl"
      footer={
        <WindowsButton type="button" onClick={onClose}>
          {t("common.close")}
        </WindowsButton>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("directory.searchIn")}</WinLabel>
          <WinInput value={baseDnLabel} disabled />
        </div>
        <div className="flex items-end gap-2">
          <div className="w-64">
            <WinLabel>{t("directory.typeLabel")}</WinLabel>
            <WinSelect value={type} onChange={(e) => setType(e.target.value as DirectoryObjectType | "")}>
              {typeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </WinSelect>
          </div>
          <div className="flex-1">
            <WinLabel>{t("directory.name")}</WinLabel>
            <WinInput value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && searchQuery.refetch()} autoFocus />
          </div>
          <WindowsButton type="button" onClick={() => searchQuery.refetch()}>
            {t("directory.searchNow")}
          </WindowsButton>
        </div>

        <div>
          <p className="mb-1 text-sm text-slate-600 dark:text-slate-400">{t("directory.searchResultsHint")}</p>
          <div className="max-h-96 overflow-y-auto rounded-sm border border-slate-300 dark:border-slate-600">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-2 py-1">{t("directory.name")}</th>
                  <th className="px-2 py-1">{t("directory.typeLabel")}</th>
                  <th className="px-2 py-1">{t("directory.description")}</th>
                  <th className="px-2 py-1">{t("directory.folder")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(searchQuery.data ?? []).map((obj) => (
                  <tr
                    key={obj.dn}
                    onDoubleClick={() => onOpenObject(obj)}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <td className="px-2 py-1 text-slate-800 dark:text-slate-100">{obj.name}</td>
                    <td className="px-2 py-1 text-slate-500 dark:text-slate-400">{t(TYPE_LABEL_KEYS[obj.type])}</td>
                    <td className="px-2 py-1 text-slate-500 dark:text-slate-400">{obj.description ?? ""}</td>
                    <td className="px-2 py-1 text-slate-500 dark:text-slate-400">{dnToPath(obj.dn.slice(obj.dn.indexOf(",") + 1))}</td>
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
