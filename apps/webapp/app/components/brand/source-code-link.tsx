import { brand } from "~/config/brand";
import { tw } from "~/utils/tw";

/**
 * Offers this fork's source to everyone who uses the app over the network,
 * as the AGPL licence requires. Keep it on every layout.
 */
export function SourceCodeLink({ className }: { className?: string }) {
  return (
    <a
      href={brand.sourceCodeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={tw("text-xs text-gray-500 underline", className)}
    >
      Source code
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
