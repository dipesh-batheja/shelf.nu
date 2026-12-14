/**
 * THis is the text version of the onboarding email
 */
import { brand } from "~/config/brand";
export const onboardingEmailText = ({
  firstName,
}: {
  firstName: string;
}) => `Hi ${firstName},

Thrilled to have you on board at ${brand.name}! We're excited to learn more about how you manage your assets.

How do you plan to use ${brand.name}?

What features are essential for you in an asset management system?

Feel free to hit reply and share anything on your mind.

${brand.emailSignOff}
`;
