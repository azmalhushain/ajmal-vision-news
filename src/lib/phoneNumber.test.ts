import { describe, expect, it } from "vitest";
import { formatMobileNumber } from "@/lib/phoneNumber";

describe("mobile OTP phone formatting", () => {
  it("formats a 10-digit Nepal mobile number with +977", () => {
    expect(formatMobileNumber("9812345678", "nepal")).toBe("+9779812345678");
  });

  it("formats a 10-digit India mobile number with +91", () => {
    expect(formatMobileNumber("9876543210", "india")).toBe("+919876543210");
  });

  it("removes a domestic leading zero before formatting", () => {
    expect(formatMobileNumber("09876543210", "india")).toBe("+919876543210");
  });

  it("rejects Indian mobile numbers that do not start from 6 through 9", () => {
    expect(formatMobileNumber("5123456789", "india")).toBeNull();
  });

  it("rejects numbers that are not 10 national digits", () => {
    expect(formatMobileNumber("981234567", "nepal")).toBeNull();
  });
});