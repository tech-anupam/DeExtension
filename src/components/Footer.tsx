"use client";

import Icon from "@/components/Icon";

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-container">
        <div className="footer-left">
          <span className="footer-brand">DeExtension</span>
          <span className="footer-sep">&bull;</span>
          <span className="footer-desc">Universal Browser Extension Inspector &amp; Decompiler</span>
        </div>

        <div className="footer-center">
          <a
            href="https://github.com/tech-anupam/DeExtension"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-star-cta"
            title="Star DeExtension on GitHub"
          >
            <Icon name="github" size={18} className="github-svg" />
            <Icon name="star" size={16} className="star-gold" />
            <span className="footer-cta-text">Loved what we created? Star this project on GitHub</span>
            <Icon name="open_in_new" size={14} />
          </a>
        </div>

        <div className="footer-right">
          <a
            href="https://github.com/tech-anupam"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-author"
            title="tech-anupam GitHub profile"
          >
            <span>Created by tech-anupam</span>
            <Icon name="person" size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
