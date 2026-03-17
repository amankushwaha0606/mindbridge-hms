"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getInitials, getAvatarColor, relativeTime, daysSince } from "@/lib/utils";

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  linkedin: string | null;
  resumeUrl: string | null;
  stage: string;
  createdAt: string;
}

interface Note {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; fullName: string; email: string };
}

interface Activity {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  performer: { id: string; fullName: string; email: string };
}

const STAGES = ["applied", "screening", "interview", "offer", "rejected"];

export default function CandidateSlideout({
  candidate,
  jobId,
  onClose,
  onStageChange,
}: {
  candidate: Candidate;
  jobId: string;
  onClose: () => void;
  onStageChange: (candidateId: string, newStage: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"profile" | "notes" | "activity">("profile");
  const [stage, setStage] = useState(candidate.stage);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [noteContent, setNoteContent] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Close on ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const fetchNotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/candidates/${candidate.id}/notes`);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } catch {
      // ignore
    }
  }, [jobId, candidate.id]);

  const fetchActivities = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/candidates/${candidate.id}/activities`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
      }
    } catch {
      // ignore
    }
  }, [jobId, candidate.id]);

  // Initial fetch and polling
  useEffect(() => {
    if (activeTab === "notes") {
      fetchNotes();
      const interval = setInterval(fetchNotes, 5000);
      return () => clearInterval(interval);
    }
    if (activeTab === "activity") {
      fetchActivities();
      const interval = setInterval(fetchActivities, 5000);
      return () => clearInterval(interval);
    }
  }, [activeTab, fetchNotes, fetchActivities]);

  const handleStageChange = async (newStage: string) => {
    setStage(newStage);
    try {
      const res = await fetch(`/api/jobs/${jobId}/candidates/${candidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage }),
      });
      if (res.ok) {
        onStageChange(candidate.id, newStage);
      }
    } catch {
      // revert on error
      setStage(candidate.stage);
    }
  };

  const handleAddNote = async () => {
    if (!noteContent.trim()) return;
    setAddingNote(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/candidates/${candidate.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteContent }),
      });
      if (res.ok) {
        setNoteContent("");
        fetchNotes();
      }
    } catch {
      // ignore
    } finally {
      setAddingNote(false);
    }
  };

  const days = daysSince(candidate.createdAt);

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Overlay */}
      <div
        ref={overlayRef}
        className="flex-1 bg-black/50"
        onClick={onClose}
      />

      {/* Slideout Panel */}
      <div className="w-full max-w-lg bg-white shadow-xl overflow-y-auto">
        {/* Header */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                style={{ backgroundColor: getAvatarColor(candidate.name) }}
              >
                {getInitials(candidate.name)}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{candidate.name}</h2>
                <p className="text-sm text-gray-500">{candidate.email}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-xl leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>

          <div className="flex items-center gap-4 mt-4">
            <select
              value={stage}
              onChange={(e) => handleStageChange(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            <span className="text-sm text-gray-500">
              Applied {days === 0 ? "today" : `${days} day${days !== 1 ? "s" : ""} ago`}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex">
            {(["profile", "notes", "activity"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  activeTab === tab
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "profile" && (
            <ProfileTab candidate={candidate} jobId={jobId} />
          )}
          {activeTab === "notes" && (
            <NotesTab
              notes={notes}
              noteContent={noteContent}
              setNoteContent={setNoteContent}
              addingNote={addingNote}
              onAddNote={handleAddNote}
            />
          )}
          {activeTab === "activity" && (
            <ActivityTab activities={activities} />
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileTab({ candidate, jobId }: { candidate: Candidate; jobId: string }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [phone, setPhone] = useState(candidate.phone || "");
  const [location, setLocation] = useState(candidate.location || "");
  const [linkedin, setLinkedin] = useState(candidate.linkedin || "");
  const [resumeUrl, setResumeUrl] = useState(candidate.resumeUrl || "");

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/candidates/${candidate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, location, linkedin, resumeUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        candidate.phone = data.candidate.phone;
        candidate.location = data.candidate.location;
        candidate.linkedin = data.candidate.linkedin;
        candidate.resumeUrl = data.candidate.resumeUrl;
        setEditing(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="+1 (555) 123-4567"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="San Francisco, CA"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">LinkedIn URL</label>
          <input
            type="url"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="https://linkedin.com/in/username"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Resume URL</label>
          <input
            type="url"
            value={resumeUrl}
            onChange={(e) => setResumeUrl(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="https://example.com/resume.pdf"
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button
            onClick={() => {
              setPhone(candidate.phone || "");
              setLocation(candidate.location || "");
              setLinkedin(candidate.linkedin || "");
              setResumeUrl(candidate.resumeUrl || "");
              setEditing(false);
            }}
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Profile Information</h3>
        <button
          onClick={() => setEditing(true)}
          className="text-sm text-blue-500 hover:text-blue-600 font-medium cursor-pointer"
        >
          Edit
        </button>
      </div>

      {saved && (
        <div className="rounded-lg bg-green-50 p-2 text-sm text-green-700">Profile updated successfully.</div>
      )}

      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Phone</p>
        <p className="mt-1 text-sm text-gray-900">{candidate.phone || <span className="text-gray-400 italic">Not provided</span>}</p>
      </div>

      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Location</p>
        <p className="mt-1 text-sm text-gray-900">{candidate.location || <span className="text-gray-400 italic">Not provided</span>}</p>
      </div>

      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">LinkedIn</p>
        {candidate.linkedin ? (
          <a
            href={candidate.linkedin.startsWith("http") ? candidate.linkedin : `https://${candidate.linkedin}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 text-sm text-blue-500 hover:text-blue-600 cursor-pointer"
          >
            {candidate.linkedin}
          </a>
        ) : (
          <p className="mt-1 text-sm text-gray-400 italic">Not provided</p>
        )}
      </div>

      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Resume</p>
        {candidate.resumeUrl ? (
          <a
            href={candidate.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Download Resume
          </a>
        ) : (
          <p className="mt-1 text-sm text-gray-400 italic">Not provided</p>
        )}
      </div>
    </div>
  );
}

