import { describe, expect, it } from "vitest";
import {
  extractBestExpiryDate,
  parseDocumentOffline,
} from "../src/lib/ai/regexExtractor";
import {
  buildReminderRules,
  daysUntilExpiry,
  getUrgencyLevel,
  subtractDaysIso,
} from "../src/lib/utils/dates";

describe("YAWMATIC Keep — Offline Regex & Date Extractor", () => {
  it("extracts expiry date near 'Valid Upto' and ignores issue/DOB dates", () => {
    const sampleOcr = `
      MOTOR INSURANCE CERTIFICATE
      Honda Activa 6G
      Date of Issue: 12/01/2025
      DOB: 04/05/1992
      Policy Valid Upto: 11/01/2027
    `;
    const result = extractBestExpiryDate(sampleOcr);
    expect(result.expiryDate).toBe("2027-01-11");
    expect(result.confidence).toBe("high");
  });

  it("supports DD MMM YYYY format on PUC and bills", () => {
    const parsed = parseDocumentOffline(
      "BESCOM Electricity Bill\nBill Date: 01 Dec 2026\nDue Date: 18 Dec 2026\nAmount: Rs 1420",
      "bescom-dec.pdf"
    );
    expect(parsed.category).toBe("Home & Bills");
    expect(parsed.title).toBe("Electricity Bill");
    expect(parsed.expiryDate).toBe("2026-12-18");
    expect(parsed.suggestedReminders).toEqual([7, 3, 1]);
  });

  it("detects Vehicle RC and Insurance categories cleanly", () => {
    const insurance = parseDocumentOffline(
      "Two Wheeler Package Policy\nHonda Activa\nValid Till: 2027-05-20",
      "policy.pdf"
    );
    expect(insurance.category).toBe("Vehicle");
    expect(insurance.title).toContain("Honda Activa");
    expect(insurance.expiryDate).toBe("2027-05-20");
  });
});

describe("YAWMATIC Keep — Reminder & Urgency Calculations", () => {
  it("builds 7-day, 3-day, and 1-day reminder trigger dates", () => {
    const rules = buildReminderRules("2026-12-20");
    expect(rules).toHaveLength(3);
    expect(rules.map((r) => [r.offsetDays, r.triggerDate])).toEqual([
      [7, "2026-12-13"],
      [3, "2026-12-17"],
      [1, "2026-12-19"],
    ]);
  });

  it("classifies urgency levels accurately", () => {
    const now = new Date(2026, 11, 4); // 2026-12-04
    expect(daysUntilExpiry("2026-12-07", now)).toBe(3);
    expect(getUrgencyLevel("2026-12-07", now)).toBe("critical");
    expect(getUrgencyLevel("2026-12-14", now)).toBe("warning");
    expect(getUrgencyLevel("2026-12-03", now)).toBe("expired");
    expect(subtractDaysIso("2026-03-02", 3)).toBe("2026-02-27");
  });
});
