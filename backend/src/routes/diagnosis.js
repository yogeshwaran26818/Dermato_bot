// routes/diagnosis.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Multer setup (store in memory, not disk)
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Function to run Python prediction
function runPythonPrediction(imageBuffer) {
  return new Promise((resolve, reject) => {
    const repoRoot = path.join(__dirname, '../..');
    const pythonScript = path.join(repoRoot, 'predict.py');

    // Prefer the project's venv Python if available (Windows path)
    const venvPython = path.join(repoRoot, 'ml-service', 'venv', 'Scripts', 'python.exe');
    const pythonExecutable = fs.existsSync(venvPython) ? venvPython : 'python';

    const python = spawn(pythonExecutable, [pythonScript], {
      cwd: repoRoot
    });
    
    let result = '';
    let error = '';
    
    // Convert image buffer to base64
    const imageBase64 = imageBuffer.toString('base64');
    
    python.stdout.on('data', (data) => {
      result += data.toString();
    });
    
    python.stderr.on('data', (data) => {
      error += data.toString();
    });
    
    python.on('close', (code) => {
      if (code === 0) {
        try {
          const prediction = JSON.parse(result);
          resolve(prediction);
        } catch (e) {
          reject(new Error('Failed to parse prediction result'));
        }
      } else {
        reject(new Error(`Python script failed: ${error}`));
      }
    });
    
    // Send image data to Python script
    python.stdin.write(imageBase64);
    python.stdin.end();
  });
}

// POST /api/diagnosis/analyze
router.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    console.log('=== DIAGNOSIS REQUEST ===');
    console.log('File:', req.file);
    console.log('========================');
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    // Run Python prediction
    const prediction = await runPythonPrediction(req.file.buffer);
    
    if (prediction.error) {
      throw new Error(prediction.error);
    }
    
    const response = {
      _id: '507f1f77bcf86cd799439011',
      prediction: prediction.prediction,
      confidence: parseFloat(prediction.confidence.toFixed(4)),
      message: 'Image analyzed successfully using CNN model',
      filename: req.file.originalname,
      size: req.file.size,
      timestamp: new Date().toISOString(),
      allPredictions: prediction.all_predictions
    };

    res.json(response);

  } catch (error) {
    console.error('❌ Error analyzing image:', error.message);
    res.status(500).json({ error: 'Image analysis failed: ' + error.message });
  }
});

// GET /api/diagnosis/history
router.get('/history', async (req, res) => {
  try {
    // Mock history data
    const mockHistory = [
      {
        _id: '507f1f77bcf86cd799439011',
        prediction: 'Cellulitis',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
        filename: 'test-image.jpg'
      }
    ];
    
    res.json(mockHistory);
  } catch (error) {
    console.error('❌ Error fetching history:', error.message);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
