import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, ShortcutPreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect } from "../components/WindowsDialog";

const LOCATION_OPTIONS = [
  { value: "%DesktopDir%", key: "desktop" },
  { value: "%StartMenuDir%", key: "startMenu" },
  { value: "%StartUpDir%", key: "startup" },
  { value: "%QuickLaunchDir%", key: "quickLaunch" },
  { value: "%FavoritesDir%", key: "favorites" },
];

function ShortcutDialog({
  gpo,
  scope,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  scope: "machine" | "user";
  item?: ShortcutPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [action, setAction] = useState<ShortcutPreference["action"]>(item?.action ?? "U");
  const [name, setName] = useState(item?.name ?? "");
  const [location, setLocation] = useState(item?.location ?? "%DesktopDir%");
  const [targetPath, setTargetPath] = useState(item?.targetPath ?? "");
  const [args, setArgs] = useState(item?.arguments ?? "");
  const [startIn, setStartIn] = useState(item?.startIn ?? "");
  const [comment, setComment] = useState(item?.comment ?? "");
  const [iconPath, setIconPath] = useState(item?.iconPath ?? "");
  const [iconIndex, setIconIndex] = useState(item?.iconIndex ?? 0);
  const [window, setWindow] = useState<ShortcutPreference["window"]>(item?.window ?? "");

  const saveMutation = useMutation({
    mutationFn: (body: unknown) =>
      item ? api.put(`/api/gpo/${gpo.guid}/shortcuts/${scope}/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/shortcuts/${scope}`, body),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.shortcuts.updated") : t("gpo.shortcuts.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = name.trim().length > 0 && targetPath.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.shortcuts.editTitle") : t("gpo.shortcuts.newTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                action,
                scope,
                name,
                location,
                targetPath,
                arguments: args || undefined,
                startIn: startIn || undefined,
                comment: comment || undefined,
                iconPath: iconPath || undefined,
                iconIndex,
                window,
              })
            }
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as ShortcutPreference["action"])}>
            <option value="C">{t("gpo.actions.C")}</option>
            <option value="R">{t("gpo.actions.R")}</option>
            <option value="U">{t("gpo.actions.U")}</option>
            <option value="D">{t("gpo.actions.D")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.common.name")}</WinLabel>
          <WinInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.location")}</WinLabel>
          <WinSelect value={location} onChange={(e) => setLocation(e.target.value)}>
            {LOCATION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(`gpo.shortcuts.locations.${o.key}`)}
              </option>
            ))}
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.targetPath")}</WinLabel>
          <WinInput value={targetPath} onChange={(e) => setTargetPath(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.arguments")}</WinLabel>
          <WinInput value={args} onChange={(e) => setArgs(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.startIn")}</WinLabel>
          <WinInput value={startIn} onChange={(e) => setStartIn(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.comment")}</WinLabel>
          <WinInput value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.iconPath")}</WinLabel>
          <WinInput value={iconPath} onChange={(e) => setIconPath(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.iconIndex")}</WinLabel>
          <WinInput type="number" value={iconIndex} onChange={(e) => setIconIndex(Number(e.target.value) || 0)} />
        </div>
        <div>
          <WinLabel>{t("gpo.shortcuts.windowType")}</WinLabel>
          <WinSelect value={window} onChange={(e) => setWindow(e.target.value as ShortcutPreference["window"])}>
            <option value="">{t("gpo.shortcuts.normalWindow")}</option>
            <option value="3">{t("gpo.shortcuts.maximized")}</option>
            <option value="7">{t("gpo.shortcuts.minimized")}</option>
          </WinSelect>
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Windows-Einstellungen > Verknüpfungen list view. */
export function ShortcutsPanel({ gpo, scope }: { gpo: GpoObject; scope: "machine" | "user" }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: ShortcutPreference }>();
  const [editing, setEditing] = useState<{ item?: ShortcutPreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-shortcuts", gpo.guid, scope],
    queryFn: () => api.get<ShortcutPreference[]>(`/api/gpo/${gpo.guid}/shortcuts/${scope}`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-shortcuts", gpo.guid, scope] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/shortcuts/${scope}/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.shortcuts.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: ShortcutPreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.shortcuts.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.shortcuts.confirmDelete", { name: menu.item!.name }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.shortcuts.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.shortcuts.scopeDescription", { scope: t(`gpo.common.scope.${scope}`) })}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">{t("gpo.shortcuts.emptyHint")}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.name")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.shortcuts.location")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.shortcuts.target")}</th>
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
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.name}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{LOCATION_OPTIONS.find((o) => o.value === item.location) ? t(`gpo.shortcuts.locations.${LOCATION_OPTIONS.find((o) => o.value === item.location)!.key}`) : item.location}</td>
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
        <ShortcutDialog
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
