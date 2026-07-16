import { Inbox } from "lucide-react";

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center text-gray-400">
      <Inbox className="h-12 w-12 mb-3 opacity-40" />
      <p className="text-base font-medium text-gray-500">{title}</p>
      {description && <p className="mt-1 text-sm">{description}</p>}
    </div>
  );
}
