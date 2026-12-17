import { Bell, Send, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import type { Announcement, Course } from '../../types';
import { apiFetch } from '../../utils/api';
import { useToast } from '../Toast';

interface AdminAnnouncementsViewProps {
  courses: Course[];
  onDataChanged: () => void;
}

export const AdminAnnouncementsView: React.FC<AdminAnnouncementsViewProps> = ({
  courses,
  onDataChanged,
}) => {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('global');
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ announcements: Announcement[] }>('/api/admin/announcements');
      setAnnouncements(res.announcements);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load announcements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosting(true);
    try {
      await apiFetch('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          courseId,
          message: message.trim(),
        }),
      });
      setTitle('');
      setMessage('');
      setCourseId('global');
      showToast('Announcement published.', 'success');
      await loadAnnouncements();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Unable to post announcement.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      showToast('Announcement deleted.', 'success');
      await loadAnnouncements();
      onDataChanged();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete announcement.', 'error');
    }
  };

  const courseTitleMap = new Map(courses.map((c) => [c.id, c.title]));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Compose Notice */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Post Announcement</h2>
        <p className="mt-1 text-xs text-slate-500">
          Broadcast updates to all PIT students or target a specific batch.
        </p>

        <form onSubmit={handlePost} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notice Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend Doubt Session Schedule"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Target Audience
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="global">Global (All PIT Students)</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  Batch: {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Message *
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement details..."
              className="w-full rounded-lg border border-slate-300 p-3.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={posting}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#14335E] disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{posting ? 'Publishing...' : 'Publish Notice'}</span>
          </button>
        </form>
      </div>

      {/* Notice Board History */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">Published Notices</h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {announcements.length} total
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-lg" />
            ))}
          </div>
        ) : announcements.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">No announcements published yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {announcements.map((item) => (
              <article key={item.id} className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0B1F3A]">
                      {item.courseId
                        ? courseTitleMap.get(item.courseId) || 'Specific Batch'
                        : 'Global Notice'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time className="font-mono tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </time>
                  </div>
                  <h4 className="font-display font-bold text-[#0B1F3A]">{item.title}</h4>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {item.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-700 shrink-0 cursor-pointer"
                  aria-label={`Delete announcement ${item.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
