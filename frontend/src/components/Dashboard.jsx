import React, { useState } from 'react';
import { 
  Calendar, Clock, Users, Tag, 
  CheckCircle, FileText, Copy, Check, Download, 
  ArrowLeft, BrainCircuit, UserCheck 
} from 'lucide-react';

export default function Dashboard({ result, onBack, onDownloadPdf }) {
  const [copied, setCopied] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState({
    summary: true,
    decisions: true,
    actions: true,
    speakers: true
  });

  const toggleAccordion = (section) => {
    setActiveAccordion(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleCopyMarkdown = () => {
    if (result && result.markdown) {
      navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getInitials = (name) => {
    if (!name || name.toLowerCase() === 'unassigned') return 'U';
    return name
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const getPriorityIndicator = (priority) => {
    const p = (priority || '').toLowerCase();
    if (p === 'high') {
      // Filled black dot
      return (
        <span className="inline-flex items-center space-x-1.5 font-sans">
          <span className="h-2 w-2 rounded-full bg-brand-accent"></span>
          <span className="text-brand-text font-medium text-xs">{priority}</span>
        </span>
      );
    } else if (p === 'medium' || p === 'average') {
      // Muted gray dot
      return (
        <span className="inline-flex items-center space-x-1.5 font-sans">
          <span className="h-2 w-2 rounded-full bg-brand-textMuted/70"></span>
          <span className="text-brand-textMuted font-medium text-xs">{priority}</span>
        </span>
      );
    } else {
      // Outlined circle
      return (
        <span className="inline-flex items-center space-x-1.5 font-sans">
          <span className="h-2 w-2 rounded-full border border-brand-textMuted bg-transparent"></span>
          <span className="text-brand-textMuted font-medium text-xs">{priority}</span>
        </span>
      );
    }
  };

  const getConfidenceStyle = (confidence) => {
    const c = (confidence || '').toLowerCase();
    if (c === 'high') {
      return 'text-brand-text border-brand-accent/30';
    } else if (c === 'medium') {
      return 'text-brand-textMuted border-brand-border';
    } else {
      return 'text-brand-textMuted/70 border-brand-border/60';
    }
  };

  const meta = result.metadata || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      
      {/* Top Action Toolbar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-brand-divider pb-4">
        <button
          onClick={onBack}
          className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-textMuted hover:text-brand-text transition-colors"
        >
          <ArrowLeft size={12} />
          <span>Back</span>
        </button>

        {/* Export Buttons */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleCopyMarkdown}
            className="flex items-center space-x-1.5 rounded border border-brand-accent bg-transparent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-text hover:bg-brand-hover transition-colors"
          >
            {copied ? (
              <>
                <Check size={12} className="text-brand-text" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
          
          <button
            onClick={onDownloadPdf}
            className="flex items-center space-x-1.5 rounded bg-brand-accent hover:bg-brand-accentHover px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors"
          >
            <Download size={12} />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Title Header */}
      <div className="mb-8 text-left">
        <h1 className="text-2xl font-serif font-medium tracking-tight text-brand-text">
          {result.title}
        </h1>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-brand-textTertiary">
          ID: {result.id}
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        
        {/* Left Side: Summary & Actions (takes 2 cols) */}
        <div className="lg:col-span-2 space-y-6">

          {/* Meeting Overview Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            
            <div className="rounded-xl border border-brand-border bg-white p-3.5 shadow-sm">
              <div className="flex items-center space-x-2.5">
                <Calendar className="text-brand-textTertiary" size={14} />
                <div>
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">Date</p>
                  <p className="font-mono text-xs font-medium text-brand-text mt-0.5">{meta.date || 'Unknown'}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-brand-border bg-white p-3.5 shadow-sm">
              <div className="flex items-center space-x-2.5">
                <Clock className="text-brand-textTertiary" size={14} />
                <div>
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">Duration</p>
                  <p className="font-mono text-xs font-medium text-brand-text mt-0.5">{meta.duration_estimate || 'Unknown'}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-brand-border bg-white p-3.5 shadow-sm">
              <div className="flex items-center space-x-2.5">
                <Users className="text-brand-textTertiary" size={14} />
                <div>
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">Speakers</p>
                  <p className="font-mono text-xs font-medium text-brand-text mt-0.5">{meta.participant_count || 0} active</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-brand-border bg-white p-3.5 shadow-sm">
              <div className="flex items-center space-x-2.5">
                <Tag className="text-brand-textTertiary" size={14} />
                <div>
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">Topic</p>
                  <p className="font-mono text-xs font-medium text-brand-text mt-0.5 truncate max-w-[100px]" title={meta.topic}>
                    {meta.topic || 'General'}
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* AI Summary Panel */}
          <div className="card-premium p-8 bg-white overflow-hidden shadow-sm">
            <button
              onClick={() => toggleAccordion('summary')}
              className="flex w-full items-center justify-between text-left font-serif font-medium text-base text-brand-text transition-colors"
            >
              <span className="flex items-center space-x-2">
                <BrainCircuit size={16} className="text-brand-textMuted" />
                <span>Executive Summary</span>
              </span>
              <span className="font-mono text-[9px] text-brand-textTertiary uppercase tracking-wider">{activeAccordion.summary ? 'Collapse' : 'Expand'}</span>
            </button>
            
            {activeAccordion.summary && (
              <div className="mt-4 pt-4 border-t border-brand-divider">
                <p className="text-sm text-brand-textMuted leading-relaxed pl-3 border-l-2 border-brand-accent/40 font-serif italic">
                  {result.summary}
                </p>
              </div>
            )}
          </div>

          {/* Action Items Table */}
          <div className="card-premium p-8 bg-white overflow-hidden shadow-sm">
            <button
              onClick={() => toggleAccordion('actions')}
              className="flex w-full items-center justify-between text-left font-serif font-medium text-base text-brand-text transition-colors"
            >
              <span className="flex items-center space-x-2">
                <UserCheck size={16} className="text-brand-textMuted" />
                <span>Action Items</span>
              </span>
              <span className="font-mono text-[9px] text-brand-textTertiary uppercase tracking-wider">{activeAccordion.actions ? 'Collapse' : 'Expand'}</span>
            </button>
            
            {activeAccordion.actions && (
              <div className="mt-4 border-t border-brand-divider overflow-x-auto">
                {result.action_items && result.action_items.length > 0 ? (
                  <table className="w-full text-left border-collapse mt-2">
                    <thead>
                      <tr className="border-b border-brand-divider text-[10px] font-mono font-semibold text-brand-textTertiary uppercase tracking-wider">
                        <th className="py-2.5 pr-4">Task</th>
                        <th className="py-2.5 px-4">Owner</th>
                        <th className="py-2.5 px-4 text-right">Priority</th>
                        <th className="py-2.5 pl-4 text-right">Deadline</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-divider/40 text-xs">
                      {result.action_items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-brand-hover/40 transition-colors">
                          <td className="py-2.5 pr-4 font-medium text-brand-text max-w-xs sm:max-w-md">
                            {item.task}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <div className="flex items-center space-x-2">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-brand-border bg-brand-hover font-mono text-[9px] text-brand-textMuted">
                                {getInitials(item.owner)}
                              </span>
                              <span className="text-brand-textMuted font-medium">{item.owner}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap text-right">
                            {getPriorityIndicator(item.priority)}
                          </td>
                          <td className="py-2.5 pl-4 whitespace-nowrap text-right font-mono text-[11px] text-brand-textMuted">
                            {item.deadline || <span className="text-brand-textTertiary">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-6 text-center text-xs text-brand-textTertiary">
                    No action items found in transcript.
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Decisions & Speakers (takes 1 col) */}
        <div className="space-y-6">
          
          {/* Key Decisions Panel */}
          <div className="card-premium p-6 bg-white overflow-hidden shadow-sm">
            <button
              onClick={() => toggleAccordion('decisions')}
              className="flex w-full items-center justify-between text-left font-serif font-medium text-base text-brand-text transition-colors"
            >
              <span className="flex items-center space-x-2">
                <CheckCircle size={14} className="text-brand-textMuted" />
                <span>Key Decisions</span>
              </span>
              <span className="font-mono text-[9px] text-brand-textTertiary uppercase tracking-wider">{activeAccordion.decisions ? 'Collapse' : 'Expand'}</span>
            </button>
            
            {activeAccordion.decisions && (
              <div className="mt-4 pt-4 border-t border-brand-divider space-y-4">
                {result.decisions && result.decisions.length > 0 ? (
                  <ul className="space-y-3.5">
                    {result.decisions.map((dec, idx) => (
                      <li key={idx} className="flex items-start space-x-2.5">
                        <span className="mt-1.5 flex h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-accent"></span>
                        <div className="flex-1 space-y-1">
                          <p className="text-xs text-brand-text font-medium leading-relaxed">
                            {dec.decision}
                          </p>
                          <span className={`inline-block font-mono text-[9px] uppercase tracking-wider border rounded px-1.5 py-0.5 bg-brand-bg ${getConfidenceStyle(dec.confidence)}`}>
                            {dec.confidence} CONFIDENCE
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-2 text-xs text-brand-textTertiary">
                    No decisions detected.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Speaker Breakdown */}
          <div className="card-premium p-6 bg-white overflow-hidden shadow-sm">
            <button
              onClick={() => toggleAccordion('speakers')}
              className="flex w-full items-center justify-between text-left font-serif font-medium text-base text-brand-text transition-colors"
            >
              <span className="flex items-center space-x-2">
                <Users size={14} className="text-brand-textMuted" />
                <span>Speaker Breakdown</span>
              </span>
              <span className="font-mono text-[9px] text-brand-textTertiary uppercase tracking-wider">{activeAccordion.speakers ? 'Collapse' : 'Expand'}</span>
            </button>
            
            {activeAccordion.speakers && (
              <div className="mt-4 pt-4 border-t border-brand-divider space-y-3">
                {result.speaker_breakdown && result.speaker_breakdown.length > 0 ? (
                  <div className="space-y-3">
                    {result.speaker_breakdown.map((sp, idx) => (
                      <div key={idx} className="rounded-lg border border-brand-border bg-brand-bg/40 p-3.5">
                        <div className="flex items-center space-x-2 mb-1.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-brand-border bg-brand-hover font-mono text-[9px] text-brand-textMuted">
                            {getInitials(sp.speaker)}
                          </span>
                          <span className="text-xs font-semibold text-brand-text">{sp.speaker}</span>
                        </div>
                        <p className="text-xs text-brand-textMuted leading-relaxed pl-7 font-serif italic">
                          "{sp.summary}"
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-2 text-xs text-brand-textTertiary">
                    No speakers detected.
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
