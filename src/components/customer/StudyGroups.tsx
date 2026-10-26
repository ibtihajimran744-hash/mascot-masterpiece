import { motion } from "framer-motion";
import { MessageCircle, Plus, Users, X, Send, UserPlus, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";
import { useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { GlassPanel, ScreenHeader } from "./common";
import { cn } from "@/lib/utils";

const SUBJECTS = ["General", "Mathematics", "Physics", "Chemistry", "English", "Biology", "Computer Science"];

export function StudyGroups() {
  const { isAuthenticated } = useConvexAuth();
  const groups = useQuery(api.studyGroups.listMyGroups);
  const discover = useQuery(api.studyGroups.discoverGroups);
  const createGroupMutation = useMutation(api.studyGroups.createGroup);
  const joinGroupMutation = useMutation(api.studyGroups.joinGroup);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubject, setNewSubject] = useState("General");
  const [selectedGroup, setSelectedGroup] = useState<Id<"studyGroups"> | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const messages = useQuery(
    api.studyGroups.listMessages,
    selectedGroup && isAuthenticated ? { groupId: selectedGroup } : "skip",
  );
  const sendMessageMutation = useMutation(api.studyGroups.sendMessage);

  const createGroup = async () => {
    if (!isAuthenticated) {
      toast.error("Sign in with a real Zorbi account to create a group.");
      return;
    }
    if (newName.trim().length < 3) {
      toast.error("Group names must be at least 3 characters.");
      return;
    }
    setBusy(true);
    try {
      await createGroupMutation({ name: newName, subject: newSubject });
      setNewName("");
      setNewSubject("General");
      setCreating(false);
      toast.success("Study group created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't create the group.");
    } finally {
      setBusy(false);
    }
  };

  const joinGroup = async (groupId: Id<"studyGroups">) => {
    if (!isAuthenticated) {
      toast.error("Sign in with a real Zorbi account to join a group.");
      return;
    }
    try {
      await joinGroupMutation({ groupId });
      toast.success("You've joined the study group.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't join the group.");
    }
  };

  const sendMessage = async () => {
    if (!selectedGroup || !draft.trim()) return;
    setBusy(true);
    try {
      await sendMessageMutation({ groupId: selectedGroup, content: draft });
      setDraft("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't send your message.");
    } finally {
      setBusy(false);
    }
  };

  const myGroups = groups ?? [];
  const publicGroups = discover ?? [];

  return (
    <div className="flex flex-col gap-6">
      <ScreenHeader
        title="Study Groups"
        subtitle="Learn together, share ideas, and keep each other motivated."
        action={
          <button
            type="button"
            onClick={() => setCreating((value) => !value)}
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-px"
          >
            {creating ? <X className="size-4" /> : <Plus className="size-4" />}
            {creating ? "Cancel" : "Create group"}
          </button>
        }
      />

      {!isAuthenticated && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You're viewing public groups. Sign in with your real Zorbi account to create groups, join them, and send messages. Demo sessions cannot access group data.
        </div>
      )}

      {creating && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && void createGroup()}
              maxLength={60}
              placeholder="Group name, e.g. Algebra Study Group"
              className="h-11 flex-1 rounded-full bg-white/90 px-5 text-sm text-slate-800 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
            <select value={newSubject} onChange={(event) => setNewSubject(event.target.value)} className="h-11 rounded-full bg-white/90 px-4 text-sm text-slate-700 ring-1 ring-slate-200">
              {SUBJECTS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
            </select>
            <button type="button" onClick={() => void createGroup()} disabled={busy || newName.trim().length < 3} className="flex items-center justify-center gap-1.5 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Create
            </button>
          </div>
        </motion.div>
      )}

      <section>
        <ScreenHeader title="My groups" subtitle={groups === undefined ? "Loading your groups…" : `${myGroups.length} groups joined`} className="mb-4" />
        {groups === undefined ? (
          <div className="flex justify-center py-10"><Loader2 className="size-6 animate-spin text-indigo-500" /></div>
        ) : myGroups.length === 0 ? (
          <GlassPanel className="p-6 text-sm text-slate-500">No groups yet. Join a public group below or create one to get started.</GlassPanel>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {myGroups.map((group) => (
              <motion.div key={group._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Users className="size-5" /></div>
                <h3 className="mt-4 text-[15px] font-bold text-slate-900">{group.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{group.subject} · {group.memberCount} members · {group.myRole}</p>
                <button type="button" onClick={() => setSelectedGroup(group._id)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                  <MessageCircle className="size-4" /> Open group chat
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section>
        <ScreenHeader title="Discover groups" subtitle="Join a public group for a subject you care about." className="mb-4" />
        {discover === undefined ? (
          <div className="flex justify-center py-8"><Loader2 className="size-6 animate-spin text-indigo-500" /></div>
        ) : publicGroups.length === 0 ? (
          <GlassPanel className="p-6 text-sm text-slate-500">No public groups yet. Create the first one.</GlassPanel>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {publicGroups.map((group) => (
              <GlassPanel key={group._id} className="flex flex-col p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Users className="size-5" /></div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900">{group.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{group.subject} · {group.memberCount} members</p>
                <button type="button" disabled={group.isMember || !isAuthenticated} onClick={() => void joinGroup(group._id)} className={cn("mt-4 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50", group.isMember ? "bg-emerald-50 text-emerald-700" : "bg-indigo-600 text-white hover:bg-indigo-700")}>
                  <UserPlus className="size-3.5" /> {group.isMember ? "Joined" : "Join group"}
                </button>
              </GlassPanel>
            ))}
          </div>
        )}
      </section>

      {selectedGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="Study group chat">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div><h3 className="font-bold text-slate-900">Group chat</h3><p className="text-xs text-slate-500">Messages are visible to group members.</p></div>
              <button type="button" onClick={() => setSelectedGroup(null)} aria-label="Close chat" className="rounded-full p-2 hover:bg-slate-100"><X className="size-4" /></button>
            </div>
            <div className="flex min-h-64 flex-1 flex-col gap-3 overflow-y-auto p-5">
              {messages === undefined ? <Loader2 className="mx-auto size-5 animate-spin text-indigo-500" /> : messages.length === 0 ? <p className="m-auto text-sm text-slate-500">No messages yet. Start the conversation.</p> : messages.map((message) => (
                <div key={message._id} className="max-w-[85%] rounded-2xl bg-slate-100 px-4 py-3">
                  <p className="text-xs font-semibold text-indigo-700">{message.authorName}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{message.content}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{new Date(message.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="flex gap-2 border-t border-slate-100 p-4">
              <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1000} placeholder="Write a message…" className="h-11 min-w-0 flex-1 rounded-full border border-slate-200 px-4 text-sm outline-none focus:border-indigo-400" />
              <button type="submit" disabled={busy || !draft.trim()} aria-label="Send message" className="flex size-11 items-center justify-center rounded-full bg-indigo-600 text-white disabled:opacity-40"><Send className="size-4" /></button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
