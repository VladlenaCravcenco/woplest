import { useLayoutEffect, useRef } from "react";
// Temporary bridge for existing native controls (dictation, files and sync).
export function DomNode({ node }: { node: Node | null }) {
  const host = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (node) host.current?.replaceChildren(node);
  }, [node]);
  return node ? <span style={{ display: "contents" }} ref={host} /> : null;
}
