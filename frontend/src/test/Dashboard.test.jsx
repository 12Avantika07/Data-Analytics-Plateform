import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Dashboard from "../pages/Dashboard";
import * as services from "../api/services";

vi.mock("../api/services");

function renderDashboard() {
  return render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>
  );
}

describe("Dashboard page", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows an empty state prompting upload when there are no datasets", async () => {
    services.getDashboardSummary.mockResolvedValue({ total_datasets: 0 });
    renderDashboard();
    expect(await screen.findByText(/no datasets yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /upload a dataset/i })).toBeInTheDocument();
  });

  it("renders real summary statistics returned by the API", async () => {
    services.getDashboardSummary.mockResolvedValue({
      total_datasets: 3,
      total_records: 15000,
      total_columns: 42,
      total_missing_values: 12,
      total_duplicate_records: 4,
      average_data_quality_score: 91.2,
      total_ml_models_trained: 2,
      recent_datasets: [],
      recent_models: [],
    });
    renderDashboard();

    expect(await screen.findByText("3")).toBeInTheDocument();
    expect(screen.getByText("15,000")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("shows an error state when the dashboard request fails", async () => {
    services.getDashboardSummary.mockRejectedValue(new Error("network error"));
    renderDashboard();
    expect(await screen.findByText(/could not load dashboard summary/i)).toBeInTheDocument();
  });
});
