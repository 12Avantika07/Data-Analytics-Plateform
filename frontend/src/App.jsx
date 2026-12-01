import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Datasets from "./pages/Datasets";
import DatasetOverview from "./pages/DatasetOverview";
import DataCleaning from "./pages/DataCleaning";
import EDA from "./pages/EDA";
import Visualize from "./pages/Visualize";
import Insights from "./pages/Insights";
import MLTraining from "./pages/MLTraining";
import ModelComparison from "./pages/ModelComparison";
import Prediction from "./pages/Prediction";
import Assistant from "./pages/Assistant";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/app" element={<AppLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="datasets" element={<Datasets />} />
            <Route path="datasets/:id" element={<DatasetOverview />} />
            <Route path="datasets/:id/clean" element={<DataCleaning />} />
            <Route path="datasets/:id/eda" element={<EDA />} />
            <Route path="datasets/:id/visualize" element={<Visualize />} />
            <Route path="datasets/:id/insights" element={<Insights />} />
            <Route path="datasets/:id/ml" element={<MLTraining />} />
            <Route path="datasets/:id/assistant" element={<Assistant />} />
            <Route path="visualize" element={<Datasets />} />
            <Route path="insights" element={<Datasets />} />
            <Route path="ml" element={<Datasets />} />
            <Route path="models" element={<ModelComparison />} />
            <Route path="models/:id" element={<Prediction />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="reports" element={<Reports />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
