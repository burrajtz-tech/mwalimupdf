const TZ = "Africa/Dar_es_Salaam";

/** Tanzanian mobile number in international form for sms:/tel: links. */
export function intlPhone(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("255")) return "+" + d;
  if (d.startsWith("0")) return "+255" + d.slice(1);
  if (d.length === 9) return "+255" + d;
  return "+" + d;
}

export const DEFAULT_TEACHER_SMS_TEMPLATE =
  "Habari MWL. {{teacher}}, Karibu mwalimupdf.online/recover. Document yako ipo tayari.\nRefresh page au\nJaza namba {{phone}} na {{school}}\nKurecover document yako mwalimupdf.online/recover";

/** Fills the administrator's SMS template with the teacher and order details. */
export function orderSmsMessage(
  o: { teacherName: string; phoneNumber: string; schoolName: string; reference?: string },
  template: string = DEFAULT_TEACHER_SMS_TEMPLATE,
) {
  const values: Record<string, string> = {
    teacher: o.teacherName,
    phone: o.phoneNumber,
    school: o.schoolName,
    reference: o.reference ?? "",
  };
  return (template.trim() ? template : DEFAULT_TEACHER_SMS_TEMPLATE).replace(
    /\{\{(teacher|phone|school|reference)\}\}/g,
    (token, key: string) => values[key] ?? token,
  );
}

/** sms: link that opens the phone's SMS app with the message filled in. */
export function smsHref(phone: string, body: string) {
  return `sms:${intlPhone(phone)}?&body=${encodeURIComponent(body)}`;
}

/** "13:56 · 6 Dec 2026" plus a fresh "2 min ago" label, always shown in East Africa Time. */
export function orderArrived(iso: string, now: number = Date.now()) {
  const at = new Date(iso);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour12: false,
    })
      .formatToParts(at)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value]),
  );
  const exact = `${parts["hour"]}:${parts["minute"]} · ${parts["day"]} ${parts["month"]} ${parts["year"]}`;
  const mins = Math.max(0, Math.floor((now - at.getTime()) / 60_000));
  const relative =
    mins < 1
      ? "just now"
      : mins < 60
        ? `${mins} min ago`
        : mins < 1440
          ? `${Math.round(mins / 60)} hr ago`
          : `${Math.round(mins / 1440)} d ago`;
  return { exact, relative };
}
