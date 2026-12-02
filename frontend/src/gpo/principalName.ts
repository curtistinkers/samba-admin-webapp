import type { WellKnownPrincipalNameId } from "@samba-admin/shared";

export function principalDisplayName(
  name: string,
  wellKnownNameId: WellKnownPrincipalNameId | undefined,
  translate: (key: string) => string,
): string {
  return wellKnownNameId ? translate(`gpo.wellKnownSids.${wellKnownNameId}`) : name;
}
