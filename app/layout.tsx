import type { Metadata } from "next";
import "@uswds/uswds/css/uswds.min.css";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "School Bond Transparency (prototype)", template: "%s · School Bond Transparency (prototype)" },
  description: "Prototype of a statewide database of Texas school district and charter bonds, tax rates, elections and capital projects. All data shown is fictional.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="usa-skipnav" href="#main">Skip to main content</a>
        <div className="prototype-banner" role="note">
          <strong>Prototype with fictional data.</strong> This is a demonstration built by Miami Solutions LLC. It is not a Texas Education Agency website, and no district, charter or figure shown is real.
        </div>
        <header className="usa-header usa-header--basic">
          <div className="usa-nav-container">
            <div className="usa-navbar">
              <div className="usa-logo"><em className="usa-logo__text"><a href="/">School Bond Transparency</a></em></div>
            </div>
            <nav aria-label="Primary" className="usa-nav">
              <ul className="usa-nav__primary usa-accordion">
                <li className="usa-nav__primary-item"><a className="usa-nav-link" href="/">Find an LEA</a></li>
                <li className="usa-nav__primary-item"><a className="usa-nav-link" href="/data">Download data</a></li>
                <li className="usa-nav__primary-item"><a className="usa-nav-link" href="/faq">FAQ</a></li>
                <li className="usa-nav__primary-item"><a className="usa-nav-link" href="/submit">LEA submission</a></li>
                <li className="usa-nav__primary-item"><a className="usa-nav-link" href="/review">Agency review</a></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="grid-container padding-bottom-6">{children}</main>
        <footer className="usa-footer usa-footer--slim">
          <div className="grid-container padding-y-2 font-body-3xs">
            Prototype for Texas Education Code §45.114 reporting. Source code and ERD in the project repository. Fictional sample data only.
          </div>
        </footer>
      </body>
    </html>
  );
}
