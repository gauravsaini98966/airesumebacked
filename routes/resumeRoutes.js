const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// In-memory store (replace with MongoDB in production)
const resumes = new Map();

// Save resume
router.post('/save', (req, res) => {
  try {
    const { resumeData, template } = req.body;
    const id = resumeData.id || uuidv4();
    const resume = { ...resumeData, id, template: template || 'modern', updatedAt: new Date() };
    resumes.set(id, resume);
    res.json({ success: true, id, message: 'Resume saved!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get resume
router.get('/:id', (req, res) => {
  const resume = resumes.get(req.params.id);
  if (!resume) return res.status(404).json({ success: false, error: 'Resume not found' });
  res.json({ success: true, resume });
});

// Update resume
router.put('/:id', (req, res) => {
  try {
    const existing = resumes.get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    const updated = { ...existing, ...req.body, updatedAt: new Date() };
    resumes.set(req.params.id, updated);
    res.json({ success: true, message: 'Updated!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
