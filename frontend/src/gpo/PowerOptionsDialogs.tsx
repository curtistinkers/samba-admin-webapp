import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import type {
  GpoObject,
  GlobalPowerOptionsXpPreference,
  PowerSchemeXpPreference,
  PowerPlanV2Preference,
} from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";

const ACTION_OPTIONS = ["C", "R", "U", "D"] as const;

const XP_ACTION_OPTIONS: GlobalPowerOptionsXpPreference["closeLid"][] = ["NONE", "STAND_BY", "HIBERNATE", "SHUT_DOWN"];

const V2_ACTION_OPTIONS: PowerPlanV2Preference["lidCloseAc"][] = ["DO_NOTHING", "SLEEP", "HIBERNATE", "SHUT_DOWN"];

function useSavePowerOptions(gpo: GpoObject, uid: string | undefined, onSaved: () => void) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  return useMutation({
    mutationFn: (body: unknown) =>
      uid ? api.put(`/api/gpo/${gpo.guid}/poweroptions/${uid}`, body) : api.post(`/api/gpo/${gpo.guid}/poweroptions`, body),
    onSuccess: () => {
      pushToast("success", uid ? t("gpo.powerOptions.updated") : t("gpo.powerOptions.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
}

/** Mirrors the real "Eigenschaften für Energieschema (Windows XP)" dialog. */
export function GlobalPowerOptionsXpDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: GlobalPowerOptionsXpPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [showIcon, setShowIcon] = useState(item?.showIcon ?? true);
  const [promptPassword, setPromptPassword] = useState(item?.promptPassword ?? true);
  const [enableHibernation, setEnableHibernation] = useState(item?.enableHibernation ?? true);
  const [closeLid, setCloseLid] = useState(item?.closeLid ?? "NONE");
  const [pressPowerBtn, setPressPowerBtn] = useState(item?.pressPowerBtn ?? "NONE");
  const [pressSleepBtn, setPressSleepBtn] = useState(item?.pressSleepBtn ?? "NONE");
  const saveMutation = useSavePowerOptions(gpo, item?.uid, onSaved);

  return (
    <WindowsDialog
      title={t("gpo.powerOptions.globalXpTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                kind: "globalXp",
                action: "U",
                showIcon,
                promptPassword,
                enableHibernation,
                closeLid,
                pressPowerBtn,
                pressSleepBtn,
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
        <WinCheckbox label={t("gpo.powerOptions.showIcon")} checked={showIcon} onChange={(e) => setShowIcon(e.target.checked)} />
        <WinCheckbox
          label={t("gpo.powerOptions.requireWakePassword")}
          checked={promptPassword}
          onChange={(e) => setPromptPassword(e.target.checked)}
        />
        <WinCheckbox
          label={t("gpo.powerOptions.enableHibernation")}
          checked={enableHibernation}
          onChange={(e) => setEnableHibernation(e.target.checked)}
        />
        <div>
          <WinLabel>{t("gpo.powerOptions.closeLid")}</WinLabel>
          <WinSelect value={closeLid} onChange={(e) => setCloseLid(e.target.value as typeof closeLid)}>
            {XP_ACTION_OPTIONS.map((optionValue) => (
              <option key={optionValue} value={optionValue}>
                {t(`gpo.powerOptions.xpActions.${optionValue}`)}
              </option>
            ))}
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.powerOptions.pressPowerButton")}</WinLabel>
          <WinSelect value={pressPowerBtn} onChange={(e) => setPressPowerBtn(e.target.value as typeof pressPowerBtn)}>
            {XP_ACTION_OPTIONS.map((optionValue) => (
              <option key={optionValue} value={optionValue}>
                {t(`gpo.powerOptions.xpActions.${optionValue}`)}
              </option>
            ))}
          </WinSelect>
        </div>
        <div>
          <WinLabel>{t("gpo.powerOptions.pressSleepButton")}</WinLabel>
          <WinSelect value={pressSleepBtn} onChange={(e) => setPressSleepBtn(e.target.value as typeof pressSleepBtn)}>
            {XP_ACTION_OPTIONS.map((optionValue) => (
              <option key={optionValue} value={optionValue}>
                {t(`gpo.powerOptions.xpActions.${optionValue}`)}
              </option>
            ))}
          </WinSelect>
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für Energieschema" (Windows XP named scheme) dialog. */
export function PowerSchemeXpDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: PowerSchemeXpPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [action, setAction] = useState<PowerSchemeXpPreference["action"]>(item?.action ?? "U");
  const [name, setName] = useState(item?.name ?? "");
  const [isDefault, setIsDefault] = useState(item?.default ?? false);
  const [monitorAc, setMonitorAc] = useState(item?.monitorAc ?? 20);
  const [monitorDc, setMonitorDc] = useState(item?.monitorDc ?? 5);
  const [hardDiskAc, setHardDiskAc] = useState(item?.hardDiskAc ?? 0);
  const [hardDiskDc, setHardDiskDc] = useState(item?.hardDiskDc ?? 10);
  const [standbyAc, setStandbyAc] = useState(item?.standbyAc ?? 0);
  const [standbyDc, setStandbyDc] = useState(item?.standbyDc ?? 5);
  const [hibernateAc, setHibernateAc] = useState(item?.hibernateAc ?? 0);
  const [hibernateDc, setHibernateDc] = useState(item?.hibernateDc ?? 20);
  const saveMutation = useSavePowerOptions(gpo, item?.uid, onSaved);

  const valid = name.trim().length > 0;

  const row = (label: string, ac: number, setAc: (n: number) => void, dc: number, setDc: (n: number) => void) => (
    <div className="grid grid-cols-3 items-center gap-2">
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
      <WinInput type="number" min={0} value={ac} onChange={(e) => setAc(Number(e.target.value) || 0)} />
      <WinInput type="number" min={0} value={dc} onChange={(e) => setDc(Number(e.target.value) || 0)} />
    </div>
  );

  return (
    <WindowsDialog
      title={item ? t("gpo.powerOptions.schemeEditTitle") : t("gpo.powerOptions.schemeNewTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                kind: "schemeXp",
                action,
                name,
                default: isDefault,
                monitorAc,
                monitorDc,
                hardDiskAc,
                hardDiskDc,
                standbyAc,
                standbyDc,
                hibernateAc,
                hibernateDc,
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as PowerSchemeXpPreference["action"])}>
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
        <WinCheckbox label={t("gpo.powerOptions.setDefaultScheme")} checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
        <div className="grid grid-cols-3 gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{t("gpo.powerOptions.timeToMinutes")}</span>
          <span>{t("gpo.powerOptions.acPower")}</span>
          <span>{t("gpo.powerOptions.batteryPower")}</span>
        </div>
        {row(t("gpo.powerOptions.turnOffMonitor"), monitorAc, setMonitorAc, monitorDc, setMonitorDc)}
        {row(t("gpo.powerOptions.turnOffHardDisk"), hardDiskAc, setHardDiskAc, hardDiskDc, setHardDiskDc)}
        {row(t("gpo.powerOptions.sleep"), standbyAc, setStandbyAc, standbyDc, setStandbyDc)}
        {row(t("gpo.powerOptions.hibernate"), hibernateAc, setHibernateAc, hibernateDc, setHibernateDc)}
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für Energieplan" (mind. Windows Vista) dialog. */
export function PowerPlanV2Dialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: PowerPlanV2Preference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [action, setAction] = useState<PowerPlanV2Preference["action"]>(item?.action ?? "U");
  const [name, setName] = useState(item?.name ?? "");
  const [isDefault, setIsDefault] = useState(item?.default ?? false);
  const [p, setP] = useState({
    requireWakePwdAc: item?.requireWakePwdAc ?? true,
    requireWakePwdDc: item?.requireWakePwdDc ?? true,
    turnOffHdAc: item?.turnOffHdAc ?? 20,
    turnOffHdDc: item?.turnOffHdDc ?? 10,
    sleepAfterAc: item?.sleepAfterAc ?? 30,
    sleepAfterDc: item?.sleepAfterDc ?? 15,
    allowHybridSleepAc: item?.allowHybridSleepAc ?? true,
    allowHybridSleepDc: item?.allowHybridSleepDc ?? false,
    hibernateAc: item?.hibernateAc ?? 180,
    hibernateDc: item?.hibernateDc ?? 60,
    lidCloseAc: item?.lidCloseAc ?? "SLEEP",
    lidCloseDc: item?.lidCloseDc ?? "SLEEP",
    pbActionAc: item?.pbActionAc ?? "SHUT_DOWN",
    pbActionDc: item?.pbActionDc ?? "SHUT_DOWN",
    strtMenuActionAc: item?.strtMenuActionAc ?? "DO_NOTHING",
    strtMenuActionDc: item?.strtMenuActionDc ?? "DO_NOTHING",
    linkPwrMgmtAc: item?.linkPwrMgmtAc ?? true,
    linkPwrMgmtDc: item?.linkPwrMgmtDc ?? true,
    procStateMinAc: item?.procStateMinAc ?? 5,
    procStateMinDc: item?.procStateMinDc ?? 5,
    procStateMaxAc: item?.procStateMaxAc ?? 100,
    procStateMaxDc: item?.procStateMaxDc ?? 100,
    displayOffAc: item?.displayOffAc ?? 10,
    displayOffDc: item?.displayOffDc ?? 5,
    adaptiveAc: item?.adaptiveAc ?? true,
    adaptiveDc: item?.adaptiveDc ?? true,
    critBatActionAc: item?.critBatActionAc ?? "DO_NOTHING",
    critBatActionDc: item?.critBatActionDc ?? "HIBERNATE",
    lowBatteryLvlAc: item?.lowBatteryLvlAc ?? 10,
    lowBatteryLvlDc: item?.lowBatteryLvlDc ?? 10,
    critBatteryLvlAc: item?.critBatteryLvlAc ?? 5,
    critBatteryLvlDc: item?.critBatteryLvlDc ?? 5,
    lowBatteryNotAc: item?.lowBatteryNotAc ?? false,
    lowBatteryNotDc: item?.lowBatteryNotDc ?? true,
    lowBatteryActionAc: item?.lowBatteryActionAc ?? "DO_NOTHING",
    lowBatteryActionDc: item?.lowBatteryActionDc ?? "DO_NOTHING",
  });
  const saveMutation = useSavePowerOptions(gpo, item?.uid, onSaved);

  const valid = name.trim().length > 0;
  type P = typeof p;

  const minutesRow = <K extends keyof P>(label: string, acKey: K, dcKey: K) => (
    <div className="grid grid-cols-3 items-center gap-2">
      <span className="text-sm text-slate-700 dark:text-slate-300">{t("gpo.powerOptions.minutesRow", { label })}</span>
      <WinInput type="number" min={0} value={p[acKey] as number} onChange={(e) => setP({ ...p, [acKey]: Number(e.target.value) || 0 })} />
      <WinInput type="number" min={0} value={p[dcKey] as number} onChange={(e) => setP({ ...p, [dcKey]: Number(e.target.value) || 0 })} />
    </div>
  );

  const percentRow = <K extends keyof P>(label: string, acKey: K, dcKey: K) => (
    <div className="grid grid-cols-3 items-center gap-2">
      <span className="text-sm text-slate-700 dark:text-slate-300">{label} (%)</span>
      <WinInput
        type="number"
        min={0}
        max={100}
        value={p[acKey] as number}
        onChange={(e) => setP({ ...p, [acKey]: Number(e.target.value) || 0 })}
      />
      <WinInput
        type="number"
        min={0}
        max={100}
        value={p[dcKey] as number}
        onChange={(e) => setP({ ...p, [dcKey]: Number(e.target.value) || 0 })}
      />
    </div>
  );

  const boolRow = <K extends keyof P>(label: string, acKey: K, dcKey: K) => (
    <div className="grid grid-cols-3 items-center gap-2">
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
      <input
        type="checkbox"
        checked={p[acKey] as boolean}
        onChange={(e) => setP({ ...p, [acKey]: e.target.checked })}
        className="h-4 w-4"
      />
      <input
        type="checkbox"
        checked={p[dcKey] as boolean}
        onChange={(e) => setP({ ...p, [dcKey]: e.target.checked })}
        className="h-4 w-4"
      />
    </div>
  );

  const actionRow = <K extends keyof P>(label: string, acKey: K, dcKey: K) => (
    <div className="grid grid-cols-3 items-center gap-2">
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
      <WinSelect value={p[acKey] as string} onChange={(e) => setP({ ...p, [acKey]: e.target.value })}>
        {V2_ACTION_OPTIONS.map((optionValue) => (
          <option key={optionValue} value={optionValue}>
            {t(`gpo.powerOptions.v2Actions.${optionValue}`)}
          </option>
        ))}
      </WinSelect>
      <WinSelect value={p[dcKey] as string} onChange={(e) => setP({ ...p, [dcKey]: e.target.value })}>
        {V2_ACTION_OPTIONS.map((optionValue) => (
          <option key={optionValue} value={optionValue}>
            {t(`gpo.powerOptions.v2Actions.${optionValue}`)}
          </option>
        ))}
      </WinSelect>
    </div>
  );

  return (
    <WindowsDialog
      title={item ? t("gpo.powerOptions.planEditTitle") : t("gpo.powerOptions.planNewTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-2xl"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                kind: "planV2",
                action,
                name,
                nameGuid: item?.nameGuid ?? `{${crypto.randomUUID().toUpperCase()}}`,
                default: isDefault,
                ...p,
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as PowerPlanV2Preference["action"])}>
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
        <WinCheckbox label={t("gpo.powerOptions.setDefaultPlan")} checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />

        <div className="grid grid-cols-3 gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span />
          <span>{t("gpo.powerOptions.acPower")}</span>
          <span>{t("gpo.powerOptions.batteryPower")}</span>
        </div>

        {minutesRow(t("gpo.powerOptions.displayOff"), "displayOffAc", "displayOffDc")}
        {minutesRow(t("gpo.powerOptions.sleepAfter"), "sleepAfterAc", "sleepAfterDc")}
        {minutesRow(t("gpo.powerOptions.turnOffHardDisk"), "turnOffHdAc", "turnOffHdDc")}
        {minutesRow(t("gpo.powerOptions.hibernateAfter"), "hibernateAc", "hibernateDc")}
        {boolRow(t("gpo.powerOptions.allowHybridSleep"), "allowHybridSleepAc", "allowHybridSleepDc")}
        {boolRow(t("gpo.powerOptions.requireWakePassword"), "requireWakePwdAc", "requireWakePwdDc")}
        {actionRow(t("gpo.powerOptions.closeLid"), "lidCloseAc", "lidCloseDc")}
        {actionRow(t("gpo.powerOptions.pressPowerButton"), "pbActionAc", "pbActionDc")}
        {actionRow(t("gpo.powerOptions.pressSleepButton"), "strtMenuActionAc", "strtMenuActionDc")}
        {boolRow(t("gpo.powerOptions.linkPowerManagement"), "linkPwrMgmtAc", "linkPwrMgmtDc")}
        {percentRow(t("gpo.powerOptions.minimumProcessorState"), "procStateMinAc", "procStateMinDc")}
        {percentRow(t("gpo.powerOptions.maximumProcessorState"), "procStateMaxAc", "procStateMaxDc")}
        {boolRow(t("gpo.powerOptions.adaptiveDisplay"), "adaptiveAc", "adaptiveDc")}
        {actionRow(t("gpo.powerOptions.criticalBattery"), "critBatActionAc", "critBatActionDc")}
        {percentRow(t("gpo.powerOptions.lowBatteryThreshold"), "lowBatteryLvlAc", "lowBatteryLvlDc")}
        {percentRow(t("gpo.powerOptions.criticalBatteryThreshold"), "critBatteryLvlAc", "critBatteryLvlDc")}
        {boolRow(t("gpo.powerOptions.lowBatteryNotification"), "lowBatteryNotAc", "lowBatteryNotDc")}
        {actionRow(t("gpo.powerOptions.lowBatteryAction"), "lowBatteryActionAc", "lowBatteryActionDc")}
      </div>
    </WindowsDialog>
  );
}
