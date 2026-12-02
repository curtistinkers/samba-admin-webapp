import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, DataSourcePreference, DataSourceAttribute } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect } from "../components/WindowsDialog";

function DataSourceDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: DataSourcePreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [action, setAction] = useState<DataSourcePreference["action"]>(item?.action ?? "U");
  const [userDSN, setUserDSN] = useState(item?.userDSN ?? true);
  const [dsn, setDsn] = useState(item?.dsn ?? "");
  const [driver, setDriver] = useState(item?.driver ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [username, setUsername] = useState(item?.username ?? "");
  const [attributes, setAttributes] = useState<DataSourceAttribute[]>(item?.attributes ?? []);

  const saveMutation = useMutation({
    mutationFn: (body: unknown) =>
      item ? api.put(`/api/gpo/${gpo.guid}/datasources/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/datasources`, body),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.dataSources.updated") : t("gpo.dataSources.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = dsn.trim().length > 0 && driver.trim().length > 0;

  function updateAttr(idx: number, field: "name" | "value", value: string) {
    setAttributes((prev) => prev.map((a, i) => (i === idx ? { ...a, [field]: value } : a)));
  }

  function removeAttr(idx: number) {
    setAttributes((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <WindowsDialog
      title={item ? t("gpo.dataSources.editTitle") : t("gpo.dataSources.newTitle")}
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
                userDSN,
                dsn,
                driver,
                description: description || undefined,
                username: username || undefined,
                attributes,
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as DataSourcePreference["action"])}>
            <option value="C">{t("gpo.actions.C")}</option>
            <option value="R">{t("gpo.actions.R")}</option>
            <option value="U">{t("gpo.actions.U")}</option>
            <option value="D">{t("gpo.actions.D")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.dataSources.dsnType")}</WinLabel>
          <WinSelect value={userDSN ? "user" : "system"} onChange={(e) => setUserDSN(e.target.value === "user")}>
            <option value="user">{t("gpo.dataSources.userDsnOption")}</option>
            <option value="system">{t("gpo.dataSources.systemDsnOption")}</option>
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.dataSources.dsn")}</WinLabel>
          <WinInput value={dsn} onChange={(e) => setDsn(e.target.value)} autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.dataSources.driver")}</WinLabel>
          <WinInput value={driver} onChange={(e) => setDriver(e.target.value)} placeholder="Microsoft Access Driver (*.mdb, *.accdb)" />
        </div>
        <div>
          <WinLabel>{t("gpo.common.description")} ({t("gpo.common.optional")})</WinLabel>
          <WinInput value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <WinLabel>{t("gpo.dataSources.username")} ({t("gpo.common.optional")})</WinLabel>
          <WinInput value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <WinLabel>{t("gpo.dataSources.driverAttributes")}</WinLabel>
            <button
              type="button"
              className="text-xs text-[#1c6bb4] hover:underline"
              onClick={() => setAttributes((prev) => [...prev, { name: "", value: "" }])}
            >
              + {t("gpo.common.add")}
            </button>
          </div>
          <div className="space-y-2">
            {attributes.map((a, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <WinInput placeholder={t("gpo.common.name")} value={a.name} onChange={(e) => updateAttr(idx, "name", e.target.value)} />
                <WinInput placeholder={t("gpo.common.value")} value={a.value} onChange={(e) => updateAttr(idx, "value", e.target.value)} />
                <button type="button" className="shrink-0 text-xs text-red-600 hover:underline" onClick={() => removeAttr(idx)}>
                  {t("gpo.common.remove")}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Systemsteuerungseinstellungen > Datenquellen list view. */
export function DataSourcesPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: DataSourcePreference }>();
  const [editing, setEditing] = useState<{ item?: DataSourcePreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-datasources", gpo.guid],
    queryFn: () => api.get<DataSourcePreference[]>(`/api/gpo/${gpo.guid}/datasources`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-datasources", gpo.guid] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/datasources/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.dataSources.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: DataSourcePreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.dataSources.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.dataSources.confirmDelete", { name: menu.item!.dsn }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.dataSources.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.dataSources.description")}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">{t("gpo.dataSources.emptyHint")}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">DSN</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.type")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.dataSources.driver")}</th>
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
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.dsn}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(item.userDSN ? "gpo.common.user" : "gpo.common.system")}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.driver}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.actions.${item.action}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}
      {editing && (
        <DataSourceDialog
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
