// @vitest-environment jsdom
import axe from "axe-core";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../src/App";
import "../../src/styles/tokens.css";
import "../../src/styles/global.css";

function enterIdentifiers(value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name: /CIN or LLPIN identifiers/ }), {
    target: { value },
  });
}

describe("CIN / LLPIN checker", () => {
  it("starts with the format guide and gives a neutral prompt for blank submit", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "A clear read on every character." })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getByRole("status")).toHaveTextContent("Paste at least one CIN or LLPIN");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("checks identifiers, shows errors before expansion, and expands all six CIN segments", () => {
    const { container } = render(<App />);
    enterIdentifiers("L17110MH1973PLC019786\nL17110XX1973PLC019786");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));
    const desktop = within(container.querySelector(".desktop-results")!);

    expect(desktop.getByText("Valid")).toBeVisible();
    expect(desktop.getByText(/unknown state\/UT code "XX"/i)).toBeVisible();
    fireEvent.click(desktop.getAllByRole("button", { name: "View breakdown" })[0]!);

    expect(desktop.getByRole("heading", { name: "Read the segments" })).toBeVisible();
    expect(desktop.getAllByRole("region", { name: /positions/ })).toHaveLength(6);
  });

  it("shows the concise format and privacy note only beneath input and above results", () => {
    render(<App />);
    enterIdentifiers("AAA-0001");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getAllByText(/Format validation only — nothing is uploaded\./)).toHaveLength(2);
  });

  it("extracts CIN and LLPIN values from spreadsheet names and labels", () => {
    const { container } = render(<App />);
    enterIdentifiers(
      "Reliance Industries Limited\tL17110MH1973PLC019786\nCIN: L17110MH1973PLC019786\nLLPIN AAA-1234",
    );
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getByRole("status")).toHaveTextContent("3 entries checked");
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(3);
    expect(container.querySelector(".desktop-results")).not.toHaveTextContent(
      "Reliance Industries",
    );
  });

  it("keeps a broken CIN prefix as an invalid row before a valid same-line LLPIN", () => {
    const { container } = render(<App />);
    enterIdentifiers("L17110MH197 AAA-1234");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getByRole("status")).toHaveTextContent("2 entries checked");
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(2);
    expect(container.querySelector(".desktop-results")).toHaveTextContent("L17110MH197");
    expect(container.querySelector(".desktop-results")).toHaveTextContent("Invalid");
  });

  it("shows a non-invalidating warning for valid identifiers extracted from company text", () => {
    const { container } = render(<App />);
    enterIdentifiers("Reliance Industries L17110MH1973PLC019786");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(container.querySelector(".desktop-results")).toHaveTextContent("Valid with warning");
    expect(container.querySelector(".desktop-results")).toHaveTextContent(
      "Identifier extracted from surrounding text",
    );
  });

  it("keeps a broken CIN prefix as an invalid row before a valid same-line LLPIN", () => {
    const { container } = render(<App />);
    enterIdentifiers("L17110MH197 AAA-1234");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getByRole("status")).toHaveTextContent("2 entries checked");
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(2);
    expect(container.querySelector(".desktop-results")).toHaveTextContent("L17110MH197");
    expect(container.querySelector(".desktop-results")).toHaveTextContent("Invalid");
  });

  it("shows a non-invalidating warning for valid identifiers extracted from company text", () => {
    const { container } = render(<App />);
    enterIdentifiers("Reliance Industries L17110MH1973PLC019786");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(container.querySelector(".desktop-results")).toHaveTextContent("Valid with warning");
    expect(container.querySelector(".desktop-results")).toHaveTextContent(
      "Identifier extracted from surrounding text",
    );
  });

  it("filters the list and marks results stale after editing the input", () => {
    const { container } = render(<App />);
    enterIdentifiers("L17110MH1973PLC019786\nL17110XX1973PLC019786");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));
    fireEvent.click(screen.getByRole("button", { name: /Invalid/ }));
    const desktop = within(container.querySelector(".desktop-results")!);

    expect(desktop.getByText(/unknown state\/UT code "XX"/i)).toBeVisible();
    enterIdentifiers("AAA-0001");
    expect(screen.getByText(/out of date/i)).toBeVisible();
  });

  it("filters warning and duplicate entries independently", () => {
    const { container } = render(<App />);
    enterIdentifiers(
      "U17110MH1973PLC000123\nL17110MH1973PTC000000\nL17110XX1973PLC019786\nAAA-0001\nAAA-0001",
    );
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    fireEvent.click(screen.getByRole("button", { name: /With warnings/ }));
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(1);
    expect(container.querySelector(".desktop-results")).toHaveTextContent("Valid with warning");

    fireEvent.click(screen.getByRole("button", { name: /Duplicates/ }));
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(1);
    expect(container.querySelector(".desktop-results")).toHaveTextContent("Duplicate of line 4");
  });

  it("labels duplicates with the original source line instead of the entry index", () => {
    const { container } = render(<App />);
    enterIdentifiers("AAA-0001,BBB-0001\nBBB-0001");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));
    fireEvent.click(screen.getByRole("button", { name: /Duplicates/ }));

    expect(container.querySelector(".desktop-results")).toHaveTextContent("Duplicate of line 1");
    expect(container.querySelector(".desktop-results")).not.toHaveTextContent(
      "Duplicate of entry 2",
    );
  });

  it("paginates large lists instead of rendering all 5,000 entries", () => {
    const { container } = render(<App />);
    enterIdentifiers(Array.from({ length: 5_000 }, () => "AAA-0001").join("\n"));
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    const pageNavigation = screen.getByRole("navigation", { name: "Result pages" });
    expect(pageNavigation).toHaveTextContent("Page 1 of 100");
    expect(container.querySelectorAll(".desktop-results tbody > .result-row")).toHaveLength(50);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(pageNavigation).toHaveTextContent("Page 2 of 100");
  });

  it("refuses more than 10,000 entries without replacing prior results", () => {
    const { container } = render(<App />);
    enterIdentifiers("AAA-0001");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));
    enterIdentifiers(Array.from({ length: 10_001 }, () => "AAA-0001").join("\n"));
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    expect(screen.getByRole("alert")).toHaveTextContent("The limit is 10,000");
    expect(screen.getByText(/out of date/i)).toBeVisible();
    expect(container.querySelector(".desktop-results .result-identifier")).toHaveTextContent(
      "AAA-0001",
    );
  });

  it("clears the input, results, and stale state", () => {
    render(<App />);
    enterIdentifiers("AAA-0001");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.queryByRole("heading", { name: "Your results" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /CIN or LLPIN identifiers/ })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "A clear read on every character." })).toBeVisible();
  });

  it("has no WCAG 2.1 A/AA accessibility violations on the results view", async () => {
    const { container } = render(<App />);
    enterIdentifiers("L17110MH1973PLC019786\nL17110XX1973PLC019786");
    fireEvent.click(screen.getByRole("button", { name: "Check identifiers" }));

    const { violations } = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    expect(violations).toEqual([]);
  });
});
