import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GpoObject, RegionalOptionsPreference } from "@samba-admin/shared";
import { api } from "../api/client";
import { useToastStore } from "../state/toastStore";
import { WindowsButton, WinInput, WinLabel } from "../components/WindowsDialog";

const DEFAULTS: Omit<RegionalOptionsPreference, "uid" | "order"> = {
  localeId: 1031,
  localeName: "Deutsch (Deutschland)",
  numDeciSymbol: ",",
  numNumDecimals: 2,
  numGrpSymbol: ".",
  numDigitGrpFmt: "3;0",
  numNegSymbol: "-",
  numNegFormat: 1,
  numLeadingZeros: true,
  numListSeparator: ";",
  numMeasurement: 0,
  currSymbol: "€",
  currPosFormat: 3,
  currNegFormat: 8,
  currDeciSymbol: ",",
  currNumDecimals: 2,
  currGrpSymbol: ".",
  currDigitGrpFmt: "3;0",
  timeFormat: "HH:mm:ss",
  timeSeparator: ":",
  timeAmSymbol: "",
  timePmSymbol: "",
  dateInterpretYearMax: 2029,
  dateShortFormat: "dd.MM.yyyy",
  dateSeparator: ".",
  dateLongFormat: "dddd, d. MMMM yyyy",
};

/** Mirrors real GPME's Einstellungen > Systemsteuerungseinstellungen > Regionale Einstellungen properties page (a singleton, unlike other preference lists). */
export function RegionalOptionsPanel({ gpo }: { gpo: GpoObject }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const query = useQuery({
    queryKey: ["gpp-regionaloptions", gpo.guid],
    queryFn: () => api.get<RegionalOptionsPreference | null>(`/api/gpo/${gpo.guid}/regionaloptions`),
  });

  const [form, setForm] = useState<Omit<RegionalOptionsPreference, "uid" | "order">>(DEFAULTS);

  useEffect(() => {
    if (query.data) {
      const { uid: _uid, order: _order, ...rest } = query.data;
      setForm(rest);
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () => api.put(`/api/gpo/${gpo.guid}/regionaloptions`, form),
    onSuccess: () => {
      pushToast("success", t("gpo.regionalOptions.saved"));
      queryClient.invalidateQueries({ queryKey: ["gpp-regionaloptions", gpo.guid] });
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/api/gpo/${gpo.guid}/regionaloptions`),
    onSuccess: () => {
      pushToast("success", t("gpo.regionalOptions.removed"));
      setForm(DEFAULTS);
      queryClient.invalidateQueries({ queryKey: ["gpp-regionaloptions", gpo.guid] });
    },
    onError: (err) => pushToast("error", (err as Error).message),
  });

  function field(key: keyof typeof form, type: "text" | "number" = "text") {
    return (
      <div>
        <WinLabel>{t(`gpo.regionalOptions.fields.${key}`)}</WinLabel>
        <WinInput
          type={type}
          value={form[key] as string | number}
          onChange={(e) => setForm({ ...form, [key]: type === "number" ? Number(e.target.value) || 0 : e.target.value })}
        />
      </div>
    );
  }

  if (query.isLoading) {
    return <p className="p-4 text-sm text-slate-400">{t("common.loading")}</p>;
  }

  return (
    <div className="flex h-full flex-col overflow-auto">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
        <div>
          <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{t("gpo.regionalOptions.title")}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t("gpo.regionalOptions.description")}</p>
        </div>
        <div className="flex gap-2">
          {query.data && (
            <WindowsButton onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending}>
              {t("gpo.common.remove")}
            </WindowsButton>
          )}
          <WindowsButton variant="primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {t("gpo.common.save")}
          </WindowsButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 py-4">
        {field("localeId", "number")}
        {field("localeName")}
        <div className="col-span-2 mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">{t("gpo.regionalOptions.numbers")}</div>
        {field("numDeciSymbol")}
        {field("numNumDecimals", "number")}
        {field("numGrpSymbol")}
        {field("numDigitGrpFmt")}
        {field("numNegSymbol")}
        {field("numNegFormat", "number")}
        {field("numListSeparator")}
        {field("numMeasurement", "number")}
        <div className="col-span-2 mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">{t("gpo.regionalOptions.currency")}</div>
        {field("currSymbol")}
        {field("currPosFormat", "number")}
        {field("currNegFormat", "number")}
        {field("currDeciSymbol")}
        {field("currNumDecimals", "number")}
        {field("currGrpSymbol")}
        {field("currDigitGrpFmt")}
        <div className="col-span-2 mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">{t("gpo.regionalOptions.time")}</div>
        {field("timeFormat")}
        {field("timeSeparator")}
        {field("timeAmSymbol")}
        {field("timePmSymbol")}
        <div className="col-span-2 mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">{t("gpo.regionalOptions.date")}</div>
        {field("dateShortFormat")}
        {field("dateSeparator")}
        {field("dateLongFormat")}
        {field("dateInterpretYearMax", "number")}
      </div>
    </div>
  );
}
