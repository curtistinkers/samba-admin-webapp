import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, FilePreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";

function FileDialog({
  gpo,
  scope,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  scope: "machine" | "user";
  item?: FilePreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [action, setAction] = useState<FilePreference["action"]>(item?.action ?? "U");
  const [fromPath, setFromPath] = useState(item?.fromPath ?? "");
  const [targetPath, setTargetPath] = useState(item?.targetPath ?? "");
  const [readOnly, setReadOnly] = useState(item?.readOnly ?? false);
  const [archive, setArchive] = useState(item?.archive ?? true);
  const [hidden, setHidden] = useState(item?.hidden ?? false);
  const [suppressErrors, setSuppressErrors] = useState(item?.suppressErrors ?? true);

  const saveMutation = useMutation({
    mutationFn: (body: unknown) =>
      item ? api.put(`/api/gpo/${gpo.guid}/files/${scope}/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/files/${scope}`, body),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.files.updated") : t("gpo.files.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = fromPath.trim().length > 0 && targetPath.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.files.editTitle") : t("gpo.files.newTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate({ action, scope, fromPath, targetPath, readOnly, archive, hidden, suppressErrors })}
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as FilePreference["action"])}>
            <option value="C">{t("gpo.actions.C")}</option>
            <option value="R">{t("gpo.actions.R")}</option>
            <option value="U">{t("gpo.actions.U")}</option>
            <option value="D">{t("gpo.actions.D")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.files.sourceFile")}</WinLabel>
          <WinInput value={fromPath} onChange={(e) => setFromPath(e.target.value)} placeholder="\\\\server\\freigabe\\datei.msi" autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.files.targetPath")}</WinLabel>
          <WinInput value={targetPath} onChange={(e) => setTargetPath(e.target.value)} placeholder="%TempDir%\\datei.msi" />
        </div>
        <WinCheckbox label={t("gpo.files.readOnly")} checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} />
        <WinCheckbox label={t("gpo.files.archive")} checked={archive} onChange={(e) => setArchive(e.target.checked)} />
        <WinCheckbox label={t("gpo.files.hidden")} checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
        <WinCheckbox
          label={t("gpo.files.suppressCopyErrors")}
          checked={suppressErrors}
          onChange={(e) => setSuppressErrors(e.target.checked)}
        />
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Windows-Einstellungen > Dateien list view. */
export function FilesPanel({ gpo, scope }: { gpo: GpoObject; scope: "machine" | "user" }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: FilePreference }>();
  const [editing, setEditing] = useState<{ item?: FilePreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-files", gpo.guid, scope],
    queryFn: () => api.get<FilePreference[]>(`/api/gpo/${gpo.guid}/files/${scope}`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-files", gpo.guid, scope] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/files/${scope}/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.files.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: FilePreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.files.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.files.confirmDelete", { name: menu.item!.targetPath }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.files.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.files.scopeDescription", { scope: t(`gpo.common.scope.${scope}`) })}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">{t("gpo.files.emptyHint")}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.files.source")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.files.target")}</th>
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
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.fromPath}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.targetPath}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.actions.${item.action}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}
      {editing && (
        <FileDialog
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
