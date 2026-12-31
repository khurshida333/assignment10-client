// client/src/components/layout/SiteLayout.jsx
import { Component } from "react";
import { Outlet } from "react-router-dom";
import { AiChatWidget } from "../ai/AiChatWidget.jsx";
import { ErrorState } from "../feedback/StateViews.jsx";
import { FloatingNotificationBox } from "../notifications/FloatingNotificationBox.jsx";
import { Footer } from "./Footer.jsx";
import { Navbar } from "./Navbar.jsx";

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <ErrorState
            title="This page could not be displayed"
            message={this.state.error.message}
            onRetry={() => this.setState({ error: null })}
          />
        </main>
      );
    }
    return this.props.children;
  }
}

export function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <Navbar />
      <div className="flex-1">
        <RouteErrorBoundary>
          <Outlet />
        </RouteErrorBoundary>
      </div>
      <Footer />
      <FloatingNotificationBox />
      <AiChatWidget />
    </div>
  );
}