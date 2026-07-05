import React, { useState } from 'react';
import { Clock, Users, Search, Trash2, ExternalLink, Inbox } from 'lucide-react';

export default function History({ meetings, onView, onDelete, user, onMockLogin }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const filteredMeetings = meetings.filter(m => 
    m.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (m.metadata?.topic && m.metadata.topic.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDeleteClick = (e, id) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const handleConfirmDelete = (e, id) => {
    e.stopPropagation();
    onDelete(id);
    setDeleteConfirmId(null);
  };

  const handleCancelDelete = (e) => {
    e.stopPropagation();
    setDeleteConfirmId(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-in">
      
      {/* Title Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-medium tracking-tight text-brand-text">
            History
          </h1>
          <p className="mt-1 text-xs text-brand-textMuted">
            Review and download your past AI-generated reports.
          </p>
        </div>
        
        {/* Search Input */}
        {meetings.length > 0 && (
          <div className="relative w-full sm:w-64">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-brand-textTertiary">
              <Search size={13} />
            </div>
            <input
              type="text"
              placeholder="Search reports..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border-0 bg-[#F5F3EF] py-2 pl-9 pr-4 text-xs text-brand-text placeholder-brand-textTertiary shadow-[inset_0_1px_2.5px_rgba(26,26,24,0.05)] focus:ring-1 focus:ring-brand-accent outline-none transition-colors"
            />
          </div>
        )}
      </div>



      {/* Meetings List */}
      {filteredMeetings.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMeetings.map((meeting) => {
            const meta = meeting.metadata || {};
            const isConfirming = deleteConfirmId === meeting.id;

            return (
              <div
                key={meeting.id}
                onClick={() => onView(meeting)}
                className="group relative flex flex-col justify-between card-premium p-5 bg-white cursor-pointer transition-all duration-150"
              >
                <div>
                  {/* Eyebrow Label */}
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">
                      {meta.topic || 'General'}
                    </span>
                    <span className="font-mono text-[9px] text-brand-textTertiary">
                      {meta.date || 'Unknown Date'}
                    </span>
                  </div>
                  
                  <h3 className="mt-2.5 font-serif text-base font-medium text-brand-text group-hover:text-brand-accent line-clamp-2 transition-colors leading-snug">
                    {meeting.title}
                  </h3>
                </div>

                <div className="mt-5 border-t border-brand-divider pt-3">
                  {/* Metadata Row */}
                  <div className="flex items-center justify-between font-mono text-[10px] text-brand-textMuted">
                    <span className="flex items-center space-x-1.5">
                      <Clock size={11} className="text-brand-textTertiary" />
                      <span>{meta.duration_estimate || '30m'}</span>
                    </span>
                    
                    <span className="flex items-center space-x-1.5">
                      <Users size={11} className="text-brand-textTertiary" />
                      <span>{meta.participant_count || 0} active</span>
                    </span>
                  </div>
                  
                  {/* Quick actions overlay */}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex items-center text-[10px] font-semibold uppercase tracking-wider text-brand-accent group-hover:underline">
                      View report
                    </span>
                    
                    {isConfirming ? (
                      <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={(e) => handleConfirmDelete(e, meeting.id)}
                          className="rounded bg-brand-accent hover:bg-black px-2 py-0.5 text-[9px] font-mono font-semibold text-white transition-colors"
                        >
                          CONFIRM
                        </button>
                        <button
                          onClick={handleCancelDelete}
                          className="rounded bg-brand-hover hover:bg-brand-border px-2 py-0.5 text-[9px] font-mono font-semibold text-brand-textMuted transition-colors"
                        >
                          CANCEL
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => handleDeleteClick(e, meeting.id)}
                        className="rounded p-1 text-brand-textTertiary hover:text-brand-text hover:bg-brand-hover transition-colors"
                        title="Delete Report"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-brand-border bg-white py-16 text-center shadow-sm">
          <Inbox className="mx-auto text-brand-textTertiary mb-3" size={18} />
          <h3 className="text-sm font-semibold text-brand-text">No reports</h3>
          <p className="mt-1 text-xs text-brand-textMuted max-w-xs mx-auto">
            {searchQuery 
              ? `No reports match "${searchQuery}".`
              : "Upload a meeting transcript to generate your first report."
            }
          </p>
        </div>
      )}
    </div>
  );
}
