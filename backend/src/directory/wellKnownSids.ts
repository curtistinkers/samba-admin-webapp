import type { WellKnownPrincipalNameId } from "@samba-admin/shared";

/**
 * Samba's own SDDL renderer (`security.descriptor.as_sddl()`, used by
 * gpo-security.py) writes well-known trustees using their short two-letter
 * SDDL alias (e.g. "AU", "SY", "DA") instead of a full SID string — these
 * have no AD object of their own, so they can't be resolved via a directory
 * search the way a real user/group/computer DN can.
 *
 * Domain-relative aliases (DA/EA/DU/DC/...) resolve to *this* domain's own
 * built-in groups regardless of which literal SID they carry underneath, so
 * a stable name ID here is enough — no domain SID math needed for display purposes.
 */
export const SDDL_ALIAS_NAME_IDS: Record<string, WellKnownPrincipalNameId> = {
  AN: "anonymous",
  AO: "accountOperators",
  AU: "authenticatedUsers",
  BA: "administrators",
  BG: "guests",
  BO: "backupOperators",
  BU: "users",
  CA: "certificatePublishers",
  CG: "creatorGroup",
  CO: "creatorOwner",
  DA: "domainAdmins",
  DC: "domainComputers",
  DD: "domainControllers",
  DG: "domainGuests",
  DU: "domainUsers",
  EA: "enterpriseAdmins",
  ED: "enterpriseDomainControllers",
  IU: "interactiveUsers",
  NO: "networkConfigurationOperators",
  NU: "networkLogonUsers",
  PA: "groupPolicyCreatorOwners",
  PO: "printOperators",
  PS: "principalSelf",
  RC: "restrictedCode",
  RD: "remoteDesktopUsers",
  RE: "replicator",
  RS: "rasServers",
  SA: "schemaAdmins",
  SO: "serverOperators",
  SU: "serviceLogonUsers",
  SY: "system",
  WD: "everyone",
};

/** True for a trustee field that's a short SDDL alias rather than a literal "S-1-5-..." SID string. */
export function isSddlAlias(trustee: string): boolean {
  return !trustee.startsWith("S-") && Object.prototype.hasOwnProperty.call(SDDL_ALIAS_NAME_IDS, trustee);
}

/**
 * Universal (non-domain-relative) aliases resolved to their real, literal SID — the same SID a
 * principal's token/tokenGroups actually carries. Domain-relative aliases (DA/EA/DU/BA/...) are
 * deliberately excluded: their real SID is "<domain-sid>-<RID>", which differs per domain and
 * needs the domain SID to compute, unlike these fixed universal ones.
 */
export const SDDL_UNIVERSAL_ALIAS_TO_SID: Record<string, string> = {
  WD: "S-1-1-0",
  AU: "S-1-5-11",
  SY: "S-1-5-18",
  CO: "S-1-3-0",
  ED: "S-1-5-9",
  AN: "S-1-5-7",
};

/** Resolves an SDDL trustee (alias or literal SID) to the literal SID a principal's real token would carry, for set-membership comparisons. */
export function trusteeToLiteralSid(trustee: string): string {
  return SDDL_UNIVERSAL_ALIAS_TO_SID[trustee] ?? trustee;
}

/** Full literal SIDs with no AD object at all (as opposed to the two-letter aliases above, which Samba never expands to these in SDDL output, but may appear if a descriptor was authored elsewhere). */
export const WELL_KNOWN_LITERAL_SID_NAME_IDS: Record<string, WellKnownPrincipalNameId> = {
  "S-1-1-0": "everyone",
  "S-1-5-11": "authenticatedUsers",
  "S-1-5-18": "system",
  "S-1-5-9": "enterpriseDomainControllers",
  "S-1-3-0": "creatorOwner",
  "S-1-5-32-544": "administrators",
};
