const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

// Generate resume content using free Gemini API
router.post('/generate', async (req, res) => {
  try {
    const { userInput } = req.body;
    
    const prompt = `You are a professional resume writer. Based on the following user information, generate a complete, professional resume data in JSON format.

User Input:
${JSON.stringify(userInput, null, 2)}

Generate a comprehensive resume JSON with this EXACT structure:
{
  "personalInfo": {
    "fullName": "...",
    "email": "...",
    "phone": "...",
    "location": "...",
    "linkedin": "linkedin.com/in/username",
    "github": "github.com/username",
    "website": "",
    "jobTitle": "...",
    "summary": "Write a compelling 3-4 sentence professional summary"
  },
  "experience": [
    {
      "company": "...",
      "position": "...",
      "startDate": "Jan 2022",
      "endDate": "Present",
      "current": true,
      "description": "...",
      "achievements": ["Achievement 1 with metrics", "Achievement 2 with metrics", "Achievement 3"]
    }
  ],
  "education": [
    {
      "institution": "...",
      "degree": "...",
      "field": "...",
      "startDate": "2018",
      "endDate": "2022",
      "gpa": "3.8"
    }
  ],
  "skills": {
    "technical": ["skill1", "skill2", "skill3", "skill4", "skill5"],
    "soft": ["Leadership", "Communication", "Problem Solving"],
    "languages": ["English", "Hindi"],
    "tools": ["tool1", "tool2", "tool3"]
  },
  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description of the project and your role",
      "technologies": ["React", "Node.js"],
      "link": "github.com/user/project"
    }
  ],
  "certifications": []
}

Respond ONLY with valid JSON, no markdown, no explanation.`;

    // Try Gemini API (free tier)
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    
    if (GEMINI_API_KEY) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
          })
        }
      );
      
      const geminiData = await geminiRes.json();
      const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (text) {
        const clean = text.replace(/```json|```/g, '').trim();
        const resumeData = JSON.parse(clean);
        return res.json({ success: true, resumeData });
      }
    }

    // Fallback: Generate smart resume from user input without AI
    const resumeData = generateSmartResume(userInput);
    res.json({ success: true, resumeData, fallback: true });

  } catch (error) {
    console.error('AI Generate error:', error);
    const resumeData = generateSmartResume(req.body.userInput);
    res.json({ success: true, resumeData, fallback: true });
  }
});

// Improve a specific section
router.post('/improve', async (req, res) => {
  try {
    const { section, content, jobTitle } = req.body;
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

    const prompt = `Improve this resume ${section} for a ${jobTitle || 'professional'} role. Make it more impactful, use action verbs, add metrics where possible. Return only the improved text, no explanation:\n\n${content}`;

    if (GEMINI_API_KEY) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.8, maxOutputTokens: 500 }
          })
        }
      );
      const data = await geminiRes.json();
      const improved = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (improved) return res.json({ success: true, improved: improved.trim() });
    }

    res.json({ success: true, improved: content });
  } catch (error) {
    res.json({ success: true, improved: req.body.content });
  }
});

function generateSmartResume(userInput) {
  const name = userInput.fullName || 'Professional Name';
  const firstName = name.split(' ')[0];
  const jobTitle = userInput.jobTitle || userInput.targetRole || 'Software Engineer';
  const skills = (userInput.skills || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  
  return {
    personalInfo: {
      fullName: name,
      email: userInput.email || `${firstName.toLowerCase()}@email.com`,
      phone: userInput.phone || '+1 (555) 000-0000',
      location: userInput.location || 'City, State',
      linkedin: `linkedin.com/in/${firstName.toLowerCase()}`,
      github: `github.com/${firstName.toLowerCase()}`,
      website: '',
      jobTitle: jobTitle,
      summary: `Results-driven ${jobTitle} with ${userInput.experience || '3+'} years of experience delivering high-quality solutions. Passionate about ${skills.slice(0, 2).join(' and ') || 'technology'} with a proven track record of driving innovation and efficiency. Committed to continuous learning and collaborative team success.`
    },
    experience: userInput.companies ? 
      userInput.companies.split(',').map((c, i) => ({
        company: c.trim(),
        position: jobTitle,
        startDate: `Jan ${2021 - i * 2}`,
        endDate: i === 0 ? 'Present' : `Dec ${2022 - i * 2}`,
        current: i === 0,
        description: `Led development of critical features and maintained high code quality standards.`,
        achievements: [
          `Improved system performance by 40% through optimization`,
          `Led team of ${3 + i} engineers delivering projects on time`,
          `Reduced bugs by 30% through implementation of testing frameworks`
        ]
      })) : [{
        company: userInput.company || 'Tech Company Inc.',
        position: jobTitle,
        startDate: 'Jan 2022',
        endDate: 'Present',
        current: true,
        description: 'Led development of scalable web applications serving thousands of users.',
        achievements: [
          'Increased application performance by 50% through code optimization',
          'Collaborated with cross-functional teams to deliver 10+ features',
          'Mentored 3 junior developers improving team productivity by 25%'
        ]
      }],
    education: [{
      institution: userInput.university || userInput.college || 'University Name',
      degree: userInput.degree || 'Bachelor of Science',
      field: userInput.field || 'Computer Science',
      startDate: '2018',
      endDate: '2022',
      gpa: userInput.gpa || '3.7'
    }],
    skills: {
      technical: skills.length > 0 ? skills.slice(0, 8) : ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'Git', 'REST APIs', 'MongoDB'],
      soft: ['Problem Solving', 'Team Leadership', 'Communication', 'Agile/Scrum'],
      languages: ['English', 'Hindi'],
      tools: ['VS Code', 'Docker', 'GitHub', 'Postman', 'Jira']
    },
    projects: [{
      name: `${jobTitle.split(' ')[0]} Portfolio Project`,
      description: `Built a full-stack application demonstrating core ${skills[0] || 'development'} skills with modern best practices.`,
      technologies: skills.slice(0, 3).length > 0 ? skills.slice(0, 3) : ['React', 'Node.js', 'MongoDB'],
      link: `github.com/${firstName.toLowerCase()}/project`
    }],
    certifications: []
  };
}

module.exports = router;
