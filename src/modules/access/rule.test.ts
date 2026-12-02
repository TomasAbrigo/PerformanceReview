import { describe, expect, it } from "vitest";
import { mayEnter } from "./rule";

const P = "00000000-0000-4000-8000-000000000001";
const none = { personGranted: false, directionGranted: false };

describe("mayEnter (allowlist)", () => {
  it("always lets People in, granted or not", () => {
    expect(mayEnter({ personId: null, role: "hr" }, none)).toBe(true);
    expect(mayEnter({ personId: P, role: "hr" }, none)).toBe(true);
  });

  it.each(["manager", "employee"] as const)(
    "lets a %s in only when their person is granted",
    (role) => {
      expect(mayEnter({ personId: P, role }, none)).toBe(false);
      expect(
        mayEnter({ personId: P, role }, { ...none, personGranted: true }),
      ).toBe(true);
      expect(
        mayEnter({ personId: null, role }, { ...none, personGranted: true }),
      ).toBe(false);
    },
  );

  it("lets Direction in only when the role is granted", () => {
    const direction = { personId: null, role: "direction" } as const;
    expect(mayEnter(direction, none)).toBe(false);
    expect(mayEnter(direction, { ...none, personGranted: true })).toBe(false);
    expect(mayEnter(direction, { ...none, directionGranted: true })).toBe(true);
  });
});
