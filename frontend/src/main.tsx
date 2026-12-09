import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Sessao } from "./Sessao";
import { RootApp } from "./RootApp";
import "./styles.css";
import "./excel-view.css";
import "./botoes-ornamentados.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Sessao><RootApp /></Sessao>
  </StrictMode>,
);
