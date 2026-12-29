import "@fontsource-variable/schibsted-grotesk";
import { createRoot } from "react-dom/client";
import { Presentacion } from "./presentacion.tsx";
import "./estilos.css";

createRoot(document.getElementById("root")!).render(<Presentacion />);
