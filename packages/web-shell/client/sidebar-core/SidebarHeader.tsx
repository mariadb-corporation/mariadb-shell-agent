/**
 * @license
 * Copyright 2026 Qwen Team
 * Copyright (c) 2026, MariaDB plc.
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, type ReactNode } from 'react';
import { useBrand, useBrandName } from '../brandContext';
import type { WebShellTheme } from '../themeContext';
import styles from '../components/sidebar/WebShellSidebar.module.css';

function IconQwenLogo(_props: { theme: WebShellTheme }) {
  return (
    <img
      data-testid="qwen-brand-mark"
      src="data:image/png;base64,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"
      alt=""
      aria-hidden="true"
    />
  );
}

function BrandLogoImage({
  dataUri,
  theme,
}: {
  dataUri: string;
  theme: WebShellTheme;
}) {
  // A data URI the browser cannot decode (malformed XML, an xmlns-less root)
  // fires `error` and otherwise leaves a blank 28x28 box where the product mark
  // was. Fall back to the built-in mark — the same outcome a daemon-rejected
  // logo produces — instead of rendering nothing. But warn first: this is the
  // one failure the daemon's checks cannot see (it validates the root tag
  // only, never parses the body), so without a signal the white-labeled shell
  // silently shows the built-in mark beside the operator's own name forever.
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <IconQwenLogo theme={theme} />;
  }
  return (
    <img
      src={dataUri}
      alt=""
      onError={() => {
        console.warn(
          '[web-shell] brand logo could not be rendered; falling back to the built-in mark',
        );
        setFailed(true);
      }}
    />
  );
}

export interface SidebarHeaderProps {
  leading?: ReactNode;
  /** Host-provided replacement for the whole brand row content. */
  brandingRender?: () => ReactNode;
  theme: WebShellTheme;
  showBrandName: boolean;
  /** Host controls rendered on the trailing side (activity, search, …). */
  actions?: ReactNode;
}

/**
 * Shared sidebar brand header row. Brand identity resolves through the
 * backend-free brand context; a host may replace the row content entirely or
 * append its own actions.
 */
export function SidebarHeader({
  leading,
  brandingRender,
  theme,
  showBrandName,
  actions,
}: SidebarHeaderProps) {
  const brand = useBrand();
  const brandName = useBrandName();
  return (
    <div className={styles.topRow}>
      {leading}
      {brandingRender ? (
        brandingRender()
      ) : (
        <>
          <span className={styles.brandLogo} aria-hidden="true">
            {brand.logo ||
              (brand.logoDataUri ? (
                // `key` remounts on a new URI: after one decode
                // failure, the failed state must not stick to the
                // next logo.
                <BrandLogoImage
                  key={brand.logoDataUri}
                  dataUri={brand.logoDataUri}
                  theme={theme}
                />
              ) : (
                <IconQwenLogo theme={theme} />
              ))}
          </span>
          {showBrandName && (
            <span className={styles.brandName}>{brandName}</span>
          )}
        </>
      )}
      <div className={styles.topRowActions}>{actions}</div>
    </div>
  );
}
