import { PrivacyContent } from "../../components/privacy-content";
import { SiteShell } from "../../components/site-shell";
import { pageMetadata } from "../../lib/metadata";
import { privacyPath } from "../../lib/paths";
import { labels } from "../../lib/labels";

export const metadata = pageMetadata(privacyPath, labels.privacy);

export default function Page() {
  return (
    <SiteShell>
      <PrivacyContent />
    </SiteShell>
  );
}
