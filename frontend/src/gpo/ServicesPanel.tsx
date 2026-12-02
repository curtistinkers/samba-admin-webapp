import { useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, ServicePreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { ContextMenu, type ContextMenuEntry } from "../components/ContextMenu";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";

const FAILURE_OPTIONS: ServicePreference["firstFailure"][] = ["NOACTION", "START", "STOP", "RESTART", "RESTART_IF_REQUIRED"];

function ServiceDialog({ gpo, item, onClose, onSaved }: { gpo: GpoObject; item?: ServicePreference; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  const [serviceName, setServiceName] = useState(item?.serviceName ?? "");
  const [serviceAction, setServiceAction] = useState<ServicePreference["serviceAction"]>(item?.serviceAction ?? "NOCHANGE");
  const [startupType, setStartupType] = useState<ServicePreference["startupType"]>(item?.startupType ?? "NOCHANGE");
  const [timeout, setTimeoutVal] = useState(item?.timeout ?? 30);
  const [accountName, setAccountName] = useState(item?.accountName ?? "");
  const [interact, setInteract] = useState(item?.interact ?? false);
  const [firstFailure, setFirstFailure] = useState<ServicePreference["firstFailure"]>(item?.firstFailure ?? "NOACTION");
  const [secondFailure, setSecondFailure] = useState<ServicePreference["secondFailure"]>(item?.secondFailure ?? "NOACTION");
  const [thirdFailure, setThirdFailure] = useState<ServicePreference["thirdFailure"]>(item?.thirdFailure ?? "NOACTION");
  const [restartServiceDelay, setRestartServiceDelay] = useState(item?.restartServiceDelay ?? 0);
  const [restartComputerDelay, setRestartComputerDelay] = useState(item?.restartComputerDelay ?? 0);
  const [restartMessage, setRestartMessage] = useState(item?.restartMessage ?? "");
  const [program, setProgram] = useState(item?.program ?? "");
  const [args, setArgs] = useState(item?.args ?? "");

  const saveMutation = useMutation({
    mutationFn: (body: unknown) => (item ? api.put(`/api/gpo/${gpo.guid}/services/${item.uid}`, body) : api.post(`/api/gpo/${gpo.guid}/services`, body)),
    onSuccess: () => {
      pushToast("success", item ? t("gpo.services.updated") : t("gpo.services.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = serviceName.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.services.editTitle") : t("gpo.services.newTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-2xl"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                serviceName,
                serviceAction,
                startupType,
                timeout,
                accountName: accountName || undefined,
                interact,
                firstFailure,
                secondFailure,
                thirdFailure,
                restartServiceDelay: restartServiceDelay || undefined,
                restartComputerDelay: restartComputerDelay || undefined,
                restartMessage: restartMessage || undefined,
                program: program || undefined,
                args: args || undefined,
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
          <WinLabel>{t("gpo.services.serviceName")}</WinLabel>
          <WinInput value={serviceName} onChange={(e) => setServiceName(e.target.value)} placeholder="Computer Browser" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <WinLabel>{t("gpo.services.serviceStatus")}</WinLabel>
            <WinSelect value={serviceAction} onChange={(e) => setServiceAction(e.target.value as ServicePreference["serviceAction"])}>
              <option value="NOCHANGE">{t("gpo.services.actions.NOCHANGE")}</option>
              <option value="START">{t("gpo.services.actions.START")}</option>
              <option value="STOP">{t("gpo.services.actions.STOP")}</option>
              <option value="RESTART">{t("gpo.services.actions.RESTART")}</option>
              <option value="RESTART_IF_REQUIRED">{t("gpo.services.actions.RESTART_IF_REQUIRED")}</option>
            </WinSelect>
          </div>
          <div>
            <WinLabel>{t("gpo.services.startupType")}</WinLabel>
            <WinSelect value={startupType} onChange={(e) => setStartupType(e.target.value as ServicePreference["startupType"])}>
              <option value="NOCHANGE">{t("gpo.services.startup.NOCHANGE")}</option>
              <option value="AUTOMATIC">{t("gpo.services.startup.AUTOMATIC")}</option>
              <option value="BOOT">{t("gpo.services.startup.BOOT")}</option>
              <option value="DISABLED">{t("gpo.services.startup.DISABLED")}</option>
              <option value="MANUAL">{t("gpo.services.startup.MANUAL")}</option>
              <option value="SYSTEM">{t("gpo.services.startup.SYSTEM")}</option>
            </WinSelect>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <WinLabel>{t("gpo.services.account")}</WinLabel>
            <WinInput value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="LocalSystem" />
          </div>
          <div>
            <WinLabel>{t("gpo.services.timeout")}</WinLabel>
            <WinInput type="number" min={0} value={timeout} onChange={(e) => setTimeoutVal(Number(e.target.value) || 0)} />
          </div>
        </div>
        <WinCheckbox label={t("gpo.services.allowDesktopInteraction")} checked={interact} onChange={(e) => setInteract(e.target.checked)} />
        <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
          <WinLabel>{t("gpo.services.recovery")}</WinLabel>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <WinLabel>{t("gpo.services.firstFailure")}</WinLabel>
              <WinSelect value={firstFailure} onChange={(e) => setFirstFailure(e.target.value as ServicePreference["firstFailure"])}>
                {FAILURE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {t(`gpo.services.failures.${o}`)}
                  </option>
                ))}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.services.secondFailure")}</WinLabel>
              <WinSelect value={secondFailure} onChange={(e) => setSecondFailure(e.target.value as ServicePreference["secondFailure"])}>
                {FAILURE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {t(`gpo.services.failures.${o}`)}
                  </option>
                ))}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.services.otherFailures")}</WinLabel>
              <WinSelect value={thirdFailure} onChange={(e) => setThirdFailure(e.target.value as ServicePreference["thirdFailure"])}>
                {FAILURE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {t(`gpo.services.failures.${o}`)}
                  </option>
                ))}
              </WinSelect>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <WinLabel>{t("gpo.services.serviceRestartDelay")}</WinLabel>
            <WinInput type="number" min={0} value={restartServiceDelay} onChange={(e) => setRestartServiceDelay(Number(e.target.value) || 0)} />
          </div>
          <div>
            <WinLabel>{t("gpo.services.computerRestartDelay")}</WinLabel>
            <WinInput type="number" min={0} value={restartComputerDelay} onChange={(e) => setRestartComputerDelay(Number(e.target.value) || 0)} />
          </div>
        </div>
        <div>
          <WinLabel>{t("gpo.services.restartMessage")}</WinLabel>
          <WinInput value={restartMessage} onChange={(e) => setRestartMessage(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <WinLabel>{t("gpo.services.programOnFailure")}</WinLabel>
            <WinInput value={program} onChange={(e) => setProgram(e.target.value)} />
          </div>
          <div>
            <WinLabel>{t("gpo.services.arguments")}</WinLabel>
            <WinInput value={args} onChange={(e) => setArgs(e.target.value)} />
          </div>
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors real GPME's Einstellungen > Systemsteuerungseinstellungen > Dienste list view. */
export function ServicesPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [menu, setMenu] = useState<{ x: number; y: number; item?: ServicePreference }>();
  const [editing, setEditing] = useState<{ item?: ServicePreference } | null>(null);

  const query = useQuery({
    queryKey: ["gpp-services", gpo.guid],
    queryFn: () => api.get<ServicePreference[]>(`/api/gpo/${gpo.guid}/services`),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-services", gpo.guid] });

  const deleteMutation = useMutation({
    mutationFn: (uid: string) => api.delete(`/api/gpo/${gpo.guid}/services/${uid}`),
    onSuccess: () => {
      pushToast("success", t("gpo.services.deleted"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const items = query.data ?? [];

  function handleContextMenu(e: MouseEvent, item?: ServicePreference) {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, item });
  }

  const entries: ContextMenuEntry[] | undefined = menu && [
    { label: t("gpo.common.new"), children: [{ label: t("gpo.services.newItem"), onClick: () => setEditing({}) }] },
    ...(menu.item
      ? ([
          { separator: true },
          { label: t("gpo.common.properties"), onClick: () => setEditing({ item: menu.item }) },
          {
            label: t("gpo.common.delete"),
            danger: true,
            onClick: () => {
              if (confirm(t("gpo.services.confirmDelete", { name: menu.item!.serviceName }))) deleteMutation.mutate(menu.item!.uid);
            },
          },
        ] satisfies ContextMenuEntry[])
      : []),
  ];

  return (
    <div className="flex h-full flex-col" onContextMenu={(e) => handleContextMenu(e)}>
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.services.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.services.description")}</p>
      </div>
      <div className="flex-1 overflow-auto">
        {query.isLoading ? (
          <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-slate-400">{t("gpo.services.emptyHint")}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-600">
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.services.serviceName")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.services.startupType")}</th>
                <th className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.services.serviceStatus")}</th>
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
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{item.serviceName}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.services.startup.${item.startupType}`)}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{t(`gpo.services.actions.${item.serviceAction}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {menu && entries && <ContextMenu x={menu.x} y={menu.y} entries={entries} onClose={() => setMenu(undefined)} />}
      {editing && (
        <ServiceDialog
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
