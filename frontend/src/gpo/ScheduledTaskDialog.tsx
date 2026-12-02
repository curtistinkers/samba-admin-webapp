import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { GpoObject, ScheduledTaskPreference, TaskTrigger, TaskAction, TaskPrincipal, TaskSettings } from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox, WinTextarea } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";
import { TaskTriggerDialog } from "./TaskTriggerDialog";
import { TaskActionDialog } from "./TaskActionDialog";

const ACTION_OPTIONS = ["C", "R", "U", "D"] as const;

const ACCOUNT_LABELS: Record<TaskPrincipal["account"], string> = {
  SYSTEM: "SYSTEM",
  "LOCAL SERVICE": "LOCAL SERVICE",
  "NETWORK SERVICE": "NETWORK SERVICE",
  CURRENT_USER: "CURRENT_USER",
};

function useSaveTask(gpo: GpoObject, scope: "machine" | "user", uid: string | undefined, onSaved: () => void) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  return useMutation({
    mutationFn: (body: unknown) =>
      uid
        ? api.put(`/api/gpo/${gpo.guid}/scheduledtasks/${scope}/${uid}`, body)
        : api.post(`/api/gpo/${gpo.guid}/scheduledtasks/${scope}`, body),
    onSuccess: () => {
      pushToast("success", uid ? t("gpo.scheduledTasks.updated") : t("gpo.scheduledTasks.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
}

/** Mirrors the real multi-tab "Eigenschaften für [Aufgabenname]" dialog (mind. Windows 7 task format). */
export function ScheduledTaskDialog({
  gpo,
  scope,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  scope: "machine" | "user";
  item?: ScheduledTaskPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const triggerSummary = (trigger: TaskTrigger) => {
    if (trigger.type === "daily") return t("gpo.scheduledTasks.triggerSummary.daily", { interval: trigger.daysInterval });
    if (trigger.type === "weekly") return t("gpo.scheduledTasks.triggerSummary.weekly", { interval: trigger.weeksInterval });
    if (trigger.type === "sessionStateChange") return t("gpo.scheduledTasks.triggerSummary.sessionStateChange", { state: t(`gpo.taskTrigger.sessionEvents.${trigger.stateChange}`) });
    return t(`gpo.taskTrigger.types.${trigger.type}`);
  };
  const actionSummary = (action: TaskAction) => {
    if (action.type === "exec") return t("gpo.scheduledTasks.actionSummary.exec", { command: action.command });
    if (action.type === "sendEmail") return t("gpo.scheduledTasks.actionSummary.sendEmail", { recipient: action.to ?? "?" });
    return t("gpo.scheduledTasks.actionSummary.showMessage", { title: action.title });
  };
  const defaultsQuery = useQuery({
    queryKey: ["gpp-scheduledtasks-defaults"],
    queryFn: () => api.get<{ settings: TaskSettings; principal: TaskPrincipal }>(`/api/gpo/scheduledtasks-defaults`),
    enabled: !item,
  });

  const [tab, setTab] = useState("general");
  const [gpoAction, setGpoAction] = useState<ScheduledTaskPreference["action"]>(item?.action ?? "U");
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [immediate, setImmediate] = useState(item?.immediate ?? false);
  const [principal, setPrincipal] = useState<TaskPrincipal>(
    item?.principal ?? { account: scope === "machine" ? "SYSTEM" : "CURRENT_USER", runLevel: "LeastPrivilege" }
  );
  const [triggers, setTriggers] = useState<TaskTrigger[]>(item?.triggers ?? []);
  const [actions, setActions] = useState<TaskAction[]>(item?.actions ?? []);
  const [settings, setSettings] = useState<TaskSettings>(
    item?.settings ??
      defaultsQuery.data?.settings ?? {
        enabled: true,
        hidden: false,
        allowStartOnDemand: true,
        startWhenAvailable: false,
        runOnlyIfNetworkAvailable: false,
        disallowStartIfOnBatteries: true,
        stopIfGoingOnBatteries: true,
        allowHardTerminate: true,
        wakeToRun: false,
        runOnlyIfIdle: false,
        executionTimeLimitMinutes: 4320,
        priority: 7,
        multipleInstancesPolicy: "IgnoreNew",
      }
  );

  const [editingTrigger, setEditingTrigger] = useState<{ trigger?: TaskTrigger } | null>(null);
  const [editingAction, setEditingAction] = useState<{ action?: TaskAction } | null>(null);

  const saveMutation = useSaveTask(gpo, scope, item?.uid, onSaved);

  const valid = name.trim().length > 0 && actions.length > 0 && (immediate || triggers.length > 0);

  return (
    <>
      <WindowsDialog
        title={item ? t("gpo.scheduledTasks.editTitle", { name: item.name }) : t("gpo.scheduledTasks.newTitle")}
        onClose={onClose}
        maxWidthClassName="max-w-2xl"
        tabs={[
          { id: "general", label: t("gpo.scheduledTasks.tabs.general") },
          { id: "triggers", label: t("gpo.scheduledTasks.tabs.triggers") },
          { id: "actions", label: t("gpo.scheduledTasks.tabs.actions") },
          { id: "settings", label: t("gpo.scheduledTasks.tabs.settings") },
        ]}
        activeTab={tab}
        onTabChange={setTab}
        footer={
          <>
            <WindowsButton
              variant="primary"
              disabled={!valid || saveMutation.isPending}
              onClick={() =>
                saveMutation.mutate({
                  action: gpoAction,
                  scope,
                  name,
                  description: description || undefined,
                  immediate,
                  triggers,
                  actions,
                  principal,
                  settings,
                })
              }
            >
              {t("gpo.common.ok")}
            </WindowsButton>
            <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
          </>
        }
      >
        {tab === "general" && (
          <div className="space-y-3">
            <div>
              <WinLabel>{t("gpo.scheduledTasks.groupPolicyAction")}</WinLabel>
              <WinSelect value={gpoAction} onChange={(e) => setGpoAction(e.target.value as ScheduledTaskPreference["action"])}>
                {ACTION_OPTIONS.map((actionCode) => (
                  <option key={actionCode} value={actionCode}>
                    {t(`gpo.actions.${actionCode}`)}
                  </option>
                ))}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.common.name")}</WinLabel>
              <WinInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
            <div>
              <WinLabel>{t("gpo.common.description")}</WinLabel>
              <WinTextarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </div>
            <WinCheckbox
              label={t("gpo.scheduledTasks.immediate")}
              checked={immediate}
              onChange={(e) => setImmediate(e.target.checked)}
            />
            <fieldset className="rounded-sm border border-slate-300 p-3 dark:border-slate-600">
              <legend className="px-1 text-xs text-slate-600 dark:text-slate-400">{t("gpo.scheduledTasks.securityOptions")}</legend>
              <div className="space-y-2">
                <div>
                  <WinLabel>{t("gpo.scheduledTasks.runAs")}</WinLabel>
                  <WinSelect
                    value={principal.account}
                    onChange={(e) => setPrincipal({ ...principal, account: e.target.value as TaskPrincipal["account"] })}
                  >
                    {(Object.keys(ACCOUNT_LABELS) as TaskPrincipal["account"][]).map((acc) => (
                      <option key={acc} value={acc}>
                        {acc === "CURRENT_USER" ? t("gpo.scheduledTasks.currentUser") : ACCOUNT_LABELS[acc]}
                      </option>
                    ))}
                  </WinSelect>
                </div>
                <div>
                  <WinLabel>{t("gpo.scheduledTasks.runWithHighestPrivileges")}</WinLabel>
                  <WinSelect
                    value={principal.runLevel}
                    onChange={(e) => setPrincipal({ ...principal, runLevel: e.target.value as TaskPrincipal["runLevel"] })}
                  >
                    <option value="LeastPrivilege">{t("common.no")}</option>
                    <option value="HighestAvailable">{t("common.yes")}</option>
                  </WinSelect>
                </div>
              </div>
            </fieldset>
          </div>
        )}

        {tab === "triggers" && (
          <div className="space-y-3">
            {immediate ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t("gpo.scheduledTasks.immediateHint")}
              </p>
            ) : (
              <>
                {triggers.length === 0 ? (
                  <p className="text-sm text-slate-400">{t("gpo.scheduledTasks.noTriggers")}</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-300 dark:border-slate-600">
                        <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scheduledTasks.details")}</th>
                        <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.taskTrigger.enabled")}</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {triggers.map((trigger) => (
                        <tr key={trigger.uid} className="border-b border-slate-100 dark:border-slate-800">
                          <td
                            className="cursor-pointer px-2 py-1 text-slate-700 dark:text-slate-300"
                            onClick={() => setEditingTrigger({ trigger })}
                          >
                            {triggerSummary(trigger)}
                          </td>
                          <td className="px-2 py-1 text-slate-700 dark:text-slate-300">{trigger.enabled ? t("common.yes") : t("common.no")}</td>
                          <td className="px-2 py-1 text-right">
                            <button
                              type="button"
                              className="text-xs text-red-600 hover:underline"
                              onClick={() => setTriggers(triggers.filter((x) => x.uid !== trigger.uid))}
                            >
                              {t("gpo.common.remove")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <WindowsButton onClick={() => setEditingTrigger({})}>{t("gpo.common.new")}...</WindowsButton>
              </>
            )}
          </div>
        )}

        {tab === "actions" && (
          <div className="space-y-3">
            {actions.length === 0 ? (
              <p className="text-sm text-slate-400">{t("gpo.scheduledTasks.noActions")}</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-300 dark:border-slate-600">
                    <th className="px-2 py-1 text-left font-medium text-slate-600 dark:text-slate-300">{t("gpo.scheduledTasks.details")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {actions.map((a) => (
                    <tr key={a.uid} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="cursor-pointer px-2 py-1 text-slate-700 dark:text-slate-300" onClick={() => setEditingAction({ action: a })}>
                        {actionSummary(a)}
                      </td>
                      <td className="px-2 py-1 text-right">
                        <button
                          type="button"
                          className="text-xs text-red-600 hover:underline"
                          onClick={() => setActions(actions.filter((x) => x.uid !== a.uid))}
                        >
                          {t("gpo.common.remove")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <WindowsButton onClick={() => setEditingAction({})}>{t("gpo.common.new")}...</WindowsButton>
          </div>
        )}

        {tab === "settings" && (
          <div className="space-y-2">
            <WinCheckbox label={t("gpo.taskTrigger.enabled")} checked={settings.enabled} onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })} />
            <WinCheckbox label={t("gpo.scheduledTasks.hidden")} checked={settings.hidden} onChange={(e) => setSettings({ ...settings, hidden: e.target.checked })} />
            <WinCheckbox
              label={t("gpo.scheduledTasks.allowStartOnDemand")}
              checked={settings.allowStartOnDemand}
              onChange={(e) => setSettings({ ...settings, allowStartOnDemand: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.startWhenAvailable")}
              checked={settings.startWhenAvailable}
              onChange={(e) => setSettings({ ...settings, startWhenAvailable: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.runOnlyIfNetworkAvailable")}
              checked={settings.runOnlyIfNetworkAvailable}
              onChange={(e) => setSettings({ ...settings, runOnlyIfNetworkAvailable: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.runOnlyIfIdle")}
              checked={settings.runOnlyIfIdle}
              onChange={(e) => setSettings({ ...settings, runOnlyIfIdle: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.disallowStartOnBattery")}
              checked={settings.disallowStartIfOnBatteries}
              onChange={(e) => setSettings({ ...settings, disallowStartIfOnBatteries: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.stopOnBattery")}
              checked={settings.stopIfGoingOnBatteries}
              onChange={(e) => setSettings({ ...settings, stopIfGoingOnBatteries: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.wakeToRun")}
              checked={settings.wakeToRun}
              onChange={(e) => setSettings({ ...settings, wakeToRun: e.target.checked })}
            />
            <WinCheckbox
              label={t("gpo.scheduledTasks.allowHardTerminate")}
              checked={settings.allowHardTerminate}
              onChange={(e) => setSettings({ ...settings, allowHardTerminate: e.target.checked })}
            />
            <div>
              <WinLabel>{t("gpo.scheduledTasks.multipleInstancesPolicy")}</WinLabel>
              <WinSelect
                value={settings.multipleInstancesPolicy}
                onChange={(e) => setSettings({ ...settings, multipleInstancesPolicy: e.target.value as TaskSettings["multipleInstancesPolicy"] })}
              >
                <option value="Parallel">{t("gpo.scheduledTasks.instancePolicies.Parallel")}</option>
                <option value="Queue">{t("gpo.scheduledTasks.instancePolicies.Queue")}</option>
                <option value="IgnoreNew">{t("gpo.scheduledTasks.instancePolicies.IgnoreNew")}</option>
                <option value="StopExisting">{t("gpo.scheduledTasks.instancePolicies.StopExisting")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.scheduledTasks.executionTimeLimit")}</WinLabel>
              <WinInput
                type="number"
                min={0}
                value={settings.executionTimeLimitMinutes ?? 0}
                onChange={(e) => setSettings({ ...settings, executionTimeLimitMinutes: Number(e.target.value) || undefined })}
              />
            </div>
            <div>
              <WinLabel>{t("gpo.scheduledTasks.priority")}</WinLabel>
              <WinInput
                type="number"
                min={0}
                max={10}
                value={settings.priority}
                onChange={(e) => setSettings({ ...settings, priority: Number(e.target.value) })}
              />
            </div>
          </div>
        )}
      </WindowsDialog>

      {editingTrigger && (
        <TaskTriggerDialog
          trigger={editingTrigger.trigger}
          onClose={() => setEditingTrigger(null)}
          onSave={(t) => {
            setTriggers(editingTrigger.trigger ? triggers.map((x) => (x.uid === t.uid ? t : x)) : [...triggers, t]);
            setEditingTrigger(null);
          }}
        />
      )}

      {editingAction && (
        <TaskActionDialog
          action={editingAction.action}
          onClose={() => setEditingAction(null)}
          onSave={(a) => {
            setActions(editingAction.action ? actions.map((x) => (x.uid === a.uid ? a : x)) : [...actions, a]);
            setEditingAction(null);
          }}
        />
      )}
    </>
  );
}
