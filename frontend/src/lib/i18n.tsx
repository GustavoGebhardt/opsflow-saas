"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Locale = "pt-BR" | "en";

const dict = {
  "pt-BR": {
    product: "OpsFlow",
    tagline: "Operação clara para quem vende e distribui.",
    demoNote: "Projeto pessoal de demonstração, com dados fictícios.",
    login: "Entrar",
    signup: "Criar empresa",
    email: "E-mail",
    password: "Senha",
    company: "Empresa",
    name: "Nome",
    dashboard: "Painel",
    inventory: "Estoque",
    customers: "Clientes",
    orders: "Pedidos",
    billing: "Planos",
    users: "Equipe",
    logout: "Sair",
    search: "Buscar",
    save: "Salvar",
    cancel: "Cancelar",
    loading: "Carregando…",
    empty: "Nada por aqui ainda.",
    error: "Não foi possível carregar.",
    retry: "Tentar de novo",
    revenue30: "Receita 30 dias",
    revenue7: "Receita 7 dias",
    orders30: "Pedidos 30 dias",
    lowStock: "Estoque baixo",
    customerCount: "Clientes",
    newProduct: "Novo produto",
    newCustomer: "Novo cliente",
    newOrder: "Novo pedido",
    confirm: "Confirmar",
    fulfill: "Expedir",
    demoLogin: "Entrar com a conta demo",
    operation: "Operação",
    catalog: "Catálogo",
    wallet: "Carteira",
    shipping: "Expedição",
    subscription: "Assinatura",
    access: "Acesso",
    trendTitle: "Receita nos últimos 14 dias",
    alertsTitle: "Alertas de estoque",
    noAlerts: "Nenhum item abaixo do limite.",
    recentOrders: "Pedidos recentes",
    seeAll: "Ver todos",
    order: "Pedido",
    status: "Status",
    total: "Total",
    when: "Quando",
    productName: "Produto",
    price: "Preço",
    stock: "Estoque",
    open: "Abrir",
    exportCsv: "Exportar CSV",
    exporting: "Exportando…",
    items: "itens",
    item: "item",
    previous: "Anterior",
    next: "Próxima",
    customer: "Cliente",
    contact: "Contato",
    city: "Cidade",
    customersCount: "clientes",
    customerCountOne: "cliente",
    ordersCount: "pedidos",
    orderCountOne: "pedido",
    currentPlan: "Plano atual",
    current: "Atual",
    invite: "Convidar",
    role: "Papel",
    active: "Ativo",
    inactive: "Inativo",
    all: "Todos",
    draft: "Rascunho",
    confirmed: "Confirmado",
    fulfilled: "Expedido",
    cancelled: "Cancelado",
  },
  en: {
    product: "OpsFlow",
    tagline: "Clear operations for retailers and distributors.",
    demoNote: "Personal demonstration project with fictional data.",
    login: "Sign in",
    signup: "Create company",
    email: "Email",
    password: "Password",
    company: "Company",
    name: "Name",
    dashboard: "Dashboard",
    inventory: "Inventory",
    customers: "Customers",
    orders: "Orders",
    billing: "Plans",
    users: "Team",
    logout: "Sign out",
    search: "Search",
    save: "Save",
    cancel: "Cancel",
    loading: "Loading…",
    empty: "Nothing here yet.",
    error: "Could not load this view.",
    retry: "Try again",
    revenue30: "Revenue 30 days",
    revenue7: "Revenue 7 days",
    orders30: "Orders 30 days",
    lowStock: "Low stock",
    customerCount: "Customers",
    newProduct: "New product",
    newCustomer: "New customer",
    newOrder: "New order",
    confirm: "Confirm",
    fulfill: "Fulfill",
    demoLogin: "Sign in with the demo account",
    operation: "Operations",
    catalog: "Catalog",
    wallet: "Accounts",
    shipping: "Fulfillment",
    subscription: "Subscription",
    access: "Access",
    trendTitle: "Revenue in the last 14 days",
    alertsTitle: "Stock alerts",
    noAlerts: "No items below the threshold.",
    recentOrders: "Recent orders",
    seeAll: "See all",
    order: "Order",
    status: "Status",
    total: "Total",
    when: "When",
    productName: "Product",
    price: "Price",
    stock: "Stock",
    open: "Open",
    exportCsv: "Export CSV",
    exporting: "Exporting…",
    items: "items",
    item: "item",
    previous: "Previous",
    next: "Next",
    customer: "Customer",
    contact: "Contact",
    city: "City",
    customersCount: "customers",
    customerCountOne: "customer",
    ordersCount: "orders",
    orderCountOne: "order",
    currentPlan: "Current plan",
    current: "Current",
    invite: "Invite",
    role: "Role",
    active: "Active",
    inactive: "Inactive",
    all: "All",
    draft: "Draft",
    confirmed: "Confirmed",
    fulfilled: "Fulfilled",
    cancelled: "Cancelled",
  },
} as const;

type Key = keyof typeof dict["pt-BR"];

const I18nContext = createContext<{
  locale: Locale;
  t: (key: Key) => string;
  toggle: () => void;
} | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("pt-BR");

  useEffect(() => {
    const stored = localStorage.getItem("opsflow.locale");
    if (stored === "en" || stored === "pt-BR") setLocale(stored);
  }, []);

  const value = useMemo(
    () => ({
      locale,
      t: (key: Key) => dict[locale][key],
      toggle: () => {
        const next = locale === "pt-BR" ? "en" : "pt-BR";
        localStorage.setItem("opsflow.locale", next);
        setLocale(next);
      },
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("I18nProvider missing");
  return ctx;
}
