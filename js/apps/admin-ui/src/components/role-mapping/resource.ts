import type UserRepresentation from "@keycloak/keycloak-admin-client/lib/defs/userRepresentation";

import type { AdminClient } from "../../admin-client";
import {
  fetchAdminUI,
  postAdminUI,
} from "../../context/auth/admin-ui-endpoint";

type IDQuery = {
  id: string;
  type: string;
};

type PaginatingQuery = IDQuery & {
  first: number;
  max: number;
  search?: string;
};

type EffectiveClientRolesQuery = IDQuery;

type Query = Partial<Omit<PaginatingQuery, "adminClient">> & {
  endpoint: string;
};

type ClientRole = {
  id: string;
  role: string;
  description?: string;
  client: string;
  clientId: string;
};

export type EffectiveRole = {
  id: string;
  name: string;
  description?: string;
  clientRole: boolean;
  client?: string;
  clientId?: string;
};

const fetchEndpoint = async (
  adminClient: AdminClient,
  { id, type, first, max, search, endpoint }: Query,
): Promise<any> =>
  fetchAdminUI(
    adminClient,
    `/ui-ext/${endpoint}/${type}/${encodeURIComponent(id!)}`,
    {
      first: (first || 0).toString(),
      max: (max || 10).toString(),
      search: search || "",
    },
  );

export const getAvailableClientRoles = (
  adminClient: AdminClient,
  query: PaginatingQuery,
): Promise<ClientRole[]> =>
  fetchEndpoint(adminClient, { ...query, endpoint: "available-roles" });

export const getEffectiveClientRoles = (
  adminClient: AdminClient,
  query: EffectiveClientRolesQuery,
): Promise<ClientRole[]> =>
  fetchEndpoint(adminClient, { ...query, endpoint: "effective-roles" });

export const getAllEffectiveRoles = (
  adminClient: AdminClient,
  query: EffectiveClientRolesQuery,
): Promise<EffectiveRole[]> =>
  fetchEndpoint(adminClient, { ...query, endpoint: "effective-roles-all" });

type RoleRepresentation = {
  id: string;
  name: string;
  description?: string;
  composite: boolean;
  clientRole: boolean;
  containerId: string;
};

type ClientMappingRepresentation = {
  id: string;
  client: string;
  mappings: RoleRepresentation[];
};

export type RoleMappingRepresentation = {
  realmMappings?: RoleRepresentation[];
  clientMappings?: Record<string, ClientMappingRepresentation>;
};

export const getRoleMappings = async (
  adminClient: AdminClient,
  id: string,
): Promise<RoleMappingRepresentation> =>
  fetchAdminUI(
    adminClient,
    `/ui-ext/role-mappings/roles/${encodeURIComponent(id)}`,
    {},
  );

export type RoleDeleteRequest = {
  roleId: string;
  roleName: string;
  clientId?: string;
};

export const deleteRoleMappings = async (
  adminClient: AdminClient,
  type: string,
  id: string,
  roles: RoleDeleteRequest[],
): Promise<void> => {
  await postAdminUI(
    adminClient,
    `/ui-ext/role-mapping-delete/${type}/${encodeURIComponent(id)}`,
    roles,
  );
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type UserQuery = {
  search?: string;
  first?: number;
  max?: number;
  lastName?: string;
  firstName?: string;
  email?: string;
  username?: string;
  emailVerified?: boolean;
  idpAlias?: string;
  idpUserId?: string;
  enabled?: boolean;
  briefRepresentation?: boolean;
  exact?: boolean;
  q?: string;
};

export type BruteUser = UserRepresentation & {
  bruteForceStatus?: Record<string, object>;
};

export const findUsers = (
  adminClient: AdminClient,
  query: UserQuery,
): Promise<BruteUser[]> =>
  fetchAdminUI(
    adminClient,
    "ui-ext/brute-force-user",
    query as Record<string, string>,
  );

/**
 * Finds users by the given query. A search term that is a UUID is looked up as a user ID first.
 * The default search runs when no user has that ID, as a UUID can also be a username.
 */
export const searchUsers = async (
  adminClient: AdminClient,
  query: UserQuery,
): Promise<BruteUser[]> => {
  const search = query.search?.trim() ?? "";

  if (UUID_PATTERN.test(search)) {
    const users = await findUsers(adminClient, {
      ...query,
      search: `id:${search}`,
    });

    if (users.length > 0) {
      return users;
    }
  }

  return findUsers(adminClient, query);
};

export type UsedByClientRef = {
  id?: string | null;
  clientId: string;
};

export type UsedByReference = {
  id?: string | null;
  label: string;
};

export const fetchUsedBy = (
  adminClient: AdminClient,
  query: PaginatingQuery,
): Promise<UsedByReference[]> =>
  fetchEndpoint(adminClient, {
    ...query,
    endpoint: "authentication-management",
  });
