export const samples = { gstr2b: "/samples/gstr2b-sample.json", purchases: "/samples/purchase-register-sample.csv" };

export async function loadSamples() {
  const [gstr2b, purchases] = await Promise.all(Object.values(samples).map(async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error("Sample unavailable");
    return response.text();
  }));
  return { gstr2b, purchases };
}
