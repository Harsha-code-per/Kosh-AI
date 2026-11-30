export const DEFAULT_BASE_URL: string;
export const DEFAULT_API_URL: string;
export const DEFAULT_REPORT_PATH: string;
export const DEFAULT_SCENARIO_TIMEOUT_MS: number;

export const EXPECTED_SAMPLE_COUNTS: Readonly<{
  exact: number;
  fuzzy: number;
  mismatch: number;
  missing2b: number;
  onlyIn2b: number;
}>;

export interface ParsedE2eArgs {
  baseUrl: string;
  apiUrl: string;
  chromePath: string | undefined;
  reportPath: string;
  scenarioTimeoutMs: number;
  help: boolean;
}

export interface ConsoleErrorEntry {
  source?: string;
  message?: string;
  text?: string;
  url?: string;
  level?: string;
}

export interface ResolveChromePathOptions {
  chromePath?: string;
  env?: Record<string, string | undefined>;
  platform?: NodeJS.Platform;
  existsSync?: (candidate: string) => boolean;
  pathEnv?: string;
}

export interface BuildChromeArgsOptions {
  port: number;
  userDataDir: string;
  platform?: NodeJS.Platform;
}

export interface ScenarioResultInput {
  name: string;
  ok: boolean;
  skipped?: boolean;
  ms: number;
  detail?: string;
  consoleErrors?: ConsoleErrorEntry[];
}

export interface ScenarioReportEntry {
  name: string;
  status: "PASS" | "FAIL" | "SKIPPED";
  ok: boolean;
  skipped: boolean;
  ms: number;
  detail: string;
  consoleErrors: ConsoleErrorEntry[];
}

export interface E2eReport {
  baseUrl: string;
  apiUrl: string;
  startedAt: string;
  durationMs: number;
  passed: number;
  failed: number;
  skipped: number;
  total: number;
  ok: boolean;
  scenarios: ScenarioReportEntry[];
}

export function parseArgs(argv?: string[], env?: Record<string, string | undefined>): ParsedE2eArgs;

export const CONSOLE_ERROR_ALLOWLIST: ReadonlyArray<{
  readonly name: string;
  match(entry: { message: string; url: string; combined: string }): boolean;
}>;

export function isAllowedConsoleError(entry: string | ConsoleErrorEntry): boolean;

export function filterConsoleErrors<T extends string | ConsoleErrorEntry>(
  entries?: T[],
): { errors: T[]; ignored: T[] };

export function resolveChromePath(options?: ResolveChromePathOptions): string;

export function buildChromeArgs(options: BuildChromeArgsOptions): string[];

export function formatScenarioLine(result: ScenarioResultInput): string;

export function formatReportSummary(results?: ScenarioResultInput[]): string;

export function formatReportText(results?: ScenarioResultInput[]): string;

export function buildReport(input: {
  baseUrl: string;
  apiUrl: string;
  startedAt: string;
  durationMs: number;
  results?: ScenarioResultInput[];
}): E2eReport;
