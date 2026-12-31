// SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WorkspacePicker from "./WorkspacePicker";
import type { WorkspaceEntry } from "./Workspace";
import { rpc } from "./rpc";

vi.mock("./rpc", () => ({ rpc: vi.fn() }));

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const starters = [
  {
    id: "transmons",
    name: "Transmons",
    description: "Superconducting transmon sample.",
    experiment: "Rabi oscillation",
    simulated: true,
    opened: false,
  },
  {
    id: "neutral-atoms",
    name: "Neutral Atoms",
    description: "Neutral atom array sample.",
    experiment: "Rydberg block",
    simulated: true,
    opened: true,
  },
];

function renderPicker() {
  return render(
    <MemoryRouter future={routerFuture}>
      <WorkspacePicker entries={[]} />
    </MemoryRouter>
  );
}

describe("WorkspacePicker starter card accessible names", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes visible action text and sample name for Open and Resume buttons", async () => {
    vi.mocked(rpc).mockImplementation(async (method) => {
      if (method === "list_starters") return starters as never;
      return [] as never;
    });

    renderPicker();

    const section = screen.getByRole("region", { name: "Simulated workspaces" });
    await within(section).findByRole("heading", { name: "Transmons" });

    const openButton = within(section).getByRole("button", { name: /Open workspace/ });
    expect(openButton).toHaveTextContent("Open workspace");
    expect(openButton).toHaveAccessibleName("Open workspace: Transmons");

    const resumeButton = within(section).getByRole("button", { name: /Resume workspace/ });
    expect(resumeButton).toHaveTextContent("Resume workspace");
    expect(resumeButton).toHaveAccessibleName("Resume workspace: Neutral Atoms");
  });

  it("keeps the Opening state accessible name aligned with its visible label", async () => {
    let finishOpen: ((entry: WorkspaceEntry) => void) | undefined;
    vi.mocked(rpc).mockImplementation(async (method) => {
      if (method === "list_starters") return [starters[0]] as never;
      if (method === "open_starter") {
        return await new Promise<WorkspaceEntry>((resolve) => {
          finishOpen = resolve;
        });
      }
      return [] as never;
    });

    const { unmount } = renderPicker();

    const section = screen.getByRole("region", { name: "Simulated workspaces" });
    await within(section).findByRole("heading", { name: "Transmons" });

    const openButton = within(section).getByRole("button", { name: /Open workspace/ });
    fireEvent.click(openButton);

    const openingButton = await within(section).findByRole("button", { name: /Opening…/ });
    expect(openingButton).toHaveTextContent("Opening…");
    expect(openingButton).toHaveAccessibleName("Opening…: Transmons");

    // Unmount before resolving so WorkspacePicker skips window.location.assign.
    unmount();
    finishOpen?.({
      id: "transmons",
      name: "Transmons",
      root: "/tmp/transmons",
      starter: "transmons",
    });
  });
});
