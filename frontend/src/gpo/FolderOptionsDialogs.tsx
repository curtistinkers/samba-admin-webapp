import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import type {
  GpoObject,
  GlobalFolderOptionsXpPreference,
  GlobalFolderOptionsVistaPreference,
  OpenWithPreference,
  FileTypePreference,
} from "@samba-admin/shared";
import { api } from "../api/client";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinCheckbox } from "../components/WindowsDialog";
import { useToastStore } from "../state/toastStore";

function useSaveFolderOptions(gpo: GpoObject, uid: string | undefined, onSaved: () => void) {
  const { t } = useTranslation();
  const pushToast = useToastStore((s) => s.push);
  return useMutation({
    mutationFn: (body: unknown) =>
      uid ? api.put(`/api/gpo/${gpo.guid}/folderoptions/${uid}`, body) : api.post(`/api/gpo/${gpo.guid}/folderoptions`, body),
    onSuccess: () => {
      pushToast("success", uid ? t("gpo.folderOptions.updated") : t("gpo.folderOptions.created"));
      onSaved();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
}

/** Mirrors the real "Eigenschaften für Ordneroptionen (Windows XP)" dialog. */
export function GlobalFolderOptionsXpDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: GlobalFolderOptionsXpPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [p, setP] = useState({
    noNetCrawling: item?.noNetCrawling ?? false,
    folderContentsInfoTip: item?.folderContentsInfoTip ?? true,
    friendlyTree: item?.friendlyTree ?? true,
    fullPathAddress: item?.fullPathAddress ?? true,
    fullPath: item?.fullPath ?? false,
    disableThumbnailCache: item?.disableThumbnailCache ?? false,
    hidden: item?.hidden ?? ("SHOWALL" as const),
    hideFileExt: item?.hideFileExt ?? true,
    separateProcess: item?.separateProcess ?? false,
    showSuperHidden: item?.showSuperHidden ?? false,
    classicViewState: item?.classicViewState ?? false,
    persistBrowsers: item?.persistBrowsers ?? false,
    showControlPanel: item?.showControlPanel ?? true,
    showCompColor: item?.showCompColor ?? true,
    showInfoTip: item?.showInfoTip ?? true,
    webViewBarricade: item?.webViewBarricade ?? false,
    forceGuest: item?.forceGuest ?? false,
  });
  const saveMutation = useSaveFolderOptions(gpo, item?.uid, onSaved);
  type P = typeof p;
  const cb = <K extends keyof P>(key: K) => (
    <WinCheckbox label={t(`gpo.folderOptions.labels.${String(key)}`)} checked={p[key] as boolean} onChange={(e) => setP({ ...p, [key]: e.target.checked })} />
  );

  return (
    <WindowsDialog
      title={t("gpo.folderOptions.xpTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton variant="primary" disabled={saveMutation.isPending} onClick={() => saveMutation.mutate({ kind: "globalXp", action: "U", ...p })}>
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {cb("noNetCrawling")}
        {cb("folderContentsInfoTip")}
        {cb("friendlyTree")}
        {cb("fullPathAddress")}
        {cb("fullPath")}
        {cb("disableThumbnailCache")}
        {cb("hideFileExt")}
        {cb("separateProcess")}
        {cb("showSuperHidden")}
        {cb("classicViewState")}
        {cb("persistBrowsers")}
        {cb("showControlPanel")}
        {cb("showCompColor")}
        {cb("showInfoTip")}
        {cb("webViewBarricade")}
        {cb("forceGuest")}
      </div>
      <div className="mt-3">
        <WinLabel>{t("gpo.folderOptions.hiddenFiles")}</WinLabel>
        <WinSelect value={p.hidden} onChange={(e) => setP({ ...p, hidden: e.target.value as P["hidden"] })}>
          <option value="SHOWALL">{t("gpo.folderOptions.showAll")}</option>
          <option value="HIDE">{t("gpo.folderOptions.hide")}</option>
        </WinSelect>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für Ordneroptionen (Windows Vista)" dialog. */
export function GlobalFolderOptionsVistaDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: GlobalFolderOptionsVistaPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [p, setP] = useState({
    alwaysShowIcons: item?.alwaysShowIcons ?? false,
    alwaysShowMenus: item?.alwaysShowMenus ?? false,
    displayIconThumb: item?.displayIconThumb ?? true,
    displayFileSize: item?.displayFileSize ?? true,
    displaySimpleFolders: item?.displaySimpleFolders ?? true,
    fullPath: item?.fullPath ?? false,
    hidden: item?.hidden ?? ("SHOWALL" as const),
    hideFileExt: item?.hideFileExt ?? true,
    showSuperHidden: item?.showSuperHidden ?? false,
    separateProcess: item?.separateProcess ?? false,
    classicViewState: item?.classicViewState ?? false,
    persistBrowsers: item?.persistBrowsers ?? false,
    showDriveLetter: item?.showDriveLetter ?? true,
    showCompColor: item?.showCompColor ?? true,
    showInfoTip: item?.showInfoTip ?? true,
    showPreviewHandlers: item?.showPreviewHandlers ?? true,
    useCheckBoxes: item?.useCheckBoxes ?? false,
    useSharingWizard: item?.useSharingWizard ?? true,
    listViewTyping: item?.listViewTyping ?? ("SELECT" as const),
  });
  const saveMutation = useSaveFolderOptions(gpo, item?.uid, onSaved);
  type P = typeof p;
  const cb = <K extends keyof P>(key: K) => (
    <WinCheckbox label={t(`gpo.folderOptions.labels.${String(key)}`)} checked={p[key] as boolean} onChange={(e) => setP({ ...p, [key]: e.target.checked })} />
  );

  return (
    <WindowsDialog
      title={t("gpo.folderOptions.vistaTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate({ kind: "globalVista", action: "U", ...p })}
          >
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {cb("alwaysShowIcons")}
        {cb("alwaysShowMenus")}
        {cb("displayIconThumb")}
        {cb("displayFileSize")}
        {cb("displaySimpleFolders")}
        {cb("fullPath")}
        {cb("hideFileExt")}
        {cb("showSuperHidden")}
        {cb("separateProcess")}
        {cb("classicViewState")}
        {cb("persistBrowsers")}
        {cb("showDriveLetter")}
        {cb("showCompColor")}
        {cb("showInfoTip")}
        {cb("showPreviewHandlers")}
        {cb("useCheckBoxes")}
        {cb("useSharingWizard")}
      </div>
      <div className="mt-3">
        <WinLabel>{t("gpo.folderOptions.hiddenFiles")}</WinLabel>
        <WinSelect value={p.hidden} onChange={(e) => setP({ ...p, hidden: e.target.value as P["hidden"] })}>
          <option value="SHOWALL">{t("gpo.folderOptions.showAll")}</option>
          <option value="HIDE">{t("gpo.folderOptions.hide")}</option>
        </WinSelect>
      </div>
      <div className="mt-3">
        <WinLabel>{t("gpo.folderOptions.selectItem")}</WinLabel>
        <WinSelect value={p.listViewTyping} onChange={(e) => setP({ ...p, listViewTyping: e.target.value as P["listViewTyping"] })}>
          <option value="SELECT">{t("gpo.folderOptions.autoSelect")}</option>
          <option value="TYPE">{t("gpo.folderOptions.typeToSearch")}</option>
        </WinSelect>
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für Öffnen mit" dialog. */
export function OpenWithDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: OpenWithPreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [fileExtension, setFileExtension] = useState(item?.fileExtension ?? "");
  const [applicationPath, setApplicationPath] = useState(item?.applicationPath ?? "");
  const [isDefault, setIsDefault] = useState(item?.default ?? true);
  const saveMutation = useSaveFolderOptions(gpo, item?.uid, onSaved);
  const valid = fileExtension.trim().length > 0 && applicationPath.trim().length > 0;

  return (
    <WindowsDialog
      title={t("gpo.folderOptions.openWithTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate({ kind: "openWith", action: "U", fileExtension, applicationPath, default: isDefault })}
          >
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.folderOptions.fileExtension")}</WinLabel>
          <WinInput value={fileExtension} onChange={(e) => setFileExtension(e.target.value)} placeholder="salt" autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.folderOptions.applicationPath")}</WinLabel>
          <WinInput value={applicationPath} onChange={(e) => setApplicationPath(e.target.value)} placeholder="notepad.exe" />
        </div>
        <WinCheckbox label={t("gpo.folderOptions.setDefaultProgram")} checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
      </div>
    </WindowsDialog>
  );
}

/** Mirrors the real "Eigenschaften für Dateizuordnung" dialog. */
export function FileTypeDialog({
  gpo,
  item,
  onClose,
  onSaved,
}: {
  gpo: GpoObject;
  item?: FileTypePreference;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [fileExt, setFileExt] = useState(item?.fileExt ?? "");
  const [application, setApplication] = useState(item?.application ?? "");
  const [appProgID, setAppProgID] = useState(item?.appProgID ?? "");
  const [configActions, setConfigActions] = useState(item?.configActions ?? false);
  const saveMutation = useSaveFolderOptions(gpo, item?.uid, onSaved);
  const valid = fileExt.trim().length > 0 && appProgID.trim().length > 0;

  return (
    <WindowsDialog
      title={t("gpo.folderOptions.fileTypeTitle")}
      onClose={onClose}
      footer={
        <>
          <WindowsButton
            variant="primary"
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate({ kind: "fileType", action: "U", fileExt, application, appProgID, configActions })}
          >
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.folderOptions.fileExtension")}</WinLabel>
          <WinInput value={fileExt} onChange={(e) => setFileExt(e.target.value)} placeholder="salt" autoFocus />
        </div>
        <div>
          <WinLabel>{t("gpo.folderOptions.applicationName")}</WinLabel>
          <WinInput value={application} onChange={(e) => setApplication(e.target.value)} placeholder="ActiveMovie Control Object" />
        </div>
        <div>
          <WinLabel>{t("gpo.folderOptions.programId")}</WinLabel>
          <WinInput value={appProgID} onChange={(e) => setAppProgID(e.target.value)} placeholder="AMOVIE.ActiveMovie Control" />
        </div>
        <WinCheckbox
          label={t("gpo.folderOptions.configureActions")}
          checked={configActions}
          onChange={(e) => setConfigActions(e.target.checked)}
        />
      </div>
    </WindowsDialog>
  );
}
