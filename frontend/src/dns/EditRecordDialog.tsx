import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { DnsRecord, DnsRecordType } from "@samba-admin/shared";
import { WindowsDialog, WindowsButton, WinLabel } from "../components/WindowsDialog";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { buildFieldsPayload, isRecordFieldStateValid, parseFieldsFromData } from "./dnsRecordFields";
import { RecordFieldsInputs } from "./RecordFieldsInputs";

const TYPE_TITLE_KEYS: Record<DnsRecordType, string> = {
  A: "dns.editA",
  AAAA: "dns.editAAAA",
  CNAME: "dns.editCNAME",
  MX: "dns.editMX",
  NS: "dns.editNS",
  PTR: "dns.editPTR",
  SRV: "dns.editSRV",
  TXT: "dns.editTXT",
  SOA: "dns.editSOA",
};

/** Mirrors real DNS-Manager's record "Eigenschaften" dialog: same fields as creation, but the owner name is fixed. */
export function EditRecordDialog({
  zone,
  fullName,
  record,
  onDone,
}: {
  zone: string;
  fullName: string;
  record: DnsRecord;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [fields, setFields] = useState(() => parseFieldsFromData(record.type, record.data));

  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const mutation = useMutation({
    mutationFn: () =>
      api.put(`/api/dns/zones/${encodeURIComponent(zone)}/records`, {
        name: fullName,
        type: record.type,
        oldData: record.data,
        newFields: buildFieldsPayload(record.type, fields),
      }),
    onSuccess: () => {
      pushToast("success", t("dns.recordUpdated"));
      queryClient.invalidateQueries({ queryKey: ["dns-node"] });
      onDone();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = isRecordFieldStateValid(record.type, fields);

  return (
    <WindowsDialog
      title={t(TYPE_TITLE_KEYS[record.type])}
      onClose={mutation.isPending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!valid || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? t("dns.saving") : "OK"}
          </WindowsButton>
          <WindowsButton type="button" disabled={mutation.isPending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("dns.name")}</WinLabel>
          <p className="text-sm text-slate-700 dark:text-slate-300">{fullName}</p>
        </div>
        <RecordFieldsInputs type={record.type} state={fields} onChange={(patch) => setFields((f) => ({ ...f, ...patch }))} />
      </div>
    </WindowsDialog>
  );
}
