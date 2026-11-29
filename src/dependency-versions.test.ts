import { readFileSync } from "node:fs";
import { test, expect } from "vitest";

const fixed: Record<string, string> = {
  next: "15.5.24",
  tinypool: "2.1.1",
  postcss: "8.5.12",
  sharp: "0.35.0",
  "source-map-js": "1.2.2",
  vite: "7.3.7",
  zod: "4.6.6",
  "@vitest/mocker": "4.1.11",
  nanoid: "3.3.16",
  vitest: "4.1.11",
};

function atLeast(actual: string, minimum: string) {
  const a = actual.split(".").map(Number);
  const b = minimum.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

test("dependencies meet security-fixed versions", () => {
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  for (const [name, minimum] of Object.entries(fixed)) {
    const actual = lock.packages[`node_modules/${name}`]?.version;
    expect(actual, `${name} is missing from the lockfile`).toBeDefined();
    expect(atLeast(actual, minimum), `${name}@${actual} < ${minimum}`).toBe(true);
  }
});
