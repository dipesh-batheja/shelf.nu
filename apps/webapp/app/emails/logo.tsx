import { Img } from "@react-email/components";
import { brand } from "~/config/brand";
import { config } from "~/config/shelf.config";
import { SERVER_URL } from "~/utils/env";

export function LogoForEmail() {
  const logoPath = config.logoPath ?? brand.logoPath;
  return (
    <div style={{ margin: "0 auto", display: "flex" }}>
      <Img
        src={`${SERVER_URL}${logoPath.fullLogo}`}
        alt={`${brand.name} logo`}
        width="auto"
        height="32"
        style={{ marginRight: "6px", width: "auto", height: "32px" }}
      />
    </div>
  );
}
