import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "@/convex/_generated/api";
import schema from "@/convex/schema";
import { modules } from "@/convex/test.setup";

function makeTest() {
  return convexTest(schema, modules);
}

async function createUser(t: ReturnType<typeof makeTest>, name: string, isAnonymous = false) {
  const userId = await t.run(async (ctx) =>
    ctx.db.insert("users", {
      name,
      email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.test`,
      isAnonymous,
    }),
  );
  return t.withIdentity({
    subject: `${userId}|test-session`,
    issuer: "https://test.convex.cloud",
    name,
  });
}

describe("study groups", () => {
  it("rejects group creation without a signed-in account", async () => {
    const t = makeTest();
    await expect(
      t.mutation(api.studyGroups.createGroup, {
        name: "Algebra Crew",
        subject: "Mathematics",
      }),
    ).rejects.toThrow(/sign in/i);
  });

  it("rejects anonymous accounts from creating groups", async () => {
    const t = makeTest();
    const anonymous = await createUser(t, "Guest", true);
    await expect(
      anonymous.mutation(api.studyGroups.createGroup, {
        name: "Algebra Crew",
        subject: "Mathematics",
      }),
    ).rejects.toThrow(/verified account/i);
  });

  it("creates a persistent group and makes its creator the owner", async () => {
    const t = makeTest();
    const alice = await createUser(t, "Alice");
    const groupId = await alice.mutation(api.studyGroups.createGroup, {
      name: "Algebra Crew",
      subject: "Mathematics",
    });

    const mine = await alice.query(api.studyGroups.listMyGroups, {});
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      _id: groupId,
      name: "Algebra Crew",
      subject: "Mathematics",
      myRole: "owner",
      memberCount: 1,
    });

    const directory = await t.query(api.studyGroups.discoverGroups, {});
    expect(directory).toMatchObject([
      { _id: groupId, name: "Algebra Crew", isMember: false, memberCount: 1 },
    ]);
    const signedInDirectory = await alice.query(api.studyGroups.discoverGroups, {});
    expect(signedInDirectory[0]?.isMember).toBe(true);
  });

  it("makes joining idempotent and restricts messages to members", async () => {
    const t = makeTest();
    const alice = await createUser(t, "Alice");
    const bob = await createUser(t, "Bob");
    const groupId = await alice.mutation(api.studyGroups.createGroup, {
      name: "Physics Circle",
      subject: "Physics",
    });

    await expect(
      bob.query(api.studyGroups.listMessages, { groupId }),
    ).rejects.toThrow(/join this group/i);

    await expect(
      bob.mutation(api.studyGroups.sendMessage, {
        groupId,
        content: "Can I post without joining?",
      }),
    ).rejects.toThrow(/join this group/i);

    await expect(
      bob.mutation(api.studyGroups.joinGroup, { groupId }),
    ).resolves.toMatchObject({ joined: true, alreadyMember: false });

    await expect(
      bob.mutation(api.studyGroups.joinGroup, { groupId }),
    ).resolves.toMatchObject({ joined: true, alreadyMember: true });

    await alice.mutation(api.studyGroups.sendMessage, {
      groupId,
      content: "Welcome to the group.",
    });
    const messages = await bob.query(api.studyGroups.listMessages, { groupId });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      content: "Welcome to the group.",
      authorName: "Alice",
    });
  });

  it("validates group names and message length", async () => {
    const t = makeTest();
    const alice = await createUser(t, "Alice");
    await expect(
      alice.mutation(api.studyGroups.createGroup, {
        name: "x",
        subject: "Mathematics",
      }),
    ).rejects.toThrow(/between 3 and 60/i);

    const groupId = await alice.mutation(api.studyGroups.createGroup, {
      name: "Physics Circle",
      subject: "Physics",
    });
    await expect(
      alice.mutation(api.studyGroups.sendMessage, {
        groupId,
        content: "x".repeat(1001),
      }),
    ).rejects.toThrow(/1,000 characters/i);
  });
});
