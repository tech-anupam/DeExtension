import Link from "next/link";
import Icon from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="error-boundary-wrapper">
      <div className="error-card">
        <div className="error-icon-circle not-found-circle">
          <Icon name="travel_explore" size={32} />
        </div>

        <div className="error-badge not-found-badge">404 Not Found</div>

        <h2 className="error-title">Page or Resource Not Found</h2>
        <p className="error-subtitle">
          The requested route, extension package, or file could not be located in this session.
        </p>

        <div className="error-actions">
          <Link href="/" className="btn-filled">
            <Icon name="home" size={18} />
            <span>Return to Inspector</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
