import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TaskAction } from "@samba-admin/shared";
import { WindowsDialog, WindowsButton, WinInput, WinLabel, WinSelect, WinTextarea } from "../components/WindowsDialog";

function makeDefaultAction(type: TaskAction["type"]): TaskAction {
  const uid = crypto.randomUUID();
  if (type === "exec") return { uid, type, command: "" };
  if (type === "sendEmail") return { uid, type, server: "" };
  return { uid, type, title: "", body: "" };
}

/** Mirrors the real "Neue Aktion" dialog for a scheduled task. */
export function TaskActionDialog({
  action,
  onClose,
  onSave,
}: {
  action?: TaskAction;
  onClose: () => void;
  onSave: (a: TaskAction) => void;
}) {
  const { t } = useTranslation();
  const [a, setA] = useState<TaskAction>(action ?? makeDefaultAction("exec"));

  function changeType(type: TaskAction["type"]) {
    setA((prev) => ({ ...makeDefaultAction(type), uid: prev.uid }));
  }

  const valid = a.type === "exec" ? a.command.trim().length > 0 : a.type === "sendEmail" ? a.server.trim().length > 0 : a.title.trim().length > 0;

  return (
    <WindowsDialog
      title={t("gpo.taskAction.newTitle")}
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      footer={
        <>
          <WindowsButton variant="primary" disabled={!valid} onClick={() => onSave(a)}>
            {t("gpo.common.ok")}
          </WindowsButton>
          <WindowsButton onClick={onClose}>{t("common.cancel")}</WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("gpo.common.action")}</WinLabel>
          <WinSelect value={a.type} onChange={(e) => changeType(e.target.value as TaskAction["type"])}>
            {(["exec", "sendEmail", "showMessage"] as const).map((type) => (
              <option key={type} value={type}>
                {t(`gpo.taskAction.types.${type}`)}
              </option>
            ))}
          </WinSelect>
        </div>

        {a.type === "exec" && (
          <>
            <div>
              <WinLabel>{t("gpo.taskAction.programScript")}</WinLabel>
              <WinInput value={a.command} onChange={(e) => setA({ ...a, command: e.target.value })} placeholder="C:\Windows\System32\cmd.exe" autoFocus />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.arguments")}</WinLabel>
              <WinInput value={a.arguments ?? ""} onChange={(e) => setA({ ...a, arguments: e.target.value || undefined })} />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.startIn")}</WinLabel>
              <WinInput value={a.workingDirectory ?? ""} onChange={(e) => setA({ ...a, workingDirectory: e.target.value || undefined })} />
            </div>
          </>
        )}

        {a.type === "sendEmail" && (
          <>
            <div>
              <WinLabel>{t("gpo.taskAction.from")}</WinLabel>
              <WinInput value={a.from ?? ""} onChange={(e) => setA({ ...a, from: e.target.value || undefined })} />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.to")}</WinLabel>
              <WinInput value={a.to ?? ""} onChange={(e) => setA({ ...a, to: e.target.value || undefined })} />
            </div>
            <div>
              <WinLabel>Cc:</WinLabel>
              <WinInput value={a.cc ?? ""} onChange={(e) => setA({ ...a, cc: e.target.value || undefined })} />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.subject")}</WinLabel>
              <WinInput value={a.subject ?? ""} onChange={(e) => setA({ ...a, subject: e.target.value || undefined })} />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.body")}</WinLabel>
              <WinTextarea value={a.body ?? ""} onChange={(e) => setA({ ...a, body: e.target.value || undefined })} rows={3} />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.smtpServer")}</WinLabel>
              <WinInput value={a.server} onChange={(e) => setA({ ...a, server: e.target.value })} />
            </div>
          </>
        )}

        {a.type === "showMessage" && (
          <>
            <div>
              <WinLabel>{t("gpo.taskAction.title")}</WinLabel>
              <WinInput value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} autoFocus />
            </div>
            <div>
              <WinLabel>{t("gpo.taskAction.message")}</WinLabel>
              <WinTextarea value={a.body} onChange={(e) => setA({ ...a, body: e.target.value })} rows={3} />
            </div>
          </>
        )}
      </div>
    </WindowsDialog>
  );
}
