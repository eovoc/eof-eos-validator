import { HashRouter, Routes, Route } from "react-router-dom";
import "./App.css";
import NavBar from "./components/NavBar";
import OgcValidatorPage from "./pages/OgcValidatorPage";
import StacConverterPage from "./pages/StacConverterPage";
import SettingsPage from "./pages/SettingsPage";
import { JsonFileProvider } from "./context/JsonFileContext";
import { SettingsProvider } from "./context/SettingsContext";

export default function App() {
  return (
    <JsonFileProvider>
      <SettingsProvider>
        <HashRouter>
          <NavBar />
          <div className="app">
            <Routes>
              <Route path="/" element={<OgcValidatorPage />} />
              <Route path="/converter" element={<StacConverterPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </div>
        </HashRouter>
      </SettingsProvider>
    </JsonFileProvider>
  );
}
