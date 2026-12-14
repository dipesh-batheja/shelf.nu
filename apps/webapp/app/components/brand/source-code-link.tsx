import { CodeIcon } from "lucide-react";
import { brand } from "~/config/brand";
import { tw } from "~/utils/tw";

/**
 * Offers this fork's source to everyone who uses the app over the network,
 * as the AGPL licence requires. Keep it on every layout.
 */
export function SourceCodeLink({
  className,
  iconOnly = false,
}: {
  className?: string;
  /** Show only an icon, for narrow spaces such as the collapsed sidebar */
  iconOnly?: boolean;
}) {
  return (
    <a
      href={brand.sourceCodeUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={iconOnly ? "Source code" : undefined}
      className={tw("text-xs text-gray-500 underline", className)}
    >
      {iconOnly ? <CodeIcon aria-hidden="true" className="size-4" /> : null}
      <span className={iconOnly ? "sr-only" : undefined}>Source code</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
