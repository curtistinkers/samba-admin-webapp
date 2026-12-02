import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, IniFilePreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect } from "../components/WindowsDialog";

function IniFileDialog({
  gpo,
  scope,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  scope: "machine" | "user";
  item?: IniFilePreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [action, setAction] = useState<IniFilePreference["action"]>(item?.action ?? "U");
  const [filePath, setFilePath] = useState(item?.path ?? "");
  const [section, setSection] = useState(item?.section ?? "");
  const [property, setProperty] = useState(item?.property ?? "");
  const [value, setValue] = useState(item?.value ?? "");

  const saveMutation = useMutation({
    mutationFn: (body: unknown) =>
      item ? api.put(`/api/gpo/${gpo.guid}/inifiles/${scope}/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/inifiles/${scope}`, body),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.iniFiles.updated") : t("gpo.iniFiles.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = filePath.trim().length > 0 && section.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.iniFiles.editTitle") : t("gpo.iniFiles.newTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate({ action, scope, path: filePath, section, property, value })}
          >
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.common.action")}</WinLabel>
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as IniFilePreference["action"])}>
            <option value="C">{t("gpo.actions.C")}</option>
            <option value="R">{t("gpo.actions.R")}</option>
            <option value="U">{t("gpo.actions.U")}</option>
            <option value="D">{t("gpo.actions.D")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.iniFiles.pathAndFile")}</WinLabel>
          <WinInput value={filePath} onChange={(e) => setFilePath(e.target.value)} placeholder="%SystemDir%\\beispiel.ini" autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.iniFiles.section")}</WinLabel>
          <WinInput value={section} onChange={(e) => setSection(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.iniFiles.property")}</WinLabel>
          <WinInput value={property} onChange={(e) => setProperty(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.iniFiles.propertyValue")}</WinLabel>
          <WinInput value={value} onChange={(e) => setValue(e.target.value)} disabled={action === "D" && property.trim().length === 0} />
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Windows-Einstellungen > INI-Dateien list view. */
export function IniFilesPanel({ gpo, scope }: { gpo: GpoObject; scope: "machine" | "user" }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: IniFilePreference }>();
  const [editing, setEditing] = useState<{ item?: IniFilePreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-inifiles", gpo.guid, scope],
    queryFn: () => api.get<IniFilePreference[]>(`/api/gpo/${gpo.guid}/inifiles/${scope}`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-inifiles", gpo.guid, scope] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/inifiles/${scope}/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.iniFiles.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: IniFilePreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.iniFiles.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.iniFiles.confirmDelete", { name: menu.item!.property }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.iniFiles.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.iniFiles.scopeDescription", { scope: t(`gpo.common.scope.${scope}`) })}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">{t("gpo.iniFiles.emptyHint")}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.iniFiles.file")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.iniFiles.section")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.iniFiles.property")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.value")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.action")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.uid}
                  className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  onDoubleClick={() => setEditing({ item })}
                  onContextMenu={(e) => handleContextMenu(e, item)}
                >
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.path}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.section}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.property}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.value}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.actions.${item.action}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}
      {editing && (
        <IniFileDialog
          gpo={gpo}
          scope={scope}
          item={editing.item}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate();
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
