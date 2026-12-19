export const SUPPORTED_IRIS_BANKS = [
  { code: "bca", label: "Bank BCA" },
  { code: "bni", label: "Bank BNI" },
  { code: "bri", label: "Bank BRI" },
  { code: "mandiri", label: "Bank Mandiri" },
  { code: "bsi", label: "Bank Syariah Indonesia (BSI)" },
  { code: "cimb", label: "Bank CIMB Niaga" },
  { code: "permata", label: "Bank Permata" },
  { code: "gopay", label: "GoPay" },
  { code: "ovo", label: "OVO" },
  { code: "dana", label: "DANA" },
] as const;

export type IrisBankCode = (typeof SUPPORTED_IRIS_BANKS)[number]["code"];
