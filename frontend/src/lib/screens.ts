/** Every signed-in screen, in the order work happens. Drives the tabs and the command menu. */
export const screens = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/orders", key: "orders" },
  { href: "/inventory", key: "inventory" },
  { href: "/customers", key: "customers" },
  { href: "/billing", key: "billing" },
  { href: "/users", key: "users" },
] as const;
