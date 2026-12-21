import { describe, expect, it } from "vitest";
import { canDownload, displayStatus, orderStage, receiptPattern } from "@/lib/document-access";
import { estimateProgramme, makeProgramme } from "@/lib/programme";

const at = "2027-01-15T09:30:00Z";
const now = Date.parse(at);
const order = {
  status: "pending",
  provider: "mpesa",
  previewed_at: at,
  checkout_at: null,
  payment_submitted_at: null,
};

describe("document access", () => {
  it("never treats a simulated or unconfirmed payment as verified", () => {
    const demo = { ...order, status: "paid", provider: "demo" };
    expect(canDownload(demo)).toBe(false);
    expect(displayStatus(demo)).toBe("pending");
    for (const status of ["pending", "failed", "unknown"]) {
      expect(canDownload({ ...order, status })).toBe(false);
    }
    const submitted = { ...order, payment_submitted_at: at };
    expect(orderStage(submitted, now)).toBe("Verify payment");
    expect(canDownload(submitted)).toBe(false);
  });

  it("requires a verified payment for clean exports", () => {
    expect(canDownload({ ...order, status: "paid", paid_at: at })).toBe(true);
    expect(canDownload({ ...order, status: "paid", paid_at: null })).toBe(false);
    expect(canDownload({ ...order, status: "exempt", paid_at: at })).toBe(false);
    expect(canDownload({ ...order, status: "paid", provider: "demo", paid_at: at })).toBe(false);
  });

  it("distinguishes a visible preview, an older preview, checkout and verified payment", () => {
    expect(orderStage(order, now + 25000)).toBe("Viewing preview");
    expect(orderStage(order, now + 61000)).toBe("Previewed");
    expect(orderStage({ ...order, checkout_at: at }, now)).toBe("Checkout started");
    expect(
      orderStage(
        { ...order, checkout_at: at, payment_submitted_at: at, status: "paid", paid_at: at },
        now,
      ),
    ).toBe("Paid");
  });

  it("rejects short PINs and malformed transaction IDs", () => {
    for (const input of ["", "1234", "ABCDEF!", "A".repeat(33)])
      expect(receiptPattern.test(input)).toBe(false);
    expect(receiptPattern.test("TZ-12345ABC")).toBe(true);
  });

  it("uses the same timetable for the planning summary and full documents", () => {
    const loads = [3, 6, 24, 8, 4];
    const details = {
      terms: [
        {
          name: "Term 1",
          period_type: "teaching",
          start_date: "2027-01-11",
          end_date: "2027-03-25",
        },
      ],
      year: 2027,
      subject: "Test",
      klass: "Form One",
      orientation: 3,
      periodsPerWeek: 4,
      minutes: 40,
    };
    const items = loads.map((periods, i) => ({
      periods,
      sequence_order: i,
      id: String(i),
      main_competence: "Main",
      specific_competence: "Specific",
      main_activity: "Topic",
      specific_activities: ["Task"],
      reference: "Teacher book",
      resources: "Paper",
      assessment: "Check",
      methods: "Discussion",
    }));
    const summary = estimateProgramme({ ...details, loads });
    expect(makeProgramme({ ...details, items })).toMatchObject(summary);
    expect(summary.adjusted).toBe(true);
  });
});
