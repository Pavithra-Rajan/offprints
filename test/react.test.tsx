import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { PaperStack } from "../src/react";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const papers = [{ label: "Clocks", papers: [{ title: "Time", url: "https://example.com/time" }, { title: "Order" }] }];
const position = () => document.querySelector(".ps-position")!.textContent;

test.each(["pile", "fan"] as const)("%s: steps, wraps and picks", (display) => {
  render(<PaperStack source={papers} display={display} />);
  expect(position()).toBe("1 / 3");
  fireEvent.click(screen.getByLabelText("Previous sheet"));
  expect(position()).toBe("3 / 3");
  fireEvent.click(screen.getByLabelText("Time"));
  expect(position()).toBe("2 / 3");
  expect(screen.getByRole("link").getAttribute("href")).toBe("https://example.com/time");
});

test("arrow keys only work inside the stack unless globalKeys is set", () => {
  const { rerender } = render(<PaperStack source={papers} />);
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(position()).toBe("1 / 3");
  fireEvent.keyDown(screen.getByLabelText("Next sheet"), { key: "ArrowRight" });
  expect(position()).toBe("2 / 3");
  rerender(<PaperStack source={papers} globalKeys />);
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(position()).toBe("3 / 3");
});

test("an inline source is fetched once, and a new one starts at the top", async () => {
  const fetch = vi.fn(async () => new Response(JSON.stringify(papers)));
  vi.stubGlobal("fetch", fetch);
  const { rerender } = render(<PaperStack source="/a.json" />);
  expect(screen.getByRole("status")).toBeTruthy();
  await screen.findByLabelText("Next sheet");
  fireEvent.click(screen.getByLabelText("Previous sheet"));
  rerender(<PaperStack source="/a.json" />);
  expect(fetch).toHaveBeenCalledTimes(1);
  rerender(<PaperStack source={[{ title: "Only" }]} />);
  expect(position()).toBe("1 / 2");
});

test("shows errors and empty lists", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
  render(<PaperStack source="/a.json" renderError={(e) => e.message} />);
  expect((await screen.findByRole("alert")).textContent).toContain("500");
  render(<PaperStack source={[]} />);
  expect(screen.getByText("No papers yet.")).toBeTruthy();
});

test("a list renders on the server", () => {
  expect(renderToString(<PaperStack source={papers} />)).toContain("Order");
});
