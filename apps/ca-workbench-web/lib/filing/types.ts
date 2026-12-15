export type Tri = [string, string, string];

export type FilingInput = {
  turnoverDigitalPaise?: bigint;
  turnoverCashPaise?: bigint;
  professionReceiptsPaise?: bigint;
  bankInterestPaise?: bigint;
  otherIncomePaise?: bigint;
  taxableOutwardPaise?: bigint;
  outputIgstPaise?: bigint;
  outputCgstPaise?: bigint;
  outputSgstPaise?: bigint;
  itcIgstPaise?: bigint;
  itcCgstPaise?: bigint;
  itcSgstPaise?: bigint;
  compositionTurnoverPaise?: bigint;
  compositionRatePercent?: number;
};

export type ValueKey = keyof typeof import("./values.ts");
export type Step = {
  portalPath: Tri;
  fieldLabel: string;
  value?: ValueKey;
  explain: Tri;
  mistake?: Tri;
};

export type Guide = {
  id: "itr4" | "itr1" | "gstr3b" | "gstr1" | "cmp08" | "gstr4";
  portal: "incometax" | "gst";
  title: Tri;
  whoCanUse: Tri;
  prerequisites: Tri[];
  steps: Step[];
  portalUrl: string;
  videos: { title: string; url: string; lang: "en" | "hi" | "kn" }[];
  verified: boolean;
  lastVerified: string | null;
  sourceNote: string;
  appliesTo: string;
};
