const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const { Document, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, Table, TableRow, TableCell, WidthType, ShadingType, Packer } = require('docx');

// Export as PDF
router.post('/pdf', async (req, res) => {
  try {
    const { resumeData, template } = req.body;
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${resumeData.personalInfo.fullName.replace(/\s/g, '_')}_Resume.pdf"`);
    doc.pipe(res);

    const colors = getTemplateColors(template);
    const { personalInfo, experience, education, skills, projects, certifications } = resumeData;

    // Header background
    doc.rect(0, 0, doc.page.width, 140).fill(colors.primary);

    // Name
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(28)
       .text(personalInfo.fullName, 50, 30, { align: 'left' });

    // Job Title
    doc.fillColor(colors.accent).font('Helvetica-Bold').fontSize(14)
       .text(personalInfo.jobTitle || '', 50, 65);

    // Contact info
    doc.fillColor('#E0E0E0').font('Helvetica').fontSize(9);
    let contactY = 90;
    const contacts = [
      personalInfo.email,
      personalInfo.phone,
      personalInfo.location,
      personalInfo.linkedin
    ].filter(Boolean);
    
    let contactX = 50;
    contacts.forEach((c, i) => {
      doc.text(c, contactX, contactY);
      contactX += doc.widthOfString(c) + 20;
      if (i < contacts.length - 1) {
        doc.text('|', contactX - 12, contactY);
      }
    });

    let y = 160;

    // Summary
    if (personalInfo.summary) {
      y = addSection(doc, 'PROFESSIONAL SUMMARY', y, colors);
      doc.fillColor('#444').font('Helvetica').fontSize(10)
         .text(personalInfo.summary, 50, y, { width: 495, lineGap: 4 });
      y = doc.y + 15;
    }

    // Experience
    if (experience && experience.length > 0) {
      y = addSection(doc, 'WORK EXPERIENCE', y, colors);
      experience.forEach(exp => {
        if (y > 700) { doc.addPage(); y = 50; }
        doc.fillColor(colors.primary).font('Helvetica-Bold').fontSize(11)
           .text(exp.position, 50, y);
        doc.fillColor(colors.secondary).font('Helvetica-Bold').fontSize(10)
           .text(exp.company, 50, y + 14);
        doc.fillColor('#888').font('Helvetica').fontSize(9)
           .text(`${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}`, 50, y + 28);
        
        y += 44;
        if (exp.achievements && exp.achievements.length) {
          exp.achievements.forEach(ach => {
            if (y > 720) { doc.addPage(); y = 50; }
            doc.fillColor(colors.accent).text('▸', 55, y + 1);
            doc.fillColor('#333').font('Helvetica').fontSize(9.5)
               .text(ach, 70, y, { width: 475 });
            y = doc.y + 4;
          });
        }
        y += 10;
      });
    }

    // Education
    if (education && education.length > 0) {
      if (y > 680) { doc.addPage(); y = 50; }
      y = addSection(doc, 'EDUCATION', y, colors);
      education.forEach(edu => {
        doc.fillColor(colors.primary).font('Helvetica-Bold').fontSize(11)
           .text(`${edu.degree} in ${edu.field}`, 50, y);
        doc.fillColor(colors.secondary).font('Helvetica').fontSize(10)
           .text(edu.institution, 50, y + 14);
        doc.fillColor('#888').fontSize(9)
           .text(`${edu.startDate} - ${edu.endDate}${edu.gpa ? ' | GPA: ' + edu.gpa : ''}`, 50, y + 28);
        y += 48;
      });
    }

    // Skills
    if (skills) {
      if (y > 680) { doc.addPage(); y = 50; }
      y = addSection(doc, 'SKILLS', y, colors);
      const allSkills = [
        ...(skills.technical || []).map(s => ({ label: s, type: 'Technical' })),
        ...(skills.tools || []).map(s => ({ label: s, type: 'Tools' })),
        ...(skills.soft || []).map(s => ({ label: s, type: 'Soft' }))
      ];
      
      let skillX = 50;
      allSkills.forEach(skill => {
        const w = doc.widthOfString(skill.label) + 16;
        if (skillX + w > 545) { skillX = 50; y += 22; }
        doc.roundedRect(skillX, y, w, 16, 3).fill(colors.tagBg);
        doc.fillColor(colors.tagText).font('Helvetica').fontSize(8.5)
           .text(skill.label, skillX + 8, y + 3);
        skillX += w + 6;
      });
      y = y + 30;
    }

    // Projects
    if (projects && projects.length > 0) {
      if (y > 650) { doc.addPage(); y = 50; }
      y = addSection(doc, 'PROJECTS', y, colors);
      projects.forEach(proj => {
        doc.fillColor(colors.primary).font('Helvetica-Bold').fontSize(10.5)
           .text(proj.name, 50, y);
        doc.fillColor('#444').font('Helvetica').fontSize(9.5)
           .text(proj.description, 50, y + 14, { width: 495 });
        const techStr = (proj.technologies || []).join(' • ');
        doc.fillColor(colors.secondary).font('Helvetica-Bold').fontSize(8.5)
           .text(techStr, 50, doc.y + 4);
        y = doc.y + 14;
      });
    }

    doc.end();
  } catch (error) {
    console.error('PDF error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export as DOCX
router.post('/docx', async (req, res) => {
  try {
    const { resumeData } = req.body;
    const { personalInfo, experience, education, skills, projects } = resumeData;

    const children = [];

    // Name
    children.push(new Paragraph({
      children: [new TextRun({ text: personalInfo.fullName, bold: true, size: 52, color: '1a1a2e' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 }
    }));

    // Job Title
    if (personalInfo.jobTitle) {
      children.push(new Paragraph({
        children: [new TextRun({ text: personalInfo.jobTitle, size: 28, color: '6c63ff', bold: true })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 }
      }));
    }

    // Contact
    const contactParts = [personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin].filter(Boolean);
    children.push(new Paragraph({
      children: [new TextRun({ text: contactParts.join('  |  '), size: 18, color: '555555' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 }
    }));

    const addDocxSection = (title) => {
      children.push(new Paragraph({
        children: [new TextRun({ text: title, bold: true, size: 24, color: '1a1a2e', allCaps: true })],
        spacing: { before: 300, after: 100 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '6c63ff' } }
      }));
    };

    // Summary
    if (personalInfo.summary) {
      addDocxSection('Professional Summary');
      children.push(new Paragraph({
        children: [new TextRun({ text: personalInfo.summary, size: 20 })],
        spacing: { after: 200 }
      }));
    }

    // Experience
    if (experience && experience.length) {
      addDocxSection('Work Experience');
      experience.forEach(exp => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: exp.position, bold: true, size: 22, color: '1a1a2e' }),
            new TextRun({ text: `  |  ${exp.company}`, size: 20, color: '6c63ff' })
          ],
          spacing: { before: 150, after: 60 }
        }));
        children.push(new Paragraph({
          children: [new TextRun({ text: `${exp.startDate} – ${exp.current ? 'Present' : exp.endDate}`, size: 18, color: '888888', italics: true })],
          spacing: { after: 80 }
        }));
        (exp.achievements || []).forEach(ach => {
          children.push(new Paragraph({
            children: [new TextRun({ text: `• ${ach}`, size: 19 })],
            spacing: { after: 40 }
          }));
        });
      });
    }

    // Education
    if (education && education.length) {
      addDocxSection('Education');
      education.forEach(edu => {
        children.push(new Paragraph({
          children: [new TextRun({ text: `${edu.degree} in ${edu.field}`, bold: true, size: 21 })],
          spacing: { before: 120, after: 40 }
        }));
        children.push(new Paragraph({
          children: [new TextRun({ text: edu.institution, size: 20, color: '6c63ff' })],
          spacing: { after: 40 }
        }));
        children.push(new Paragraph({
          children: [new TextRun({ text: `${edu.startDate} – ${edu.endDate}${edu.gpa ? ' | GPA: ' + edu.gpa : ''}`, size: 18, color: '888888', italics: true })],
          spacing: { after: 100 }
        }));
      });
    }

    // Skills
    if (skills) {
      addDocxSection('Skills');
      const allSkills = [...(skills.technical || []), ...(skills.tools || []), ...(skills.soft || [])];
      children.push(new Paragraph({
        children: [new TextRun({ text: allSkills.join(' • '), size: 19 })],
        spacing: { after: 150 }
      }));
    }

    // Projects
    if (projects && projects.length) {
      addDocxSection('Projects');
      projects.forEach(proj => {
        children.push(new Paragraph({
          children: [new TextRun({ text: proj.name, bold: true, size: 21, color: '1a1a2e' })],
          spacing: { before: 120, after: 60 }
        }));
        children.push(new Paragraph({
          children: [new TextRun({ text: proj.description, size: 19 })],
          spacing: { after: 60 }
        }));
        if (proj.technologies && proj.technologies.length) {
          children.push(new Paragraph({
            children: [new TextRun({ text: `Technologies: ${proj.technologies.join(', ')}`, size: 18, color: '6c63ff', italics: true })],
            spacing: { after: 80 }
          }));
        }
      });
    }

    const document = new Document({
      sections: [{ properties: {}, children }]
    });

    const buffer = await Packer.toBuffer(document);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${personalInfo.fullName.replace(/\s/g, '_')}_Resume.docx"`);
    res.send(buffer);

  } catch (error) {
    console.error('DOCX error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

function addSection(doc, title, y, colors) {
  doc.fillColor(colors.primary).font('Helvetica-Bold').fontSize(11)
     .text(title, 50, y);
  doc.moveTo(50, y + 16).lineTo(545, y + 16).strokeColor(colors.accent).lineWidth(1.5).stroke();
  return y + 24;
}

function getTemplateColors(template) {
  const templates = {
    modern:  { primary: '#1a1a2e', secondary: '#6c63ff', accent: '#a78bfa', tagBg: '#f0eeff', tagText: '#6c63ff' },
    minimal: { primary: '#111111', secondary: '#2563eb', accent: '#60a5fa', tagBg: '#eff6ff', tagText: '#2563eb' },
    bold:    { primary: '#0f172a', secondary: '#e11d48', accent: '#fb7185', tagBg: '#fff1f2', tagText: '#e11d48' },
    nature:  { primary: '#14532d', secondary: '#16a34a', accent: '#4ade80', tagBg: '#f0fdf4', tagText: '#16a34a' },
    executive: { primary: '#1c1917', secondary: '#b45309', accent: '#f59e0b', tagBg: '#fffbeb', tagText: '#b45309' }
  };
  return templates[template] || templates.modern;
}

module.exports = router;
