const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Load medical knowledge base
let medicalKnowledge = '';
try {
  const knowledgePath = path.join(__dirname, '../../Oxford-Handbook-of-Medical-Dermatology.txt');
  medicalKnowledge = fs.readFileSync(knowledgePath, 'utf8');
  console.log('✅ Medical knowledge base loaded');
} catch (error) {
  console.error('❌ Failed to load medical knowledge base:', error.message);
}

// Simple RAG function to find relevant context
function findRelevantContext(query, knowledge) {
  const queryLower = query.toLowerCase();
  const lines = knowledge.split('\n');
  const relevantLines = [];
  
  // Find lines containing query terms
  const queryTerms = queryLower.split(' ').filter(term => term.length > 2);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (queryTerms.some(term => line.includes(term))) {
      // Include context (previous and next lines)
      const start = Math.max(0, i - 2);
      const end = Math.min(lines.length, i + 3);
      relevantLines.push(...lines.slice(start, end));
    }
  }
  
  // Remove duplicates and limit context
  const uniqueLines = [...new Set(relevantLines)];
  return uniqueLines.slice(0, 20).join('\n');
}

// Send message to AI
router.post('/message', async (req, res) => {
  try {
    const { message, diagnosisId } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Find relevant medical context
    const relevantContext = findRelevantContext(message, medicalKnowledge);
    
    // Generate response based on medical knowledge
    let response = '';
    
    if (relevantContext) {
      // Extract key information from context
      const contextLines = relevantContext.split('\n').filter(line => line.trim());
      const keyInfo = contextLines.slice(0, 5).join(' ');
      
      response = `Based on medical literature: ${keyInfo}\n\nIMPORTANT: This information is for educational purposes only. Always consult with a qualified healthcare provider for proper diagnosis and treatment. If you have a medical emergency, seek immediate medical attention.`;
    } else {
      response = `I understand you're asking about "${message}". While I don't have specific information about this in my current knowledge base, I recommend consulting with a qualified dermatologist or healthcare provider for proper evaluation and treatment.\n\nIMPORTANT: This is for informational purposes only and should not replace professional medical advice.`;
    }
    
    res.json({ response });
  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

// Get chat history for a diagnosis
router.get('/history/:diagnosisId', async (req, res) => {
  try {
    // Mock chat history
    const mockHistory = {
      messages: [
        { role: 'user', content: 'What should I do about this condition?' },
        { role: 'assistant', content: 'Based on medical literature, I recommend consulting with a healthcare professional for proper diagnosis and treatment.' }
      ]
    };
    
    res.json(mockHistory);
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

module.exports = router;