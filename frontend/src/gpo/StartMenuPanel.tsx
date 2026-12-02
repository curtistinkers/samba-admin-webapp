import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, StartMenuXpPreference, StartMenuVistaPreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WindowsButton, WinLabel, WinSelect, WinCheckbox, WinInput } from "../components/WindowsDialog";

const XP_FLAG_KEYS = [
  "largeMFUIcons", "autoCascade", "notifyNewApps", "enableDragDrop", "showHelp", "showNetPlaces",
  "showPrinters", "showRun", "scrollPrograms", "showSearch", "clearStartDocsList", "cShowLogoff",
  "cShowRun", "cEnableDragDrop", "cCascadeControlPanel", "cCascadeMyDocuments", "cCascadeMyPictures",
  "cCascadeNetworkConnections", "cCascadePrinters", "cScrollPrograms", "cPersonalized",
];

const VISTA_FLAG_KEYS = [
  "connectTo", "defaultPrograms", "enableContextMenu", "showFavorites", "showHelp", "highlightNew",
  "showNetPlaces", "openSubMenus", "showPrinters", "runCommand", "showSearch", "searchCommunications",
  "searchFavorites", "searchPrograms", "sortAllPrograms", "trackProgs", "useLargeIcons",
  "clearStartDocsList", "cShowAdminTools", "cShowFavorites", "cShowLogoff", "cShowRun",
  "cEnableDragDrop", "cCascadeControlPanel", "cCascadeMyDocuments", "cCascadeNetworkConnections",
  "cCascadeMyPictures", "cCascadePrinters", "cScrollPrograms", "cSmallIcons", "cPersonalized",
];

const SHOW_OPTIONS = [
  { value: "LINK", labelKey: "gpo.startMenu.link" },
  { value: "MENU", labelKey: "gpo.startMenu.menu" },
  { value: "0", labelKey: "gpo.startMenu.hide" },
];

const DEFAULT_XP: Omit<StartMenuXpPreference, "uid"> = {
  minMFU: 6,
  showControlPanel: "LINK",
  startMenuFavorites: "SHOW",
  showMyComputer: "LINK",
  showMyDocs: "LINK",
  showMyMusic: "LINK",
  showMyPics: "LINK",
  showNetConn: "MENU",
  showRecentDocs: "MENU",
  flags: Object.fromEntries(XP_FLAG_KEYS.map((key) => [key, true])),
};

const DEFAULT_VISTA: Omit<StartMenuVistaPreference, "uid"> = {
  minMFU: 6,
  showControlPanel: "LINK",
  showMyComputer: "LINK",
  showMyDocs: "LINK",
  showMyMusic: "LINK",
  showMyPics: "LINK",
  showGames: "LINK",
  personalFolders: "LINK",
  showRecentDocs: "MENU",
  searchFiles: "INDEX",
  systemAdmin: "ALL",
  flags: Object.fromEntries(VISTA_FLAG_KEYS.map((key) => [key, true])),
};

