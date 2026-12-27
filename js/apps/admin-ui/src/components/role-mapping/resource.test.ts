import KeycloakAdminClient, {
  asDpopAwareFetch,
} from "@keycloak/keycloak-admin-client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminClient } from "../../admin-client";
import { searchUsers } from "./resource";

const USER_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("searchUsers", () => {
  let adminClient: AdminClient;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    adminClient = new KeycloakAdminClient({
      baseUrl: "http://localhost:8080",
      realmName: "test",
      fetch: asDpopAwareFetch(fetchMock),
    });
    adminClient.registerTokenProvider({
      getAccessToken: () => Promise.resolve("token"),
    });
  });

  const respondWith = (...responses: object[][]) =>
    responses.forEach((users) =>
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(users))),
    );

  const sentParams = () =>
    fetchMock.mock.calls.map(([url]) =>
      Object.fromEntries(new URL(url).searchParams),
    );

  it.each([USER_ID, USER_ID.toUpperCase(), `  ${USER_ID} `])(
    "looks up the user by ID when the search is the UUID '%s'",
    async (search) => {
      respondWith([{ id: USER_ID }]);

      const users = await searchUsers(adminClient, { search, first: 0 });

      expect(users).toEqual([{ id: USER_ID }]);
      expect(sentParams()).toEqual([
        { search: `id:${search.trim()}`, first: "0" },
      ]);
    },
  );

  it("falls back to the default search when no user has the ID", async () => {
    respondWith([], [{ id: "1", username: USER_ID }]);

    const users = await searchUsers(adminClient, { search: USER_ID, max: 11 });

    expect(users).toEqual([{ id: "1", username: USER_ID }]);
    expect(sentParams()).toEqual([
      { search: `id:${USER_ID}`, max: "11" },
      { search: USER_ID, max: "11" },
    ]);
  });

  it.each([
    "john",
    "f47ac10b",
    `id:${USER_ID}`,
    `username:${USER_ID}`,
    `*${USER_ID}*`,
    `"${USER_ID}"`,
    `${USER_ID} ${USER_ID}`,
  ])("only runs the default search for '%s'", async (search) => {
    respondWith([]);

    await searchUsers(adminClient, { search });

    expect(sentParams()).toEqual([{ search }]);
  });

  it("only runs the default search without a search term", async () => {
    respondWith([]);

    await searchUsers(adminClient, { q: "department:sales" });

    expect(sentParams()).toEqual([{ q: "department:sales" }]);
  });
});
