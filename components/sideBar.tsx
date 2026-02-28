import { UserButton } from "@clerk/nextjs";
import { formatTimestamp } from "./timeFormat";
import { ConvexUser } from "./types";

export default function Sidebar({ 
  others, 
  filtered, 
  filter, 
  setFilter, 
  onSelect, 
  emptyLabelNoUsers, 
  emptyLabelNoResults 
}: any) {
  return (
    <div className="flex h-full flex-col">
      {/* header & search */}
      <div className="border-b border-gray-200 p-3">
        <h2 className="mb-3 px-1 font-semibold text-gray-800">Messages</h2>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search users..."
          className="flex-1 rounded-md border border-gray-300 bg-slate-100 px-3 py-2 text-sm text-gray-900 placeholder-gray-500 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/10"
        />
      </div>

      <div className="flex-1 overflow-auto p-2">
        {/* loading state */}
        {!others ? (
          <div className="space-y-3 p-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex w-full items-center gap-3 rounded-md px-2 py-1">
                <div className="skeleton h-9 w-9 shrink-0 rounded bg-gray-200"></div>
                <div className="flex flex-1 flex-col gap-2">
                  <div className="skeleton h-3 w-24 bg-gray-200"></div>
                  <div className="skeleton h-2 w-16 bg-gray-200"></div>
                </div>
              </div>
            ))}
          </div>
        ) : others.length === 0 ? (
          /* empty state */
          <div className="mt-8 text-center text-gray-400">{emptyLabelNoUsers}</div>
        ) : filtered.length === 0 ? (
          /* no search results */
          <div className="mt-8 text-center text-gray-400">{emptyLabelNoResults}</div>
        ) : (
          /* user list */
          <ul className="space-y-1">
            {filtered.map((u: ConvexUser) => (
              <li key={u._id}>
                <button 
                  onClick={() => onSelect(u)} 
                  className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-gray-200"
                >
                  {/* avatar & status */}
                  <div className="relative shrink-0">
                    <img src={u.image ?? "/placeholder.png"} className="h-9 w-9 rounded object-cover" />
                    {u.lastSeen && Date.now() - u.lastSeen < 60000 && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500"></span>
                    )}
                  </div>

                  <div className="flex-1 overflow-hidden leading-tight">
                    <div className="flex justify-between items-baseline">
                      <div className="truncate font-medium text-gray-900">{u.name}</div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        {/* unread badge */}
                        {u.unreadCount && u.unreadCount > 0 && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                            {u.unreadCount}
                          </span>
                        )}
                        <div className="text-[10px] text-gray-400">
                          {u.lastMessage ? formatTimestamp(u.lastMessage._creationTime) : ""}
                        </div>
                      </div>
                    </div>
                    {/* preview text */}
                    <div className="mt-0.5 truncate text-xs text-gray-500">
                      {u.lastMessage ? u.lastMessage.body : "No messages yet"}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* footer user profile */}
      <div className="border-t border-gray-200 bg-gray-100 p-3 flex items-center gap-3">
        <UserButton />
        <span className="text-sm font-medium text-gray-700">My Account</span>
      </div>
    </div>
  );
}