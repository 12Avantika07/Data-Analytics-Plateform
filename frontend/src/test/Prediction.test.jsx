import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Prediction from "../pages/Prediction";
import * as services from "../api/services";

vi.mock("../api/services");
vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

function renderPrediction() {
  return render(
    <MemoryRouter initialEntries={["/app/models/7"]}>
      <Routes>
        <Route path="/app/models/:id" element={<Prediction />} />
      </Routes>
    </MemoryRouter>
  );
}

const mockModel = {
  id: 7,
  best_model_name: "Random Forest Regressor",
  problem_type: "regression",
  target_column: "salary",
  feature_columns: ["years_experience", "department"],
  feature_importance: { years_experience: 0.8, department: 0.2 },
};

describe("Prediction page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.getModel.mockResolvedValue(mockModel);
  });

  it("renders an input field for every feature column of the trained model", async () => {
    renderPrediction();
    await waitFor(() => expect(services.getModel).toHaveBeenCalledWith("7"));
    expect(await screen.findByText(/years_experience/i)).toBeInTheDocument();
    expect(screen.getByText(/department/i)).toBeInTheDocument();
  });

  it("submits entered feature values and displays the prediction result", async () => {
    services.predict.mockResolvedValue({
      model_used: "Random Forest Regressor",
      problem_type: "regression",
      result: { prediction: 82345.5 },
    });
    renderPrediction();

    await screen.findByText(/years_experience/i);
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "10" } });

    fireEvent.click(screen.getByRole("button", { name: /predict/i }));

    await waitFor(() =>
      expect(services.predict).toHaveBeenCalledWith(
        expect.objectContaining({ model_id: 7 })
      )
    );
    expect(await screen.findByText(/82345.5|82,345.5/)).toBeInTheDocument();
  });
});
