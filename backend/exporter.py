import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_pdf_report(meeting: dict) -> io.BytesIO:
    """
    Generates a beautifully styled PDF report for a meeting summary using ReportLab.
    Returns a BytesIO stream containing the PDF data.
    """
    buffer = io.BytesIO()
    
    # Page setup - 0.75 inch margins
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    story = []
    
    # Theme Palette
    c_primary = colors.HexColor('#1E293B')      # Slate 800
    c_accent = colors.HexColor('#F59E0B')       # Amber 500
    c_dark_text = colors.HexColor('#0F172A')    # Slate 900
    c_body_text = colors.HexColor('#334155')    # Slate 700
    c_bg_light = colors.HexColor('#F8FAFC')     # Slate 50
    c_border = colors.HexColor('#E2E8F0')       # Slate 200
    
    # Priority colors (light backgrounds)
    c_high_bg = colors.HexColor('#FEE2E2')      # Red 100
    c_high_fg = colors.HexColor('#B91C1C')      # Red 700
    c_med_bg = colors.HexColor('#FEF3C7')       # Amber 100
    c_med_fg = colors.HexColor('#B45309')       # Amber 700
    c_low_bg = colors.HexColor('#D1FAE5')       # Emerald 100
    c_low_fg = colors.HexColor('#047857')       # Emerald 700
    
    # Typography Styles
    styles = getSampleStyleSheet()
    
    # Custom unique styles to prevent crashes with default names
    style_title = ParagraphStyle(
        name='DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=c_primary,
        spaceAfter=15
    )
    
    style_h1 = ParagraphStyle(
        name='SectionHeading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=18,
        textColor=c_primary,
        spaceBefore=18,
        spaceAfter=8,
        keepWithNext=True
    )
    
    style_body = ParagraphStyle(
        name='DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=c_body_text,
        spaceAfter=6
    )
    
    style_summary_text = ParagraphStyle(
        name='SummaryText',
        parent=style_body,
        fontName='Helvetica-Oblique',
        fontSize=11,
        leading=16,
        textColor=c_primary
    )
    
    style_th = ParagraphStyle(
        name='TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=11,
        textColor=colors.white
    )
    
    style_td = ParagraphStyle(
        name='TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=c_body_text
    )
    
    style_tag = ParagraphStyle(
        name='TagCell',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        alignment=1 # Center
    )

    # 1. Header Section
    story.append(Paragraph(meeting["title"], style_title))
    
    # Add a thin amber decorative bar
    divider = Table([['']], colWidths=[504])
    divider.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_accent),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 15))
    
    # 2. Metadata Grid
    meta_data = meeting.get("metadata", {})
    meta_table_data = [
        [
            Paragraph("<b>Date:</b>", style_td),
            Paragraph(meta_data.get("date", datetime.now().strftime("%Y-%m-%d")), style_td),
            Paragraph("<b>Topic:</b>", style_td),
            Paragraph(meta_data.get("topic", "General"), style_td)
        ],
        [
            Paragraph("<b>Duration:</b>", style_td),
            Paragraph(meta_data.get("duration_estimate", "Unknown"), style_td),
            Paragraph("<b>Participants:</b>", style_td),
            Paragraph(str(meta_data.get("participant_count", 0)), style_td)
        ]
    ]
    meta_table = Table(meta_table_data, colWidths=[80, 172, 80, 172])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_bg_light),
        ('BOX', (0,0), (-1,-1), 1, c_border),
        ('INNERGRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 20))
    
    # 3. Meeting Summary (Executive Summary)
    story.append(Paragraph("Executive Summary", style_h1))
    summary_box_data = [[Paragraph(meeting["summary"], style_summary_text)]]
    summary_table = Table(summary_box_data, colWidths=[504])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), c_bg_light),
        ('LINELEFT', (0,0), (0,0), 3, c_accent),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 15),
        ('RIGHTPADDING', (0,0), (-1,-1), 15),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 15))
    
    # 4. Key Decisions
    decisions = meeting.get("decisions", [])
    if decisions:
        story.append(Paragraph("Key Decisions", style_h1))
        decisions_data = []
        for dec in decisions:
            conf = dec.get("confidence", "High").capitalize()
            conf_color = "green" if conf == "High" else ("orange" if conf == "Medium" else "red")
            text = f"• {dec.get('decision')} <font color='{conf_color}' size='8'><b>({conf} Confidence)</b></font>"
            decisions_data.append([Paragraph(text, style_body)])
            
        dec_table = Table(decisions_data, colWidths=[504])
        dec_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('LEFTPADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(dec_table)
        story.append(Spacer(1, 15))
        
    # 5. Action Items Table
    action_items = meeting.get("action_items", [])
    if action_items:
        story.append(Paragraph("Action Items", style_h1))
        
        # Header Row
        headers = [
            Paragraph("Task", style_th),
            Paragraph("Owner", style_th),
            Paragraph("Priority", style_th),
            Paragraph("Deadline", style_th)
        ]
        
        action_table_data = [headers]
        
        # Style details for cells
        row_styles = [
            ('BACKGROUND', (0,0), (-1,0), c_primary),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('INNERGRID', (0,0), (-1,-1), 0.5, c_border),
            ('BOX', (0,0), (-1,-1), 1, c_primary),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
            ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ]
        
        for idx, item in enumerate(action_items):
            row_num = idx + 1
            task_text = item.get("task", "")
            owner_text = item.get("owner", "Unassigned")
            priority = item.get("priority", "Medium").capitalize()
            deadline = item.get("deadline") or "—"
            
            # Select priority pill colors
            if priority == "High":
                p_bg, p_fg = c_high_bg, c_high_fg
            elif priority == "Medium":
                p_bg, p_fg = c_med_bg, c_med_fg
            else:
                p_bg, p_fg = c_low_bg, c_low_fg
                
            priority_pill = Paragraph(f"<font color='{p_fg}'>{priority}</font>", style_tag)
            
            action_table_data.append([
                Paragraph(task_text, style_td),
                Paragraph(owner_text, style_td),
                priority_pill,
                Paragraph(deadline, style_td)
            ])
            
            # Add cell background style for the priority column
            row_styles.append(('BACKGROUND', (2, row_num), (2, row_num), p_bg))
            
        # Standard column widths totaling 504 pt (fits letter layout)
        col_widths = [224, 100, 80, 100]
        
        action_table = Table(action_table_data, colWidths=col_widths)
        action_table.setStyle(TableStyle(row_styles))
        story.append(action_table)
        story.append(Spacer(1, 15))
        
    # 6. Speaker Breakdown
    speakers = meeting.get("speaker_breakdown", [])
    if speakers:
        story.append(Paragraph("Speaker Breakdown", style_h1))
        sp_data = []
        for sp in speakers:
            text = f"<b>{sp.get('speaker')}:</b> {sp.get('summary')}"
            sp_data.append([Paragraph(text, style_body)])
            
        sp_table = Table(sp_data, colWidths=[504])
        sp_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('LEFTPADDING', (0,0), (-1,-1), 5),
            ('INNERGRID', (0,0), (-1,-1), 0.25, c_border),
        ]))
        story.append(sp_table)
        
    # Footer builder function for page numbers
    def add_footer(canvas, doc):
        canvas.saveState()
        canvas.setFont('Helvetica', 8)
        canvas.setFillColor(c_body_text)
        
        # Draw right aligned page number
        page_num = canvas.getPageNumber()
        page_str = f"Page {page_num}"
        canvas.drawRightString(612 - 54, 36, page_str)
        
        # Draw left aligned branding
        canvas.drawString(54, 36, "Minutely AI Meeting Summarizer | minutely.app")
        
        # Draw line above footer
        canvas.setStrokeColor(c_border)
        canvas.setLineWidth(0.5)
        canvas.line(54, 48, 612 - 54, 48)
        
        canvas.restoreState()

    # Build PDF
    doc.build(story, onFirstPage=add_footer, onLaterPages=add_footer)
    
    # Seek to beginning of buffer
    buffer.seek(0)
    return buffer

