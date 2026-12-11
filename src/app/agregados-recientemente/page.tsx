import { RecentAdditions } from "../../components/recent-additions";
import { SiteShell } from "../../components/site-shell";
import { labels } from "../../lib/labels";
import { pageMetadata } from "../../lib/metadata";
import { recentAdditionsPath } from "../../lib/paths";

export const metadata = pageMetadata(recentAdditionsPath, labels.recentlyAdded);

export default function Page() {
  return (
    <SiteShell>
      <h1>{labels.recentlyAdded}</h1>
      <p>{labels.recentAdditionsDescription}</p>
      <RecentAdditions />
    </SiteShell>
  );
}
