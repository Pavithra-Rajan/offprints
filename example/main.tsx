import { createRoot } from "react-dom/client";
import { PaperStack } from "../src/react";
import type { PaperSource } from "../src/react";
import "../src/styles.css";
import papers from "./public/papers.json";

const params = new URLSearchParams(location.search);
const theme = (params.get("theme") as "light" | "dark" | "auto" | null) ?? "light";
if (theme !== "auto") document.documentElement.style.colorScheme = theme; // match the page to the stack

const sources: Record<string, PaperSource> = {
  list: papers,
  file: "/papers.json",
  zotero: { type: "zotero", userId: 475425 }, // Zotero's own public demo library
};

createRoot(document.getElementById("root")!).render(
  <PaperStack
    source={sources[params.get("source") ?? "list"]}
    display={params.get("display") === "fan" ? "fan" : "pile"}
    theme={theme}
  />,
);
