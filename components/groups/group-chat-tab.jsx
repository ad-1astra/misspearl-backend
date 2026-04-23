import React, { useEffect, useState, useRef } from "react";
import ChatTab from "../chat/chat-tab";

export default function GroupChatTab({ db, user, groupId, groupData, allUsers }) {
  // Optionally, you can fetch group-specific messages or use a similar structure as ChatTab
  // For now, we reuse ChatTab but can scope messages to the group
  return (
    <div className="flex-1 h-full">
      <ChatTab
        user={user}
        db={db}
        groupId={groupId}
        groupData={groupData}
        allUsers={allUsers}
        isGroupChat
      />
    </div>
  );
}
