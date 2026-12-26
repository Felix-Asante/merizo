type Person = { id: string; role: string };

const hasRole = (role: string, wanted: string) =>
  role.split(",").includes(wanted);

export const isGroupOwner = (role: string) => hasRole(role, "owner");

export const isGroupAdmin = (role: string) =>
  isGroupOwner(role) || hasRole(role, "admin");

/** Admins remove members. Only the owner removes admins. */
export function canRemoveMember(me: Person, target: Person) {
  if (me.id === target.id || isGroupOwner(target.role)) return false;
  return isGroupOwner(me.role) || (isGroupAdmin(me.role) && !isGroupAdmin(target.role));
}
