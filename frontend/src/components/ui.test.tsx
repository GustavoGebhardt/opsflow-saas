import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PageState, StatusBadge } from "./ui";

afterEach(() => localStorage.clear());

describe("ui states", () => {
  it("renders a loading state", () => {
    render(
      <PageState loading>
        <div>conteúdo</div>
      </PageState>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Carregando…");
    expect(screen.queryByText("conteúdo")).not.toBeInTheDocument();
  });

  it("names the status next to its square", () => {
    render(<StatusBadge status="FULFILLED" />);
    expect(screen.getByText("Expedido").querySelector(".square")).toBeInTheDocument();
  });

  it("follows the stored language", () => {
    localStorage.setItem("opsflow.locale", "en");
    render(<StatusBadge status="CONFIRMED" />);
    expect(screen.getByText("To ship")).toBeInTheDocument();
  });
});