def generate_markdown_report(meeting: dict) -> str:
    """
    Generates a beautifully styled Markdown report for the clipboard.
    """
    meta = meeting.get("metadata", {})
    md = []
    md.append(f"# 🟡 {meeting['title']}")
    md.append("")
    md.append(f"**Date:** {meta.get('date', 'Unknown')} | **Duration:** {meta.get('duration_estimate', 'Unknown')} | **Participants:** {meta.get('participant_count', 0)} | **Topic:** {meta.get('topic', 'General')}")
    md.append("---")
    md.append("")
    md.append("## 📝 Executive Summary")
    md.append(meeting["summary"])
    md.append("")
    
    decisions = meeting.get("decisions", [])
    if decisions:
        md.append("## 🎯 Key Decisions")
        for dec in decisions:
            md.append(f"- **{dec.get('decision')}** *(Confidence: {dec.get('confidence', 'High')})*")
        md.append("")
        
    action_items = meeting.get("action_items", [])
    if action_items:
        md.append("## 📋 Action Items")
        md.append("| Task | Owner | Priority | Deadline |")
        md.append("| :--- | :--- | :---: | :--- |")
        for item in action_items:
            priority_emoji = "🔴" if item.get("priority", "Medium").lower() == "high" else ("🟡" if item.get("priority", "Medium").lower() == "medium" else "🟢")
            deadline = item.get("deadline") or "—"
            md.append(f"| {item.get('task')} | {item.get('owner', 'Unassigned')} | {priority_emoji} {item.get('priority')} | {deadline} |")
        md.append("")
        
    speakers = meeting.get("speaker_breakdown", [])
    if speakers:
        md.append("## 👥 Speaker Breakdown")
        for sp in speakers:
            md.append(f"- **{sp.get('speaker')}:** {sp.get('summary')}")
        md.append("")
        
    md.append("---")
    md.append("*Generated by Minutely — structured meeting intelligence.*")
    
    return "\n".join(md)
