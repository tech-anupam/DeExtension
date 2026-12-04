"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showStack, setShowStack] = useState(false);

  useEffect(() => {
    console.error("Runtime error caught by boundary:", error);
  }, [error]);

  return (
    <div className="error-boundary-wrapper">
      <div className="error-card">
        <div className="error-icon-circle">
          <Icon name="report" size={32} />
        </div>

        <div className="error-badge">Application Error</div>

        <h2 className="error-title">An unexpected error occurred</h2>
        <p className="error-subtitle">
          DeExtension encountered an issue while processing this view. You can retry the action or return to the home inspector.
        </p>

        <div className="error-message-box">
          <code>{error.message || "Unknown client runtime error."}</code>
          {error.digest && <span className="error-digest">Digest: {error.digest}</span>}
        </div>

        <div className="error-actions">
          <button className="btn-filled" onClick={() => reset()}>
            <Icon name="refresh" size={18} />
            <span>Try Again</span>
          </button>
          <Link href="/" className="btn-tonal">
            <Icon name="home" size={18} />
            <span>Return to Inspector</span>
          </Link>
          <button
            className="btn-outlined"
            onClick={() => setShowStack(!showStack)}
          >
            <Icon name={showStack ? "expand_less" : "bug_report"} size={18} />
            <span>{showStack ? "Hide Technical Details" : "Show Technical Details"}</span>
          </button>
        </div>

        {showStack && error.stack && (
          <pre className="error-stack-trace">{error.stack}</pre>
        )}
      </div>
    </div>
  );
}
