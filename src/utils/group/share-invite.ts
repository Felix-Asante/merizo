import { toast } from "sonner";
import { getJoinPath } from "./join-path";

/** Opens the share menu on phones, and copies the link elsewhere. */
export async function shareInvite(groupName: string, code: string) {
  const url = `${window.location.origin}${getJoinPath(code)}`;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;

  if (isTouch && navigator.share) {
    try {
      await navigator.share({
        title: `Join ${groupName}`,
        text: `Join "${groupName}" on Merizo to share expenses`,
        url,
      });
      return;
    } catch (error) {
      // They closed the menu
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    toast.success("Invite link copied!");
  } catch {
    toast.error("Couldn't copy the link. Copy the group code instead.");
  }
}
