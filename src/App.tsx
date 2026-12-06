import { render } from "solid-js/web";
import { ErrorBoundary } from "solid-js";
import { App } from "./pages/Practice";
import "./styles/tailwind.css";
import "./styles/main.scss";
render(
  () => (
    <ErrorBoundary
      fallback={
        <main>
          Practice could not load.{" "}
          <button class="btn" onClick={() => location.reload()}>
            Reload
          </button>
        </main>
      }
    >
      <App />
    </ErrorBoundary>
  ),
  document.getElementById("app")!,
);
