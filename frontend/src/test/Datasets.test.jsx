import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Datasets from "../pages/Datasets";
import * as services from "../api/services";

vi.mock("../api/services");
vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

function renderDatasets() {
  return render(
    <MemoryRouter>
      <Datasets />
    </MemoryRouter>
  );
}

describe("Datasets (upload) page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows an empty state when the user has no datasets", async () => {
    services.listDatasets.mockResolvedValue([]);
    renderDatasets();
    expect(await screen.findByText(/no datasets uploaded/i)).toBeInTheDocument();
  });

  it("renders the drag-and-drop upload zone", async () => {
    services.listDatasets.mockResolvedValue([]);
    renderDatasets();
    expect(screen.getByText(/drag & drop your csv or excel file here/i)).toBeInTheDocument();
  });

  it("lists uploaded datasets returned from the API with real stats", async () => {
    services.listDatasets.mockResolvedValue([
      {
        id: 1,
        name: "sales_data.csv",
        n_rows: 500,
        n_columns: 7,
        missing_values: 3,
        duplicate_rows: 0,
        data_quality_score: 97.5,
        status: "uploaded",
      },
    ]);
    renderDatasets();
    expect(await screen.findByText("sales_data.csv")).toBeInTheDocument();
    expect(screen.getByText(/500 × 7/)).toBeInTheDocument();
  });

  it("uploads a valid CSV file via the file input and calls the API", async () => {
    services.listDatasets.mockResolvedValue([]);
    services.uploadDataset.mockResolvedValue({ id: 42, name: "test.csv" });
    renderDatasets();

    await waitFor(() => expect(services.listDatasets).toHaveBeenCalled());

    const file = new File(["a,b\n1,2"], "test.csv", { type: "text/csv" });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(services.uploadDataset).toHaveBeenCalled());
    expect(services.uploadDataset.mock.calls[0][0].name).toBe("test.csv");
  });
});
