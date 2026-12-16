export type PhoneCountry = "nepal" | "india";

const dialCodes: Record<PhoneCountry, string> = {
  nepal: "+977",
  india: "+91",
};

export function formatMobileNumber(localNumber: string, country: PhoneCountry): string | null {
  const digits = localNumber.replace(/\D/g, "");
  const nationalNumber = digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  const isValid = country === "india"
    ? /^[6-9]\d{9}$/.test(nationalNumber)
    : /^\d{10}$/.test(nationalNumber);

  return isValid ? `${dialCodes[country]}${nationalNumber}` : null;
}