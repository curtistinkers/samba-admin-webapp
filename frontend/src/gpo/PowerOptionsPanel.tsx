import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, PowerOptionsPreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { GlobalPowerOptionsXpDialog, PowerSchemeXpDialog, PowerPlanV2Dialog } from "./PowerOptionsDialogs";

type EditingState = { kind: PowerOptionsPreference["kind"]; item?: PowerOptionsPreference } | null;

/** Mirrors real GPME's Einstellungen > Systemsteuerungseinstellungen > Energieoptionen list view. */
export function PowerOptionsPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: PowerOptionsPreference }>();
  const [editing, setEditing] = useState<EditingState>(null);

  const query = useQuery({
    queryKey: ["gpp-poweroptions", gpo.guid],
    queryFn: () => api.get<PowerOptionsPreference[]>(`/api/gpo/${gpo.guid}/poweroptions`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-poweroptions", gpo.guid] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/poweroptions/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.powerOptions.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: PowerOptionsPreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    {
      label: t("gpo.common.new"),
      children: [
        { label: t("gpo.powerOptions.globalXp"), onClick: () => setEditing({ kind: "globalXp" }) },
        { label: t("gpo.powerOptions.schemeXpNew"), onClick: () => setEditing({ kind: "schemeXp" }) },
        { label: t("gpo.powerOptions.planV2New"), onClick: () => setEditing({ kind: "planV2" }) },
      ],
    },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ kind: menu.item!.kind, item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              const name = menu.item!.kind === "globalXp" ? t("gpo.powerOptions.globalXpName") : menu.item!.name;
              if (confirm(t("gpo.powerOptions.confirmDelete", { name }))) {
                deleteMutation.mutate(menu.item!.uid);
              }
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3 dark:border-slate-700">
        <svg viewBox="0 0 16 16" className="h-6 w-6 text-slate-500" aria-hidden="true">
          <rect x="6" y="1" width="4" height="9" rx="2" fill="#78909C" />
          <path d="M4 6a5 5 0 1 0 8 0" stroke="#78909C" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
        <div>
          <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.powerOptions.title")}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.powerOptions.description")}</p>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">
            {t("gpo.powerOptions.emptyHint")}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.name")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.type")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.powerOptions.order")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.common.action")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.uid}
                  className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                  onDoubleClick={() => setEditing({ kind: item.kind, item })}
                  onContextMenu={(e) => handleContextMenu(e, item)}
                >
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.kind === "globalXp" ? t("gpo.powerOptions.globalXpName") : item.name}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.powerOptions.kind.${item.kind}`)}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.order + 1}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.actions.${item.action}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}

      {editing?.kind === "globalXp" && (
        <GlobalPowerOptionsXpDialog
          gpo={gpo}
          item={editing.item as Extract<PowerOptionsPreference, { kind: "globalXp" }> | undefined}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate();
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "schemeXp" && (
        <PowerSchemeXpDialog
          gpo={gpo}
          item={editing.item as Extract<PowerOptionsPreference, { kind: "schemeXp" }> | undefined}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate();
            setEditing(null);
          }}
        />
      )}
      {editing?.kind === "planV2" && (
        <PowerPlanV2Dialog
          gpo={gpo}
          item={editing.item as Extract<PowerOptionsPreference, { kind: "planV2" }> | undefined}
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
