import { BrowserRouter } from "react-router-dom";
import { LuxeProvider } from "./context/LuxeContext";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <LuxeProvider>
        <AppRoutes />
      </LuxeProvider>
    </BrowserRouter>
  );
}
