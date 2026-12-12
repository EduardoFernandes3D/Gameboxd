"use client";

import { useTransition } from "react";
import { deleteLog } from "@/app/actions";

export function DeleteLogButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => {
        if (confirm("Delete this diary entry?")) start(() => deleteLog(id));
      }}
      disabled={pending}
      className="self-start text-xs text-muted opacity-0 transition group-hover:opacity-100 hover:text-like"
    >
      Delete
    </button>
  );
}
