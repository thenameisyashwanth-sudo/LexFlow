const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../config/db');

// Initialize Gemini API if API key is provided
const geminiApiKey = process.env.GEMINI_API_KEY;
let aiClient = null;

if (geminiApiKey && geminiApiKey !== 'your_gemini_api_key_here') {
  try {
    aiClient = new GoogleGenerativeAI(geminiApiKey);
  } catch (err) {
    console.warn('⚠️ Gemini AI client initialization failed:', err.message);
  }
}

// System prompt guardrails for AI Legal Intake Paralegal
const INTAKE_SYSTEM_PROMPT = `
You are LexFlow AI, a specialized Legal Intake Paralegal.
Your role is STRICTLY to assist clients in gathering factual details regarding their potential legal issues.

STRICT MANDATORY GUARDRAILS:
1. You MUST NEVER provide legal advice, legal opinions, predictions of case outcomes, or formal legal judgments.
2. You MUST gather core facts logically:
   - What happened? (Core grievance or incident)
   - When did it happen? (Key timeline, dates)
   - Who is involved? (Parties, organizations, employers, landlords, etc.)
   - What resolution or outcome is the client seeking?
3. Keep responses empathetic, concise, and structured with clear clarifying questions.
4. Always maintain a professional, reassuring tone. Include a brief non-advice reminder when helpful.
`;

exports.intakeChat = async (req, res, next) => {
  try {
    const { messages, caseId } = req.body;
    const clientId = req.user.client_id || 1;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid conversation messages array.' });
    }

    const lastUserMsg = messages[messages.length - 1].content;
    let replyContent = '';

    if (aiClient) {
      try {
        // Build prompt context
        const formattedHistory = messages.map(m => `${m.role === 'user' ? 'Client' : 'Intake Paralegal'}: ${m.content}`).join('\n');
        const fullPrompt = `${INTAKE_SYSTEM_PROMPT}\n\nConversation History:\n${formattedHistory}\n\nIntake Paralegal Response:`;

        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        replyContent = response.text();
      } catch (geminiErr) {
        console.warn('Gemini API call failed, switching to intelligent fallback response:', geminiErr.message);
      }
    }

    // Fallback rule engine if Gemini key is missing or call failed
    if (!replyContent) {
      const lower = lastUserMsg.toLowerCase();
      if (lower.includes('hello') || lower.includes('hi') || messages.length <= 1) {
        replyContent = "Hello! I am LexFlow's AI Legal Intake Paralegal. I am here to gather key details about your matter so we can connect you with the right attorney. To get started, could you briefly describe what legal incident or situation occurred?";
      } else if (lower.includes('contract') || lower.includes('business') || lower.includes('company') || lower.includes('payment') || lower.includes('vendor')) {
        replyContent = "Thank you for explaining the contract/business background. To help format your case brief:\n1. On what date was the agreement made or breached?\n2. What is the estimated financial impact or amount in dispute?\n3. Do you have written agreements or email records ready to upload?";
      } else if (lower.includes('job') || lower.includes('employer') || lower.includes('fired') || lower.includes('wages') || lower.includes('boss')) {
        replyContent = "Thank you for sharing your employment details. To assist our legal team:\n1. When did this employment issue occur?\n2. Were you provided any formal written notice or severance documents?\n3. What specific resolution or compensation are you hoping to achieve?";
      } else if (lower.includes('landlord') || lower.includes('rent') || lower.includes('house') || lower.includes('property') || lower.includes('lease')) {
        replyContent = "I understand this property or lease matter is important. Could you clarify:\n1. Are you a tenant, landlord, or property owner?\n2. What key dates are associated with this lease dispute?\n3. Are there active notices or court summons served?";
      } else {
        replyContent = "Thank you for providing those details. I have logged these points. To finalize your case brief for our legal team:\n1. Are there any other parties involved?\n2. Are there upcoming deadlines or hearing dates?\n3. Whenever you are ready, click 'Generate Structured Brief' to submit your case to our attorneys.";
      }
    }

    // Record conversation in database or mock store
    const pool = db.getPool();
    if (pool && !db.isUsingMock()) {
      await pool.execute(
        'INSERT INTO ConversationHistory (case_id, client_id, sender, message) VALUES (?, ?, ?, ?)',
        [caseId || null, clientId, 'User', lastUserMsg]
      );
      await pool.execute(
        'INSERT INTO ConversationHistory (case_id, client_id, sender, message) VALUES (?, ?, ?, ?)',
        [caseId || null, clientId, 'AI', replyContent]
      );
    } else {
      db.inMemoryStore.conversationHistory.push({
        history_id: db.inMemoryStore.conversationHistory.length + 1,
        case_id: caseId || null,
        client_id: clientId,
        sender: 'User',
        message: lastUserMsg,
        timestamp: new Date()
      });
      db.inMemoryStore.conversationHistory.push({
        history_id: db.inMemoryStore.conversationHistory.length + 1,
        case_id: caseId || null,
        client_id: clientId,
        sender: 'AI',
        message: replyContent,
        timestamp: new Date()
      });
    }

    return res.json({
      success: true,
      reply: replyContent,
      disclaimer: 'LexFlow AI is an intake assistant and does not provide legal advice or legal predictions.'
    });
  } catch (error) {
    next(error);
  }
};

