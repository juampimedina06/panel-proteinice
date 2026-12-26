import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Only visible on paper: the print stylesheet hides the panel and shows this instead. */
export function PrintSheet({ children }: { children: ReactNode }) {
  return createPortal(<div className="print-sheet">{children}</div>, document.body);
}
