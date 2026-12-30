"use client";

import { roleLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Role } from "@/lib/types";

const roles: Role[] = ["OWNER", "ADMIN", "OPERATOR", "VIEWER"];
const permissions = [
  { key: "canRead", roles },
  { key: "canWrite", roles: ["OWNER", "ADMIN", "OPERATOR"] },
  { key: "canInvite", roles: ["OWNER", "ADMIN"] },
  { key: "canBill", roles: ["OWNER", "ADMIN"] },
] as const;

/** Who can do what, as squares: filled can, grey cannot. */
export function AccessTable() {
  const { t, locale } = useI18n();
  return (
    <div className="table-wrap">
      <table className="ledger">
        <thead>
          <tr>
            <td />
            {roles.map((role) => <th key={role} scope="col" className="!pr-3 max-sm:!text-xs">{roleLabel(role, locale)}</th>)}
          </tr>
        </thead>
        <tbody>
          {permissions.map((permission) => (
            <tr key={permission.key}>
              <th scope="row" className="!text-[0.9375rem] !whitespace-normal !text-ink">{t(permission.key)}</th>
              {roles.map((role) => {
                const allowed = (permission.roles as readonly Role[]).includes(role);
                return (
                  <td key={role}>
                    <span aria-hidden className={`square block size-4 ${allowed ? "" : "square-empty"}`} />
                    <span className="sr-only">{t(allowed ? "yes" : "no")}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
