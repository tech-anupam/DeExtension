"use client";
export default function LoadingOverlay({ visible, text }: { visible: boolean; text: string }) {
  return (
    <div className={`loading-overlay ${visible ? "visible" : ""}`}>
      <div className="spinner" />
      <span className="loading-text">{text}</span>
    </div>
  );
}
