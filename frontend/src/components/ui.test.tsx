import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { PageState, StatusBadge } from "./ui";

function renderUi(node: ReactNode) {
  return render(<I18nProvider>{node}</I18nProvider>);
}

describe("ui states", () => {
  it("renders a loading state", () => {
    renderUi(
      <PageState loading>
        <div>conteúdo</div>
      </PageState>,
    );
    expect(screen.getByText("Carregando…")).toBeInTheDocument();
  });

  it("renders an order status badge", () => {
    renderUi(<StatusBadge status="FULFILLED" />);
    expect(screen.getByText("Expedido")).toBeInTheDocument();
  });
});
