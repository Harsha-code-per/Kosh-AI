export type Tri = [string, string, string];

export type BusinessProfile = {
  entity?: "proprietorship" | "partnership" | "llp" | "pvt_ltd" | "opc" | "individual";
  sector?: "manufacturing" | "services" | "trading" | "agri_allied" | "artisan" | "street_vending";
  stateCode?: string;
  annualTurnoverPaise?: bigint;
  employees?: number;
  yearsInBusiness?: number;
  /** A profession listed in section 44AA(1): 44ADA applies to it, 44AD does not. */
  specifiedProfession?: boolean;
  udyamRegistered?: boolean;
  gstScheme?: "regular" | "composition" | "unregistered";
  ownerWoman?: boolean;
  ownerScSt?: boolean;
  ownerAge?: number;
  needsLoan?: boolean;
};

export type Rule = {
  field: keyof BusinessProfile;
  op: "eq" | "in" | "lte" | "gte" | "truthy";
  value?: unknown;
  label: Tri;
  /** The rule also holds when this alternative holds ("woman or SC/ST owner"). */
  or?: Rule;
};

export type Scheme = {
  id: string;
  name: Tri;
  kind: "registration" | "loan" | "subsidy" | "tax" | "training";
  summary: Tri;
  rules: Rule[];
  portalUrl: string;
  videos: { title: string; url: string; lang: "en" | "hi" | "kn" }[];
  steps: Tri[];
  verified: boolean;
  lastVerified: string | null;
  sourceNote: string;
};

export type SchemeMatch = {
  scheme: Scheme;
  verdict: "likely" | "check" | "unlikely";
  passed: Rule[];
  failed: Rule[];
  unknown: Rule[];
};
