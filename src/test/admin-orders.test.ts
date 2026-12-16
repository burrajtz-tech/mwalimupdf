import { describe, expect, it } from "vitest";
import { intlPhone, orderArrived, orderSmsMessage, smsHref } from "@/lib/admin-orders";

describe("intlPhone", () => {
  it("converts a local 07 number to +255", () =>
    expect(intlPhone("0712345678")).toBe("+255712345678"));
  it("keeps an already international number", () =>
    expect(intlPhone("+255 71 234 5678")).toBe("+255712345678"));
  it("adds + to a 255 number written without it", () =>
    expect(intlPhone("255712345678")).toBe("+255712345678"));
});

describe("orderSmsMessage", () => {
  it("uses the requested recovery wording with the teacher's details", () => {
    const msg = orderSmsMessage({
      teacherName: "Test Teacher",
      phoneNumber: "0712345678",
      schoolName: "Example School",
    });
    expect(msg).toBe(
      "Habari MWL. Test Teacher, Karibu mwalimupdf.online/recover. Document yako ipo tayari.\nRefresh page au\nJaza namba 0712345678 na Example School\nKurecover document yako mwalimupdf.online/recover",
    );
    expect(msg.match(/mwalimupdf\.online\/recover/g)).toHaveLength(2);
  });
  it("uses the administrator's edited SMS template and order reference", () => {
    const msg = orderSmsMessage(
      {
        teacherName: "Asha",
        phoneNumber: "0712345678",
        schoolName: "Example School",
        reference: "MD-TEST1234",
      },
      "Habari {{teacher}}: {{reference}}. Jaza {{phone}} na {{school}}.",
    );
    expect(msg).toBe("Habari Asha: MD-TEST1234. Jaza 0712345678 na Example School.");
  });
});

describe("smsHref", () => {
  it("opens the SMS app with the encoded message", () => {
    const href = smsHref("0712345678", "Habari John, link https://mwalimupdf.online/document/R1");
    expect(href).toBe(
      "sms:+255712345678?&body=Habari%20John%2C%20link%20https%3A%2F%2Fmwalimupdf.online%2Fdocument%2FR1",
    );
  });
});

describe("orderArrived", () => {
  it("shows East Africa Time and a relative label", () => {
    const r = orderArrived("2026-12-06T10:56:00Z", Date.parse("2026-12-06T10:58:00Z"));
    expect(r.exact).toBe("13:56 · 6 Dec 2026");
    expect(r.relative).toBe("2 min ago");
  });
  it("says just now inside the first minute", () => {
    expect(orderArrived("2026-12-06T10:56:00Z", Date.parse("2026-12-06T10:56:30Z")).relative).toBe(
      "just now",
    );
  });
});
