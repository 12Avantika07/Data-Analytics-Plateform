import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "../pages/Login";
import { AuthProvider } from "../context/AuthContext";
import * as services from "../api/services";

vi.mock("../api/services");

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("Login page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    services.getMe.mockResolvedValue(null);
  });

  it("renders email and password fields and submit button", () => {
    renderLogin();
    expect(screen.getByPlaceholderText(/you@example.com/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("••••••••")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });

  it("calls the login API with entered credentials on submit", async () => {
    services.loginUser.mockResolvedValue({
      access_token: "fake-jwt-token",
      user: { id: 1, email: "demo@example.com", full_name: "Demo" },
    });
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: { value: "demo@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /log in/i }));

    await waitFor(() => {
      expect(services.loginUser).toHaveBeenCalledWith({
        email: "demo@example.com",
        password: "password123",
      });
    });
    expect(localStorage.getItem("dap_token")).toBe("fake-jwt-token");
  });

  it("shows an error message when login fails", async () => {
    services.loginUser.mockRejectedValue({
      response: { data: { detail: "Invalid credentials" } },
    });
    renderLogin();

    fireEvent.change(screen.getByPlaceholderText(/you@example.com/i), {
      target: { value: "wrong@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /log in/i }));

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });
});
