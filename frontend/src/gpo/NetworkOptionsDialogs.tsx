import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import type { GpoObject, VpnConnectionPreference, DunConnectionPreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";

const ACTION_OPTIONS = ["C", "R", "U", "D"] as const;

function useSaveNetworkOptions(gpo: GpoObject, uid: string | undefined, onSaved: () => void) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  return useMutation({
    mutationFn: (body: unknown) =>
      uid ? api.put(`/api/gpo/${gpo.guid}/networkoptions/${uid}`, body) : api.post(`/api/gpo/${gpo.guid}/networkoptions`, body),
    onSuccess: () => {
      pushToast("success", uid ? t("gpo.networkOptions.updated") : t("gpo.networkOptions.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
}

/** Mirrors the real "Eigenschaften für VPN-Verbindung" dialog. */
export function VpnConnectionDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: VpnConnectionPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [action, setAction] = useState<VpnConnectionPreference["action"]>(item?.action ?? "U");
  const [allUsers, setAllUsers] = useState(item?.allUsers ?? false);
  const [name, setName] = useState(item?.name ?? "");
  const [ipAddress, setIpAddress] = useState(item?.ipAddress ?? "");
  const [useDNS, setUseDNS] = useState(item?.useDNS ?? false);
  const [trayIcon, setTrayIcon] = useState(item?.trayIcon ?? true);
  const [showProgress, setShowProgress] = useState(item?.showProgress ?? true);
  const [showPassword, setShowPassword] = useState(item?.showPassword ?? false);
  const [showDomain, setShowDomain] = useState(item?.showDomain ?? true);
  const [redialCount, setRedialCount] = useState(item?.redialCount ?? 0);
  const [reconnect, setReconnect] = useState(item?.reconnect ?? false);
  const [vpnStrategy, setVpnStrategy] = useState<VpnConnectionPreference["vpnStrategy"]>(item?.vpnStrategy ?? "VS_Automatic");
  const saveMutation = useSaveNetworkOptions(gpo, item?.uid, onSaved);

  const valid = name.trim().length > 0 && ipAddress.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.networkOptions.vpnEditTitle") : t("gpo.networkOptions.vpnNewTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() =>
              saveMutation.mutate({
                kind: "vpn",
                action,
                allUsers,
                name,
                ipAddress,
                useDNS,
                trayIcon,
                showProgress,
                showPassword,
                showDomain,
                redialCount,
                reconnect,
                customSettings: false,
                securePassword: false,
                secureData: false,
                useLogon: false,
                vpnStrategy,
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as VpnConnectionPreference["action"])}>
            {ACTION_OPTIONS.map((actionCode) => (
              <option key={actionCode} value={actionCode}>
                {t(`gpo.actions.${actionCode}`)}
              </option>
            ))}
          </WinSelect>
        </div>
        <WinCheckbox label={t("gpo.networkOptions.allUsers")} checked={allUsers} onChange={(e) => setAllUsers(e.target.checked)} />
        <div>
          <WinLabel>{t("gpo.common.name")}</WinLabel>
          <WinInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.networkOptions.hostOrIp")}</WinLabel>
          <WinInput value={ipAddress} onChange={(e) => setIpAddress(e.target.value)} placeholder="10.10.10.50" />
        </div>
        <div>
          <WinLabel>{t("gpo.networkOptions.vpnType")}</WinLabel>
          <WinSelect value={vpnStrategy} onChange={(e) => setVpnStrategy(e.target.value as VpnConnectionPreference["vpnStrategy"])}>
            <option value="VS_Automatic">{t("gpo.networkOptions.vpnTypes.automatic")}</option>
            <option value="VS_PptpOnly">{t("gpo.networkOptions.vpnTypes.pptp")}</option>
            <option value="VS_L2tpOnly">{t("gpo.networkOptions.vpnTypes.l2tp")}</option>
            <option value="VS_SstpOnly">{t("gpo.networkOptions.vpnTypes.sstp")}</option>
            <option value="VS_IkeV2Only">{t("gpo.networkOptions.vpnTypes.ikev2")}</option>
          </WinSelect>
        </div>
        <WinCheckbox label={t("gpo.networkOptions.useDnsName")} checked={useDNS} onChange={(e) => setUseDNS(e.target.checked)} />
        <WinCheckbox label={t("gpo.networkOptions.showTrayIcon")} checked={trayIcon} onChange={(e) => setTrayIcon(e.target.checked)} />
        <WinCheckbox label={t("gpo.networkOptions.showProgress")} checked={showProgress} onChange={(e) => setShowProgress(e.target.checked)} />
        <WinCheckbox label={t("gpo.networkOptions.showPassword")} checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
        <WinCheckbox label={t("gpo.networkOptions.showDomain")} checked={showDomain} onChange={(e) => setShowDomain(e.target.checked)} />
        <WinCheckbox label={t("gpo.networkOptions.reconnect")} checked={reconnect} onChange={(e) => setReconnect(e.target.checked)} />
        <div>
          <WinLabel>{t("gpo.networkOptions.redialCount")}</WinLabel>
          <WinInput type="number" min={0} value={redialCount} onChange={(e) => setRedialCount(Number(e.target.value) || 0)} />
        </div>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für DFÜ-Verbindung" dialog. */
export function DunConnectionDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: DunConnectionPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [action, setAction] = useState<DunConnectionPreference["action"]>(item?.action ?? "U");
  const [allUsers, setAllUsers] = useState(item?.allUsers ?? false);
  const [name, setName] = useState(item?.name ?? "");
  const [phoneNumber, setPhoneNumber] = useState(item?.phoneNumber ?? "");
  const saveMutation = useSaveNetworkOptions(gpo, item?.uid, onSaved);

  const valid = name.trim().length > 0 && phoneNumber.trim().length > 0;

  return (
    <WindowsDialog
      title={item ? t("gpo.networkOptions.dunEditTitle") : t("gpo.networkOptions.dunNewTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate({ kind: "dun", action, allUsers, name, phoneNumber })}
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
          <WinSelect value={action} onChange={(e) => setAction(e.target.value as DunConnectionPreference["action"])}>
            {ACTION_OPTIONS.map((actionCode) => (
              <option key={actionCode} value={actionCode}>
                {t(`gpo.actions.${actionCode}`)}
              </option>
            ))}
          </WinSelect>
        </div>
        <WinCheckbox label={t("gpo.networkOptions.allUsers")} checked={allUsers} onChange={(e) => setAllUsers(e.target.checked)} />
        <div>
          <WinLabel>{t("gpo.common.name")}</WinLabel>
          <WinInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.networkOptions.phoneNumber")}</WinLabel>
          <WinInput value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="1-555-1212" />
        </div>
      </div>
    </WindowsDialog>
  );
}
