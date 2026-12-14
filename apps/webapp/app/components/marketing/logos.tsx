import { brand } from "~/config/brand";
import { config } from "~/config/shelf.config";
import { tw } from "~/utils/tw";

const LOGO_ALT = `${brand.name} logo`;

/** The configured logo, falling back to the brand's own */
const logoPath = config.logoPath ?? brand.logoPath;

/**
 * Logo shown in the sidebar: the symbol when minimized, else the full logo
 */
export const ShelfSidebarLogo = ({ minimized }: { minimized: boolean }) => (
  <img
    src={minimized ? logoPath.symbol : logoPath.fullLogo}
    alt={LOGO_ALT}
    className="mx-1.5 inline h-[32px] transition duration-150 ease-linear"
  />
);

/**
 * Logo shown in the header for mobile screen sizes
 */
export const ShelfMobileLogo = () => (
  <img src={logoPath.fullLogo} alt={LOGO_ALT} className="h-full" />
);

/**
 * Square symbol
 */
export const ShelfSymbolLogo = ({ className }: { className?: string }) => (
  <img
    src={logoPath.symbol}
    alt={LOGO_ALT}
    className={tw("mx-auto mb-2 size-12", className)}
  />
);

/**
 * Full logo
 */
export const ShelfFullLogo = ({ className }: { className?: string }) => (
  <img src={logoPath.fullLogo} alt={LOGO_ALT} className={tw(className)} />
);