/** Mirrors real GPME's Einstellungen > Systemsteuerungseinstellungen > Startmenü properties pages (two independent singletons, XP and Vista+). */
export function StartMenuPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [tab, setTab] = useState<"xp" | "vista">("vista");

  const query = useQuery({
    queryKey: ["gpp-startmenu", gpo.guid],
    queryFn: () => api.get<{ xp?: StartMenuXpPreference; vista?: StartMenuVistaPreference }>(`/api/gpo/${gpo.guid}/startmenu`),
  });

  const [xpForm, setXpForm] = useState<Omit<StartMenuXpPreference, "uid">>(DEFAULT_XP);
  const [vistaForm, setVistaForm] = useState<Omit<StartMenuVistaPreference, "uid">>(DEFAULT_VISTA);

  useEffect(() => {
    if (query.data?.xp) {
      const { uid: _uid, ...rest } = query.data.xp;
      setXpForm(rest);
    }
    if (query.data?.vista) {
      const { uid: _uid, ...rest } = query.data.vista;
      setVistaForm(rest);
    }
  }, [query.data]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["gpp-startmenu", gpo.guid] });

  const saveXp = useMutation({
    mutationFn: () => api.put(`/api/gpo/${gpo.guid}/startmenu/xp`, xpForm),
    onSuccess: () => {
      pushToast("success", t("gpo.startMenu.savedXp"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
  const deleteXp = useMutation({
    mutationFn: () => api.delete(`/api/gpo/${gpo.guid}/startmenu/xp`),
    onSuccess: () => {
      pushToast("success", t("gpo.startMenu.removedXp"));
      setXpForm(DEFAULT_XP);
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
  const saveVista = useMutation({
    mutationFn: () => api.put(`/api/gpo/${gpo.guid}/startmenu/vista`, vistaForm),
    onSuccess: () => {
      pushToast("success", t("gpo.startMenu.savedVista"));
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });
  const deleteVista = useMutation({
    mutationFn: () => api.delete(`/api/gpo/${gpo.guid}/startmenu/vista`),
    onSuccess: () => {
      pushToast("success", t("gpo.startMenu.removedVista"));
      setVistaForm(DEFAULT_VISTA);
      invalidate();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  if (query.isLoading) {
    return <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>;
  }

  return (
    <div className="flex h-full flex-col overflow-auto">
      <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.startMenu.title")}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.startMenu.description")}</p>
      </div>

      <div className="flex gap-1 border-b border-slate-200 pt-2 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setTab("vista")}
          className={`rounded-t px-3 py-1 text-sm ${tab === "vista" ? "bg-slate-100 font-medium dark:bg-slate-800" : "text-slate-500"}`}
        >
          {t("gpo.startMenu.vistaTab")}
        </button>
        <button
          type="button"
          onClick={() => setTab("xp")}
          className={`rounded-t px-3 py-1 text-sm ${tab === "xp" ? "bg-slate-100 font-medium dark:bg-slate-800" : "text-slate-500"}`}
        >
          {t("gpo.startMenu.xpTab")}
        </button>
      </div>

      {tab === "vista" && (
        <div className="py-4">
          <div className="mb-3 flex justify-end gap-2">
            {query.data?.vista && (
              <WindowsButton onClick={() => deleteVista.mutate()} disabled={deleteVista.isPending}>
                {t("gpo.common.remove")}
              </WindowsButton>
            )}
            <WindowsButton variant="primary" onClick={() => saveVista.mutate()} disabled={saveVista.isPending}>
              {t("gpo.common.save")}
            </WindowsButton>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showControlPanel")}</WinLabel>
              <WinSelect value={vistaForm.showControlPanel} onChange={(e) => setVistaForm({ ...vistaForm, showControlPanel: e.target.value as StartMenuVistaPreference["showControlPanel"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyComputer")}</WinLabel>
              <WinSelect value={vistaForm.showMyComputer} onChange={(e) => setVistaForm({ ...vistaForm, showMyComputer: e.target.value as StartMenuVistaPreference["showMyComputer"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyDocs")}</WinLabel>
              <WinSelect value={vistaForm.showMyDocs} onChange={(e) => setVistaForm({ ...vistaForm, showMyDocs: e.target.value as StartMenuVistaPreference["showMyDocs"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyMusic")}</WinLabel>
              <WinSelect value={vistaForm.showMyMusic} onChange={(e) => setVistaForm({ ...vistaForm, showMyMusic: e.target.value as StartMenuVistaPreference["showMyMusic"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyPics")}</WinLabel>
              <WinSelect value={vistaForm.showMyPics} onChange={(e) => setVistaForm({ ...vistaForm, showMyPics: e.target.value as StartMenuVistaPreference["showMyPics"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showGames")}</WinLabel>
              <WinSelect value={vistaForm.showGames} onChange={(e) => setVistaForm({ ...vistaForm, showGames: e.target.value as StartMenuVistaPreference["showGames"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.personalFolders")}</WinLabel>
              <WinSelect value={vistaForm.personalFolders} onChange={(e) => setVistaForm({ ...vistaForm, personalFolders: e.target.value as StartMenuVistaPreference["personalFolders"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showRecentDocs")}</WinLabel>
              <WinSelect value={vistaForm.showRecentDocs} onChange={(e) => setVistaForm({ ...vistaForm, showRecentDocs: e.target.value as StartMenuVistaPreference["showRecentDocs"] })}>
                <option value="MENU">{t("gpo.startMenu.menu")}</option>
                <option value="1">{t("gpo.startMenu.show")}</option>
                <option value="0">{t("gpo.startMenu.hide")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.searchFiles")}</WinLabel>
              <WinSelect value={vistaForm.searchFiles} onChange={(e) => setVistaForm({ ...vistaForm, searchFiles: e.target.value as StartMenuVistaPreference["searchFiles"] })}>
                <option value="INDEX">{t("gpo.startMenu.indexedFilenames")}</option>
                <option value="NOINDEX">{t("gpo.startMenu.namesAndContents")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.systemAdmin")}</WinLabel>
              <WinSelect value={vistaForm.systemAdmin} onChange={(e) => setVistaForm({ ...vistaForm, systemAdmin: e.target.value as StartMenuVistaPreference["systemAdmin"] })}>
                <option value="ALL">{t("gpo.startMenu.showAll")}</option>
                <option value="NORMAL">{t("gpo.startMenu.normal")}</option>
                <option value="NONE">{t("gpo.startMenu.hide")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.minMFU")}</WinLabel>
              <WinInput type="number" value={vistaForm.minMFU} onChange={(e) => setVistaForm({ ...vistaForm, minMFU: Number(e.target.value) || 0 })} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-1">
            {VISTA_FLAG_KEYS.map((key) => (
              <WinCheckbox
                key={key}
                label={t(`gpo.startMenu.flags.${key}`)}
                checked={vistaForm.flags[key] ?? false}
                onChange={(e) => setVistaForm({ ...vistaForm, flags: { ...vistaForm.flags, [key]: e.target.checked } })}
              />
            ))}
          </div>
        </div>
      )}

      {tab === "xp" && (
        <div className="py-4">
          <div className="mb-3 flex justify-end gap-2">
            {query.data?.xp && (
              <WindowsButton onClick={() => deleteXp.mutate()} disabled={deleteXp.isPending}>
                {t("gpo.common.remove")}
              </WindowsButton>
            )}
            <WindowsButton variant="primary" onClick={() => saveXp.mutate()} disabled={saveXp.isPending}>
              {t("gpo.common.save")}
            </WindowsButton>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showControlPanel")}</WinLabel>
              <WinSelect value={xpForm.showControlPanel} onChange={(e) => setXpForm({ ...xpForm, showControlPanel: e.target.value as StartMenuXpPreference["showControlPanel"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.startMenuFavorites")}</WinLabel>
              <WinSelect value={xpForm.startMenuFavorites} onChange={(e) => setXpForm({ ...xpForm, startMenuFavorites: e.target.value as StartMenuXpPreference["startMenuFavorites"] })}>
                <option value="SHOW">{t("gpo.startMenu.show")}</option>
                <option value="HIDE">{t("gpo.startMenu.hide")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyComputer")}</WinLabel>
              <WinSelect value={xpForm.showMyComputer} onChange={(e) => setXpForm({ ...xpForm, showMyComputer: e.target.value as StartMenuXpPreference["showMyComputer"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyDocsXp")}</WinLabel>
              <WinSelect value={xpForm.showMyDocs} onChange={(e) => setXpForm({ ...xpForm, showMyDocs: e.target.value as StartMenuXpPreference["showMyDocs"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyMusicXp")}</WinLabel>
              <WinSelect value={xpForm.showMyMusic} onChange={(e) => setXpForm({ ...xpForm, showMyMusic: e.target.value as StartMenuXpPreference["showMyMusic"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showMyPicsXp")}</WinLabel>
              <WinSelect value={xpForm.showMyPics} onChange={(e) => setXpForm({ ...xpForm, showMyPics: e.target.value as StartMenuXpPreference["showMyPics"] })}>
                {SHOW_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showNetConn")}</WinLabel>
              <WinSelect value={xpForm.showNetConn} onChange={(e) => setXpForm({ ...xpForm, showNetConn: e.target.value as StartMenuXpPreference["showNetConn"] })}>
                <option value="MENU">{t("gpo.startMenu.menu")}</option>
                <option value="LINK">{t("gpo.startMenu.link")}</option>
                <option value="0">{t("gpo.startMenu.hide")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.showRecentDocsXp")}</WinLabel>
              <WinSelect value={xpForm.showRecentDocs} onChange={(e) => setXpForm({ ...xpForm, showRecentDocs: e.target.value as StartMenuXpPreference["showRecentDocs"] })}>
                <option value="MENU">{t("gpo.startMenu.menu")}</option>
                <option value="1">{t("gpo.startMenu.show")}</option>
                <option value="0">{t("gpo.startMenu.hide")}</option>
              </WinSelect>
            </div>
            <div>
              <WinLabel>{t("gpo.startMenu.labels.minMFU")}</WinLabel>
              <WinInput type="number" value={xpForm.minMFU} onChange={(e) => setXpForm({ ...xpForm, minMFU: Number(e.target.value) || 0 })} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-1">
            {XP_FLAG_KEYS.map((key) => (
              <WinCheckbox
                key={key}
                label={t(`gpo.startMenu.flags.${key}`)}
                checked={xpForm.flags[key] ?? false}
                onChange={(e) => setXpForm({ ...xpForm, flags: { ...xpForm.flags, [key]: e.target.checked } })}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
