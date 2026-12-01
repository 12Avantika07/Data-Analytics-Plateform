import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Visualize from "../pages/Visualize";
import * as services from "../api/services";

vi.mock("../api/services");

function renderVisualize() {
  return render(
    <MemoryRouter initialEntries={["/app/datasets/1/visualize"]}>
      <Routes>
        <Route path="/app/datasets/:id/visualize" element={<Visualize />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Visualization Studio page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.getDataset.mockResolvedValue({ id: 1, name: "sales_data.csv" });
    services.previewDataset.mockResolvedValue({
      columns: ["region", "revenue"],
      columns_meta: {
        region: { inferred_type: "categorical" },
        revenue: { inferred_type: "numeric" },
      },
    });
  });

  it("loads auto-visualize suggestions and lets the user pick a chart type", async () => {
    services.autoVisualize.mockResolvedValue({
      numeric_columns: ["revenue"],
      categorical_columns: ["region"],
      suggested_charts: [
        { chart_type: "bar", x_column: "region", y_column: "revenue", reason: "Category vs numeric comparison" },
      ],
    });
    services.buildChart.mockResolvedValue({ data: [{ region: "East", revenue: 1000 }] });

    renderVisualize();

    await waitFor(() => expect(services.autoVisualize).toHaveBeenCalledWith("1"));
    expect(await screen.findByText(/category vs numeric comparison/i)).toBeInTheDocument();
    expect(screen.getByText(/chart builder/i)).toBeInTheDocument();
  });

  it("calls buildChart with the correct dataset id and chart config", async () => {
    services.autoVisualize.mockResolvedValue({
      numeric_columns: ["revenue"],
      categorical_columns: ["region"],
      suggested_charts: [{ chart_type: "bar", x_column: "region", y_column: "revenue", reason: "test" }],
    });
    services.buildChart.mockResolvedValue({ data: [] });

    renderVisualize();

    await waitFor(() => expect(services.buildChart).toHaveBeenCalled());
    expect(services.buildChart).toHaveBeenCalledWith("1", expect.objectContaining({ chart_type: "bar" }));
  });
});
