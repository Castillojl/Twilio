import Dialer from "@/components/Dialer";
import { getCallerIds } from "@/lib/callerIds";

export default function Home() {
  return <Dialer callerIds={getCallerIds()} />;
}
