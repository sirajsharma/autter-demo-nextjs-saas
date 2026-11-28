import { afterEach, describe, expect, test, vi } from "vitest";
import { login, getUserBySession, simulateBrowserRefresh } from "./auth";
import { acceptInvite } from "./invites";
import { invites, projects, users } from "./data";
import {
  getProjectForUser,
  clientValidateProjectName,
  serverValidateProjectName,
} from "./projects";
import { recordUsage } from "./usage";
describe("planted SaaS bugs", () => {
  test.fails("keeps session after refresh", () => {
    login("ada@acme.test");
    simulateBrowserRefresh();
    expect(getUserBySession("valid-session")?.email).toBe("ada@acme.test");
  });
  test.fails("blocks cross-org access", () => {
    expect(getProjectForUser({ orgId: "org_a" }, "prj_b")).toBeNull();
  });
  test.fails("counts concurrent usage", async () => {
    const project = projects.find((p) => p.id === "prj_a")!;
    project.usage = 40;
    await Promise.all([recordUsage("prj_a", 1), recordUsage("prj_a", 1)]);
    expect(project.usage).toBe(42);
  });
  test("shows validation drift", () => {
    expect(clientValidateProjectName("ok")).toBe(false);
    expect(serverValidateProjectName("ok")).toBe(true);
  });
});

describe("invite acceptance", () => {
  const invite = invites.find((i) => i.token === "fresh-token")!;
  const originalUsers = [...users];

  afterEach(() => {
    vi.restoreAllMocks();
    users.splice(0, users.length, ...originalUsers);
  });

  test.each([0, 1, 86400000])("rejects invites %i ms after expiry", (elapsed) => {
    vi.spyOn(Date, "now").mockReturnValue(invite.expiresAt + elapsed);

    expect(() => acceptInvite(invite.token)).toThrow("invite expired");
    expect(users).toEqual(originalUsers);
  });

  test("accepts an invite just before expiry", () => {
    const now = invite.expiresAt - 1;
    vi.spyOn(Date, "now").mockReturnValue(now);

    const user = acceptInvite(invite.token);

    expect(user).toEqual({
      id: `u_${now}`,
      email: invite.email,
      orgId: invite.orgId,
      role: "member",
    });
    expect(users).toEqual([...originalUsers, user]);
  });

  test("rejects unknown tokens without creating a user", () => {
    expect(() => acceptInvite("unknown-token")).toThrow("invite not found");
    expect(users).toEqual(originalUsers);
  });
});
