import CollabCanvas from "@/components/CollabCanvas";
import { TeamCanvasProvider } from "@/components/TeamCanvasProvider";

export default async function TeamPage({ params }) {
  const resolvedParams = await params;
  const teamId = resolvedParams.teamId;

  return (
    <TeamCanvasProvider teamId={teamId}>
      <CollabCanvas teamId={teamId} />
    </TeamCanvasProvider>
  );
}