function NotesTab({
  notes,
  noteContent,
  setNoteContent,
  addingNote,
  onAddNote,
}: {
  notes: Note[];
  noteContent: string;
  setNoteContent: (v: string) => void;
  addingNote: boolean;
  onAddNote: () => void;
}) {
  return (
    <div>
      <div className="space-y-4 mb-6">
        {notes.length === 0 && (
          <p className="text-sm text-gray-400 italic">No notes yet.</p>
        )}
        {notes.map((note) => (
          <div key={note.id} className="rounded-lg bg-gray-50 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">{note.author.fullName}</span>
              <span className="text-xs text-gray-500">{relativeTime(note.createdAt)}</span>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.content}</p>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-200 pt-4">
        <textarea
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          rows={3}
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
          placeholder="Write a note..."
        />
        <button
          onClick={onAddNote}
          disabled={addingNote || !noteContent.trim()}
          className="mt-2 rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {addingNote ? "Adding..." : "Add Note"}
        </button>
      </div>
    </div>
  );
}

function ActivityTab({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return <p className="text-sm text-gray-400 italic">No activity yet.</p>;
  }

  return (
    <div className="relative">
      <div className="absolute left-3 top-2 bottom-2 w-px bg-gray-200" />
      <div className="space-y-6">
        {activities.map((activity) => (
          <div key={activity.id} className="relative flex gap-4 pl-8">
            <div className="absolute left-1.5 top-1 w-3 h-3 rounded-full bg-blue-500 ring-2 ring-white" />
            <div>
              <p className="text-sm text-gray-900">
                <span className="font-medium">{activity.performer.fullName}</span>{" "}
                {activity.description}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{relativeTime(activity.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
