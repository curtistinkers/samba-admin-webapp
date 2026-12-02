import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { DnsRecordType } from "@samba-admin/shared";
import { WindowsDialog, WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { emptyRecordFieldState, buildFieldsPayload, isRecordFieldStateValid } from "./dnsRecordFields";
import { RecordFieldsInputs } from "./RecordFieldsInputs";

const TYPE_TITLE_KEYS: Record<DnsRecordType, string> = {
  A: "dns.newA",
  AAAA: "dns.newAAAA",
  CNAME: "dns.newCNAME",
  MX: "dns.newMX",
  NS: "dns.newNS",
  PTR: "dns.newPTR",
  SRV: "dns.newSRV",
  TXT: "dns.newTXT",
  SOA: "dns.newSOA",
};

function combineName(name: string, parentFullName: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed === "@") return parentFullName;
  return parentFullName === "@" ? trimmed : `${trimmed}.${parentFullName}`;
}

/** One dialog covering every record type real DNS-Manager's "Neuer..." menu offers, fields switched by `type`. */
export function NewRecordDialog({
  zone,
  parentFullName,
  type,
  onDone,
}: {
  zone: string;
  parentFullName: string;
  type: DnsRecordType;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [fields, setFields] = useState(emptyRecordFieldState);

  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const mutation = useMutation({
    mutationFn: () =>
      api.post(`/api/dns/zones/${encodeURIComponent(zone)}/records`, {
        name: combineName(name, parentFullName),
        type,
        fields: buildFieldsPayload(type, fields),
      }),
    onSuccess: () => {
      pushToast("success", t("dns.recordCreated"));
      queryClient.invalidateQueries({ queryKey: ["dns-node"] });
      onDone();
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const valid = isRecordFieldStateValid(type, fields);

  return (
    <WindowsDialog
      title={t(TYPE_TITLE_KEYS[type])}
      onClose={mutation.isPending ? () => {} : onDone}
      footer={
        <>
          <WindowsButton type="button" variant="primary" disabled={!valid || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? t("dns.creating") : "OK"}
          </WindowsButton>
          <WindowsButton type="button" disabled={mutation.isPending} onClick={onDone}>
            {t("common.cancel")}
          </WindowsButton>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <WinLabel>{t("dns.recordNameLabel")}</WinLabel>
          <WinInput value={name} onChange={(e) => setName(e.target.value)} placeholder="@" autoFocus />
        </div>
        <RecordFieldsInputs type={type} state={fields} onChange={(patch) => setFields((f) => ({ ...f, ...patch }))} />
      </div>
    </WindowsDialog>
  );
}
