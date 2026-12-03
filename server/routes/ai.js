import { Router } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { authenticate } from '../auth.js';
import { db } from '../db.js';

export const aiRouter = Router();

const ACTIVE_TEXT_MODEL = 'gemini-4-hydrogen';

function getAiClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// POST /api/ai/describe - Gemini Listing Description Assistant
aiRouter.post('/describe', authenticate, async (req, res) => {
  const { title, categoryId, condition, keyPoints, originalPrice } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    res.status(400).json({ error: 'Product title (at least 3 characters) is required to generate a description.' });
    return;
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI drafting.',
    });
    return;
  }

  const category = categoryId ? db.getCategoryById(categoryId)?.name : 'General Student Essential';

  try {
    const prompt = `You are the CampusCart listing writer for a college student-to-student marketplace.
Help the student seller draft a clear, concise, honest listing description.

Item Details:
- Title: ${title.trim()}
- Category: ${category}
- Condition: ${condition || 'Good'}
- Key notes from seller: ${keyPoints || 'None specified'}
- Original Price: ${originalPrice ? '₹' + originalPrice : 'Not specified'}

Guidelines:
1. Keep the description honest, realistic, and tailored for university students (semester coursework, study utility, hostel living).
2. Do NOT invent fake warranty, imaginary serial numbers, or false promises.
3. Structure with 2 concise paragraphs: What the item is and its condition, followed by why it is useful for campus peers and easy handover.
4. Output plain text only with no markdown formatting.`;

    const response = await aiClient.models.generateContent({
      model: ACTIVE_TEXT_MODEL,
      contents: prompt,
    });

    const generated = response.text?.trim();
    if (!generated) {
      res.status(502).json({ error: 'Gemini returned an empty description. Please try again.' });
      return;
    }

    res.json({
      description: generated,
      isAiGenerated: true,
      model: ACTIVE_TEXT_MODEL,
    });
  } catch (err) {
    console.error('Gemini /api/ai/describe error:', err);
    res.status(502).json({
      error: err?.message || 'Unable to generate description with Gemini right now. Please try again.',
    });
  }
});

// POST /api/ai/suggest-category - Smart Category Detection via Gemini
aiRouter.post('/suggest-category', authenticate, async (req, res) => {
  const { title, description } = req.body;
  if (!title || typeof title !== 'string') {
    res.status(400).json({ error: 'Title is required.' });
    return;
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to auto-detect categories.',
    });
    return;
  }

  const categories = db.getCategories();
  const categoryList = categories.map((c) => `${c.id}: ${c.name}`).join('\n');

  try {
    const prompt = `Given this college marketplace item:
Title: "${title.trim()}"
Description: "${(description || '').trim()}"

Pick the single best matching category ID from this exact list:
${categoryList}`;

    const response = await aiClient.models.generateContent({
      model: ACTIVE_TEXT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoryId: { type: Type.STRING },
          },
          required: ['categoryId'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const matched = categories.find((c) => c.id === parsed.categoryId);
    if (!matched) {
      res.status(502).json({ error: 'Could not map item to a valid marketplace category.' });
      return;
    }

    res.json({ categoryId: matched.id, categoryName: matched.name });
  } catch (err) {
    console.error('Gemini /api/ai/suggest-category error:', err);
    res.status(502).json({
      error: err?.message || 'Category detection request failed. Please select a category manually.',
    });
  }
});

// POST /api/ai/suggest-price - Gemini Fair Campus Price Advisor
aiRouter.post('/suggest-price', authenticate, async (req, res) => {
  const { title, condition, originalPrice, categoryId } = req.body;
  if (!title || typeof title !== 'string') {
    res.status(400).json({ error: 'Title is required for price advice.' });
    return;
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server. Use the instant MRP calculator below or add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const category = categoryId ? db.getCategoryById(categoryId)?.name : 'Student Essential';

  try {
    const response = await aiClient.models.generateContent({
      model: ACTIVE_TEXT_MODEL,
      contents: `Suggest a fair peer-to-peer college resale price in Indian Rupees (INR) for:
- Item: ${title.trim()}
- Category: ${category}
- Condition: ${condition || 'Good'}
- Original MRP: ${originalPrice ? '₹' + originalPrice : 'Unknown'}

Be realistic for Indian university students buying secondhand on campus.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedMin: { type: Type.INTEGER },
            recommendedMax: { type: Type.INTEGER },
            suggestedPrice: { type: Type.INTEGER },
            rationale: { type: Type.STRING },
          },
          required: ['recommendedMin', 'recommendedMax', 'suggestedPrice', 'rationale'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({ ...parsed, model: ACTIVE_TEXT_MODEL });
  } catch (err) {
    console.error('Gemini /api/ai/suggest-price error:', err);
    res.status(502).json({
      error: err?.message || 'Could not retrieve Gemini price suggestion right now.',
    });
  }
});

// POST /api/ai/quality-check - Deterministic Listing Completeness Check
aiRouter.post('/quality-check', authenticate, (req, res) => {
  const { title, description, price, condition, pickupLocation } = req.body;

  const suggestions = [];
  let score = 100;

  if (!title || String(title).trim().length < 10) {
    suggestions.push('Add more specifics to the title (e.g., brand, model, or textbook edition).');
    score -= 20;
  }
  if (!description || String(description).trim().length < 40) {
    suggestions.push('Provide a more detailed description including physical wear and included accessories.');
    score -= 25;
  }
  if (!pickupLocation || String(pickupLocation).trim().length < 8) {
    suggestions.push('Specify a clear campus meetup location (e.g., library reception, hostel block, or academic quad).');
    score -= 15;
  }
  if (!condition) {
    suggestions.push('Select an accurate item condition.');
    score -= 10;
  }
  if (price === undefined || Number(price) < 0) {
    suggestions.push('Verify the selling price is set appropriately.');
    score -= 15;
  }

  res.json({
    qualityScore: Math.max(20, score),
    suggestions: suggestions.length > 0 ? suggestions : ['Listing looks complete, clear, and ready to post!'],
    isReady: score >= 70,
  });
});
