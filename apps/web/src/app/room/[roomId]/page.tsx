import { RoomWorkspace } from "@/components/RoomWorkspace";

export default function RoomPage({ params }: { params: { roomId: string } }) {
  return <RoomWorkspace roomId={params.roomId} />;
}
