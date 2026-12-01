export const ROLES = ["OFFICER", "APPROVER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  OFFICER: "ICT Officer",
  APPROVER: "Approving Officer",
  ADMIN: "Exceed Administrator",
};

export type Permission =
  | "catalogue:read"
  | "cart:manage"
  | "quote:create"
  | "quote:read:all"
  | "quote:decide"
  | "order:submit"
  | "order:read:all"
  | "order:fulfil"
  | "catalogue:manage"
  | "user:manage"
  | "settings:manage"
  | "audit:read";

const OFFICER: Permission[] = ["catalogue:read", "cart:manage", "quote:create", "order:submit"];
const APPROVER: Permission[] = [...OFFICER, "quote:read:all", "quote:decide", "order:read:all"];
const ADMIN: Permission[] = [
  "catalogue:read",
  "quote:read:all",
  "order:read:all",
  "order:fulfil",
  "catalogue:manage",
  "user:manage",
  "settings:manage",
  "audit:read",
];

/**
 * Permission matrix. ICT Officers procure; Approving Officers (SIG managers) can
 * also procure and decide on quotes; Exceed Administrators run the catalogue and
 * fulfil orders but do not raise or approve SIG procurement requests.
 */
export const PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  OFFICER: new Set(OFFICER),
  APPROVER: new Set(APPROVER),
  ADMIN: new Set(ADMIN),
};

export function can(role: Role, permission: Permission): boolean {
  return PERMISSIONS[role].has(permission);
}

/** Email-domain allowlist check. "ict.gov.sb" matches allowed domain "gov.sb". */
export function isEmailDomainAllowed(email: string, allowedDomains: readonly string[]): boolean {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return false;
  return allowedDomains.some((d) => {
    const allowed = d.trim().toLowerCase();
    return allowed.length > 0 && (domain === allowed || domain.endsWith(`.${allowed}`));
  });
}
