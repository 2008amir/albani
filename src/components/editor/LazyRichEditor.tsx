import { lazy, Suspense } from "react";

const RichEditor = lazy(() => import("@/components/editor/RichEditor").then((m) => ({ default: m.RichEditor })));

export function LazyRichEditor(props: { value: string; onChange: (html: string) => void }) {
  return <Suspense fallback={<div className="glass rounded-xl h-80 animate-pulse" />}><RichEditor {...props} /></Suspense>;
}
