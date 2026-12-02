import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, NetworkSharePreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";

function NetworkShareDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: NetworkSharePreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [action, setAction] = useState<NetworkSharePreference["action"]>(item?.action ?? "U");
  const [name, setName] = useState(item?.name ?? "");
  const [sharePath, setSharePath] = useState(item?.path ?? "");
  const [comment, setComment] = useState(item?.comment ?? "");
  const [allRegular, setAllRegular] = useState(item?.allRegular ?? false);
  const [allHidden, setAllHidden] = useState(item?.allHidden ?? false);
  const [allAdminDrive, setAllAdminDrive] = useState(item?.allAdminDrive ?? false);
  const [limitUsers, setLimitUsers] = useState<NetworkSharePreference["limitUsers"]>(item?.limitUsers ?? "NO_CHANGE");
  const [userLimit, setUserLimit] = useState(item?.userLimit ?? 0);
  const [abe, setAbe] = useState<NetworkSharePreference["abe"]>(item?.abe ?? "NO_CHANGE");

  const saveMutation = useMutation({
    mutationFn: (body: unknown) =>
      item ? api.put(`/api/gpo/${gpo.guid}/networkshares/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/networkshares`, body),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.networkShares.updated") : t("gpo.networkShares.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = name.trim().length > 0 && sharePath.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.networkShares.editTitle") : t("gpo.networkShares.newTitle")}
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
                name,
                path: sharePath,
                comment: comment || undefined,
                allRegular,
                allHidden,
                allAdminDrive,
                limitUsers,
                userLimit: limitUsers === "SET_LIMIT" ? userLimit : undefined,
                abe,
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as NetworkSharePreference["action"])}>
            <option value="C">{t("gpo.actions.C")}</option>
            <option value="R">{t("gpo.actions.R")}</option>
            <option value="U">{t("gpo.actions.U")}</option>
            <option value="D">{t("gpo.actions.D")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.networkShares.shareName")}</WinLabel>
          <WinInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.common.path")}</WinLabel>
          <WinInput value={sharePath} onChange={(e) => setSharePath(e.target.value)} placeholder="C:\Freigaben\Produkte" />
        </div>
        <div>
          <WinLabel>{t("gpo.common.comment")} ({t("gpo.common.optional")})</WinLabel>
          <WinInput value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.networkShares.abe")}</WinLabel>
          <WinSelect value={abe} onChange={(e) => setAbe(e.target.value as NetworkSharePreference["abe"])}>
            <option value="NO_CHANGE">{t("gpo.networkShares.noChange")}</option>
            <option value="ENABLE">{t("gpo.devices.enable")}</option>
            <option value="DISABLE">{t("gpo.devices.disable")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.networkShares.limitUsers")}</WinLabel>
          <WinSelect value={limitUsers} onChange={(e) => setLimitUsers(e.target.value as NetworkSharePreference["limitUsers"])}>
            <option value="NO_CHANGE">{t("gpo.networkShares.noChange")}</option>
            <option value="MAX_ALLOWED">{t("gpo.networkShares.maxAllowed")}</option>
            <option value="SET_LIMIT">{t("gpo.networkShares.setLimit")}</option>
          </WinSelect>
        </div>
        {limitUsers === "SET_LIMIT" && (
          <div>
            <WinLabel>{t("gpo.networkShares.userCount")}</WinLabel>
            <WinInput type="number" min={1} value={userLimit} onChange={(e) => setUserLimit(Number(e.target.value) || 0)} />
          </div>
        )}
        <WinCheckbox
          label={t("gpo.networkShares.allRegular")}
          checked={allRegular}
          onChange={(e) => setAllRegular(e.target.checked)}
        />
        <WinCheckbox label={t("gpo.networkShares.allHidden")} checked={allHidden} onChange={(e) => setAllHidden(e.target.checked)} />
        <WinCheckbox
          label={t("gpo.networkShares.allAdmin")}
          checked={allAdminDrive}
          onChange={(e) => setAllAdminDrive(e.target.checked)}
        />
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Windows-Einstellungen > Netzwerkfreigaben list view. */
export function NetworkSharesPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: NetworkSharePreference }>();
  const [editing, setEditing] = useState<{ item?: NetworkSharePreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-networkshares", gpo.guid],
    queryFn: () => api.get<NetworkSharePreference[]>(`/api/gpo/${gpo.guid}/networkshares`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-networkshares", gpo.guid] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/networkshares/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.networkShares.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: NetworkSharePreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.networkShares.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.networkShares.confirmDelete", { name: menu.item!.name }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.networkShares.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.networkShares.description")}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">
            {t("gpo.networkShares.emptyHint")}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.name")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.path")}</th>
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
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.path}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.actions.${item.action}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}
      {editing && (
        <NetworkShareDialog
          gpo={gpo}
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
