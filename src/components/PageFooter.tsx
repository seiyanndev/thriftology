import type { ReactNode } from "react";

export function PageFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="page-footer">
      <span>{children}</span>
      <span>Thriftology <span className="footer-dot">·</span> Preview</span>
    </footer>
  );
}
