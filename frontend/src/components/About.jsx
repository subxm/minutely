import React, { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

export default function About() {
  const [openIndex, setOpenIndex] = useState(null);

  const qas = [
    {
      q: "There are already tools like Otter.ai, Fireflies, and Notion AI that do meeting summaries. Why build this?",
      a: "Those tools require integrations, paid plans, or are locked to specific platforms. Minutely is upload-anything — paste a raw transcript, upload a file, or dump messy notes — and it works instantly. No calendar sync, no bot joining your call, no subscription. The value is in the zero-friction pipeline, not just the summary."
    },
    {
      q: "Isn't this just GPT summarizing text? Where's the actual AI work?",
      a: "Summarization is one layer. The real work is structured extraction — identifying who said what, which decisions were made, which action items belong to which person, and what the priority level is. That requires prompt engineering for consistent structured output, entity recognition for speaker and deadline extraction, and post-processing to format unstructured conversation into an actionable report. Anyone can ask an LLM to \"summarize this\" — reliably extracting named owners, deadlines, and decisions from messy real-world transcripts is a different problem entirely."
    },
    {
      q: "Who would actually use this?",
      a: "Anyone who doesn't want to set up an ecosystem just to answer \"what did we decide in that meeting last Tuesday.\" Target users are small teams, freelancers, students in group projects, and anyone receiving raw transcript exports from Google Meet or Zoom who wants structure without a paid tool."
    },
    {
      q: "How do you handle transcripts where speakers aren't labeled?",
      a: "If speakers are labeled (e.g. \"John: let's push the deadline\"), the pipeline extracts ownership directly. If not, action items are extracted without owner attribution and flagged as unassigned. The system is honest about what it can and can't infer — it doesn't hallucinate owners."
    },
    {
      q: "What stops the LLM from making up action items that weren't in the meeting?",
      a: "The LLM is prompted with strict grounding instructions — it's told to extract only what is explicitly stated in the transcript and to return \"none\" if nothing qualifies. Every output is traceable back to the input text. It's a structured extraction task, not a generative one."
    },
    {
      q: "Can this scale to long meetings — like a 2-hour all-hands transcript?",
      a: "Long transcripts are chunked before processing — each chunk is summarized independently, then a final synthesis pass merges the outputs. This works within LLM context limits while preserving accuracy across the full document. It's the same pattern used in production RAG pipelines."
    },
    {
      q: "What did you learn from building this?",
      a: "That the hardest part isn't the AI — it's the input. Meeting transcripts are wildly inconsistent: different formats, inconsistent speaker labels, timestamps, filler words, overlapping speech. Building a robust preprocessing layer that normalizes all of that before the LLM sees it was 60% of the actual work."
    }
  ];

  const toggleAccordion = (index) => {
    setOpenIndex(prev => prev === index ? null : index);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-in">
      
      {/* Page Header */}
      <div className="mb-10 text-left">
        <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-brand-textTertiary">
          Documentation
        </span>
        <h1 className="text-2xl font-serif font-medium tracking-tight text-brand-text mt-1">
          About Minutely
        </h1>
      </div>

      {/* Grid of details */}
      <div className="grid gap-5 md:grid-cols-2 mb-10">
        
        <div className="card-premium p-6 bg-white shadow-sm">
          <h2 className="font-serif font-medium text-base text-brand-text mb-2">
            What Minutely Does
          </h2>
          <p className="text-xs text-brand-textMuted leading-relaxed">
            Upload or paste any meeting transcript — from Google Meet captions, Zoom exports, 
            WhatsApp voice note transcripts, or plain text notes — and get a structured AI-generated 
            summary instantly. Key decisions, action items with owners and priorities, and a clean 
            exportable report. No calendar sync. No bot. No subscription.
          </p>
        </div>
        
        <div className="card-premium p-6 bg-white shadow-sm">
          <h2 className="font-serif font-medium text-base text-brand-text mb-2">
            Why This Was Built
          </h2>
          <p className="text-xs text-brand-textMuted leading-relaxed">
            Existing tools like Otter.ai, Fireflies, and Notion AI require platform integrations, 
            paid plans, or ecosystem lock-in. Minutely works on anything, anywhere. The goal was to 
            build a zero-friction meeting intelligence pipeline that turns messy unstructured conversation 
            into actionable structured output.
          </p>
        </div>
      </div>

      {/* FAQ Accordion section */}
      <div className="border-t border-brand-divider pt-8">
        <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-brand-textTertiary mb-6 flex items-center space-x-2">
          <HelpCircle size={12} className="text-brand-textTertiary" />
          <span>Interview Q&A</span>
        </h2>
        
        <div className="divide-y divide-brand-divider">
          {qas.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div 
                key={index}
                className="py-3 transition-colors duration-150"
              >
                {/* Header button */}
                <button
                  onClick={() => toggleAccordion(index)}
                  className="flex w-full items-center justify-between py-2 text-left font-medium text-brand-text transition-colors group"
                >
                  <span className="pr-4 text-xs sm:text-sm font-medium group-hover:text-brand-textMuted">{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="text-brand-text flex-shrink-0" size={13} />
                  ) : (
                    <ChevronDown className="text-brand-textMuted flex-shrink-0" size={13} />
                  )}
                </button>

                {/* Content body */}
                <div 
                  className={`transition-all duration-200 ease-in-out ${
                    isOpen ? 'max-h-[500px] mt-2' : 'max-h-0'
                  } overflow-hidden`}
                >
                  <div className="py-2 text-xs text-brand-textMuted leading-relaxed font-serif italic pl-4 border-l-2 border-brand-divider bg-brand-bg/10">
                    <blockquote>
                      {item.a}
                    </blockquote>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
