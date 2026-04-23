import React, { useState, useEffect } from "react";

export default function CreateGroupModal({ db, user, allUsers, onClose, onGroupCreated }) {
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [creating, setCreating] = useState(false);

  const handleToggleMember = (memberId) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length === 0 || creating) return;
    setCreating(true);
    try {
      // Create group in Firestore
      const groupDoc = await db.collection("groups").add({
        name: groupName.trim(),
        members: [user.id, ...selectedMembers],
        createdBy: user.id,
        createdAt: new Date(),
      });
      onGroupCreated && onGroupCreated(groupDoc.id);
      onClose();
    } catch (err) {
      alert("Failed to create group");
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-2">
      <div className="bg-slate-900 rounded-2xl shadow-xl p-6 w-full max-w-md">
        <h2 className="text-white text-xl font-bold mb-4">Create Group</h2>
        <input
          className="w-full mb-4 px-3 py-2 rounded bg-slate-800 text-white"
          placeholder="Group Name"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />
        <div className="mb-4 max-h-48 overflow-y-auto">
          <p className="text-slate-300 mb-2">Select Members:</p>
          {allUsers.filter(u => u.id !== user.id).map((u) => (
            <label key={u.id} className="flex items-center gap-2 mb-1 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMembers.includes(u.id)}
                onChange={() => handleToggleMember(u.id)}
              />
              <img src={u.avatar || ''} alt={u.name} className="w-6 h-6 rounded-full object-cover bg-slate-700" />
              <span className="text-white text-sm">{u.name}</span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded bg-slate-700 text-white">Cancel</button>
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selectedMembers.length === 0 || creating}
            className="px-4 py-2 rounded bg-brand-orange text-white font-bold disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create Group"}
          </button>
        </div>
      </div>
    </div>
  );
}
