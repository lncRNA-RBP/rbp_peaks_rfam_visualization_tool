import { BrowserRouter, Route, Routes } from "react-router-dom";
import SearchPage from "./pages/SearchPage";
import RbpPage from "./pages/RbpPage";
import FamilyPage from "./pages/FamilyPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/rbp/:rbpName" element={<RbpPage />} />
        <Route
          path="/rbp/:rbpName/family/:accession"
          element={<FamilyPage />}
        />
      </Routes>
    </BrowserRouter>
  );
}
