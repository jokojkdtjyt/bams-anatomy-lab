import React from "react";
import ReactDOM from "react-dom/client";
import "./lib/theme";
import App from "./App";
import "./index.css";

/** Never leave a blank page: say what happened and offer a way back. */
class Safe extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="library"><h1 className="title">Something went wrong</h1><p className="lead">Reload the page to continue.</p>
      <button className="btn" onClick={() => window.location.reload()}>Reload</button></main>;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Safe><App /></Safe>
  </React.StrictMode>,
);