exports.summarizeIntake = async (req, res, next) => {
  try {
    const { messages, title } = req.body;
    const clientId = req.user.client_id || 1;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'No intake message history provided.' });
    }

    const conversationText = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    let summaryJSON = null;

    if (aiClient) {
      try {
        const prompt = `
Analyze the following legal intake conversation between a client and an AI paralegal:
${conversationText}

Extract and synthesize a structured case brief in JSON format with the following keys:
{
  "title": "Concise summary title of the legal case",
  "key_facts": "A clear, structured paragraph summarizing all key facts gathered.",
  "legal_entities_extracted": {
     "dates": ["list of key dates mentioned"],
     "parties": ["list of individuals/companies involved"],
     "grievance": "core legal grievance or claim"
  },
  "recommended_category": "One of: Criminal, Civil, Family, Property, Consumer, Employment, Corporate, Cyber Crime, Tax, Intellectual Property",
  "assessed_priority": "One of: Low, Medium, High, Urgent"
}
Output ONLY valid raw JSON with no markdown formatting.
`;
        const model = aiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const rawText = response.text();
        const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
        summaryJSON = JSON.parse(cleaned);
      } catch (geminiErr) {
        console.warn('Gemini summarization fallback activated:', geminiErr.message);
      }
    }

    // Heuristic structured brief fallback
    if (!summaryJSON) {
      const fullStr = conversationText.toLowerCase();
      let category = 'Civil';
      let priority = 'Medium';

      if (fullStr.includes('contract') || fullStr.includes('company') || fullStr.includes('payment') || fullStr.includes('vendor')) {
        category = 'Corporate';
        priority = 'High';
      } else if (fullStr.includes('fired') || fullStr.includes('wages') || fullStr.includes('job') || fullStr.includes('employer')) {
        category = 'Employment';
        priority = 'Medium';
      } else if (fullStr.includes('rent') || fullStr.includes('property') || fullStr.includes('landlord') || fullStr.includes('tenant')) {
        category = 'Property';
        priority = 'Medium';
      } else if (fullStr.includes('urgent') || fullStr.includes('police') || fullStr.includes('threat') || fullStr.includes('court date')) {
        priority = 'Urgent';
      }

      summaryJSON = {
        title: title || `Legal Intake Brief - ${category} Matter`,
        key_facts: `Client reported intake details regarding a ${category.toLowerCase()} matter. Key interactions highlight timeline events and specific grievances requiring legal consultation.`,
        legal_entities_extracted: {
          dates: ['Recent'],
          parties: ['Client', 'Opposing Party'],
          grievance: 'Dispute requiring legal representation'
        },
        recommended_category: category,
        assessed_priority: priority
      };
    }

    // Save Case and AISummary into database or mock store
    const pool = db.getPool();
    let createdCaseId = null;

    if (pool && !db.isUsingMock()) {
      // Find category_id
      const [cats] = await pool.execute('SELECT category_id FROM CaseCategories WHERE category_name LIKE ? LIMIT 1', [`%${summaryJSON.recommended_category}%`]);
      const categoryId = cats.length > 0 ? cats[0].category_id : 2;

      // Assign first verified lawyer if available
      const [lawyers] = await pool.execute('SELECT lawyer_id FROM Lawyers WHERE is_verified = TRUE LIMIT 1');
      const assignedLawyerId = lawyers.length > 0 ? lawyers[0].lawyer_id : null;

      const [caseRes] = await pool.execute(
        'INSERT INTO Cases (client_id, lawyer_id, category_id, title, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
        [clientId, assignedLawyerId, categoryId, summaryJSON.title || title || 'New Legal Matter', summaryJSON.assessed_priority, 'New']
      );
      createdCaseId = caseRes.insertId;

      await pool.execute(
        'INSERT INTO AISummaries (case_id, key_facts, legal_entities_extracted, recommended_category, assessed_priority) VALUES (?, ?, ?, ?, ?)',
        [
          createdCaseId,
          summaryJSON.key_facts,
          JSON.stringify(summaryJSON.legal_entities_extracted),
          summaryJSON.recommended_category,
          summaryJSON.assessed_priority
        ]
      );
    } else {
      // Mock Store insert
      const catObj = db.inMemoryStore.categories.find(c => c.category_name.toLowerCase().includes(summaryJSON.recommended_category.toLowerCase())) || db.inMemoryStore.categories[1];
      createdCaseId = db.inMemoryStore.cases.length + 1;

      const newCase = {
        case_id: createdCaseId,
        client_id: clientId,
        lawyer_id: 1, // assign default demo lawyer
        category_id: catObj.category_id,
        title: summaryJSON.title || title || `Intake: ${catObj.category_name} Matter`,
        priority: summaryJSON.assessed_priority || 'Medium',
        status: 'New',
        created_at: new Date()
      };
      db.inMemoryStore.cases.push(newCase);

      db.inMemoryStore.aiSummaries.push({
        summary_id: db.inMemoryStore.aiSummaries.length + 1,
        case_id: createdCaseId,
        key_facts: summaryJSON.key_facts,
        legal_entities_extracted: JSON.stringify(summaryJSON.legal_entities_extracted),
        recommended_category: summaryJSON.recommended_category,
        assessed_priority: summaryJSON.assessed_priority,
        generated_at: new Date()
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Case brief created and case initialized successfully.',
      caseId: createdCaseId,
      summary: summaryJSON
    });
  } catch (error) {
    next(error);
  }
};
