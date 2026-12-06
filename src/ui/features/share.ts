import { notify } from "@ui/ds";

/** Copy a share link, falling back to a prompt where the clipboard is blocked. */
export async function copyShareLink(
  url: string | null
): Promise<"copied" | "prompted" | "nothing"> {
  if (!url) {
    notify({
      tone: "warning",
      title: "Nothing to share yet",
      description: "Add a reference city first.",
    });
    return "nothing";
  }
  try {
    await navigator.clipboard.writeText(url);
    notify({
      tone: "success",
      title: "Share link copied",
      description: "Anyone with the link sees this view in their own time.",
    });
    return "copied";
  } catch {
    window.prompt("Copy this link to share the current view:", url);
    return "prompted";
  }
}
