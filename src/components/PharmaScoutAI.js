import React, { useState, useEffect } from 'react';
import { Search, FileText, Database, Brain, TrendingUp, Download, LogIn, User, ChevronRight, Loader2, CheckCircle2, Activity, Zap, Clock, UserPlus, Mail, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';

const PharmaScoutAI = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentView, setCurrentView] = useState('landing');
  const [currentUser, setCurrentUser] = useState(null);
  const [drugName, setDrugName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('');
  const [results, setResults] = useState(null);
  
  // Auth states
  const [authMode, setAuthMode] = useState('signin'); // 'signin' or 'signup'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    organization: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Simple localStorage-backed storage implementation (used as window.storage)
  // Attach only if not already provided (prevents overwriting in tests or other environments)
  const _localStorageAdapter = {
    async get(key) {
      const value = localStorage.getItem(key);
      if (value === null) throw new Error('Key not found');
      return { key, value };
    },
    async set(key, value) {
      localStorage.setItem(key, value);
      return { key, value };
    },
    async delete(key) {
      localStorage.removeItem(key);
      return { key, deleted: true };
    }
  };

  if (typeof window !== 'undefined') {
    window.storage = window.storage || _localStorageAdapter;
  }

  // Initialize - check if user is logged in
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const sessionData = await window.storage.get('pharmascout_session');
        if (sessionData && sessionData.value) {
          const session = JSON.parse(sessionData.value);
          // Check if session is valid (not expired)
          if (session.expiresAt > Date.now()) {
            setCurrentUser(session.user);
            setIsLoggedIn(true);
            setCurrentView('dashboard');
          } else {
            // Session expired
            await window.storage.delete('pharmascout_session');
          }
        }
      } catch (error) {
        console.log('No active session');
      }
    };
    checkAuth();
  }, []);

  // Validate email format
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate password strength
  const isStrongPassword = (password) => {
    return password.length >= 8 && 
           /[A-Z]/.test(password) && 
           /[a-z]/.test(password) && 
           /[0-9]/.test(password);
  };

  // Handle Sign Up
  const handleSignUp = async () => {
    setAuthError('');
    setAuthSuccess('');

    // Validation
    if (!formData.name.trim()) {
      setAuthError('Please enter your full name');
      return;
    }
    if (!isValidEmail(formData.email)) {
      setAuthError('Please enter a valid email address');
      return;
    }
    if (!isStrongPassword(formData.password)) {
      setAuthError('Password must be at least 8 characters with uppercase, lowercase, and numbers');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setAuthError('Passwords do not match');
      return;
    }
    if (!formData.organization.trim()) {
      setAuthError('Please enter your organization name');
      return;
    }

    try {
      // Check if user already exists
      try {
        const existingUser = await window.storage.get(`user_${formData.email}`);
        if (existingUser) {
          setAuthError('An account with this email already exists. Please sign in.');
          return;
        }
      } catch (e) {
        // User doesn't exist, which is what we want
      }

      // Create user object
      const newUser = {
        id: `user_${Date.now()}`,
        name: formData.name,
        email: formData.email,
        organization: formData.organization,
        createdAt: new Date().toISOString(),
        analysisCount: 0
      };

      // Store user credentials (in production, password would be hashed)
      const userCredentials = {
        email: formData.email,
        password: formData.password, // In production: hash this with bcrypt
        userData: newUser
      };

      // Save to database
      const saveResult = await window.storage.set(`user_${formData.email}`, JSON.stringify(userCredentials));
      
      if (!saveResult) {
        setAuthError('Failed to save account. Please try again.');
        return;
      }

      setAuthSuccess('Account created successfully! Redirecting to dashboard...');
      
      // Auto login after signup
      setTimeout(async () => {
        const session = {
          user: newUser,
          expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
        };
        await window.storage.set('pharmascout_session', JSON.stringify(session));
        setCurrentUser(newUser);
        setIsLoggedIn(true);
        setCurrentView('dashboard');
        setFormData({ name: '', email: '', password: '', confirmPassword: '', organization: '' });
      }, 1500);

    } catch (error) {
      setAuthError('Failed to create account. Please try again.');
      console.error('Signup error:', error);
    }
  };

  // Handle Sign In
  const handleSignIn = async () => {
    setAuthError('');
    setAuthSuccess('');

    // Validation
    if (!isValidEmail(formData.email)) {
      setAuthError('Please enter a valid email address');
      return;
    }
    if (!formData.password) {
      setAuthError('Please enter your password');
      return;
    }

    try {
      // Retrieve user credentials
      let userResult;
      try {
        userResult = await window.storage.get(`user_${formData.email}`);
      } catch (e) {
        // User not found
        setAuthError('No account found with this email. Please sign up.');
        return;
      }
      
      if (!userResult) {
        setAuthError('No account found with this email. Please sign up.');
        return;
      }

      const userCredentials = JSON.parse(userResult.value);

      // Verify password (in production, compare hashed passwords)
      if (userCredentials.password !== formData.password) {
        setAuthError('Incorrect password. Please try again.');
        return;
      }

      setAuthSuccess('Login successful! Redirecting...');

      // Create session
      setTimeout(async () => {
        const session = {
          user: userCredentials.userData,
          expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000) // 7 days
        };
        await window.storage.set('pharmascout_session', JSON.stringify(session));
        setCurrentUser(userCredentials.userData);
        setIsLoggedIn(true);
        setCurrentView('dashboard');
        setFormData({ name: '', email: '', password: '', confirmPassword: '', organization: '' });
      }, 1000);

    } catch (error) {
      setAuthError('Login failed. Please try again.');
      console.error('Signin error:', error);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    try {
      await window.storage.delete('pharmascout_session');
      setIsLoggedIn(false);
      setCurrentUser(null);
      setCurrentView('landing');
      setResults(null);
      setDrugName('');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Update analysis count
  const incrementAnalysisCount = async () => {
    if (currentUser) {
      try {
        let userResult;
        try {
          userResult = await window.storage.get(`user_${currentUser.email}`);
        } catch (e) {
          console.error('User not found for analysis count update');
          return;
        }
        
        if (userResult) {
          const userCredentials = JSON.parse(userResult.value);
          userCredentials.userData.analysisCount = (userCredentials.userData.analysisCount || 0) + 1;
          await window.storage.set(`user_${currentUser.email}`, JSON.stringify(userCredentials));
          
          // Update current user and session
          const updatedUser = userCredentials.userData;
          setCurrentUser(updatedUser);
          
          // Update session
          const session = {
            user: updatedUser,
            expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000)
          };
          await window.storage.set('pharmascout_session', JSON.stringify(session));
        }
      } catch (error) {
        console.error('Failed to update analysis count:', error);
      }
    }
  };

  // Simulated AI analysis pipeline
  const analyzeData = async (drug) => {
    const stages = [
      { name: 'Fetching clinical trials from ClinicalTrials.gov', duration: 2000 },
      { name: 'Retrieving USPTO patent data', duration: 1800 },
      { name: 'Scanning PubMed research papers', duration: 2200 },
      { name: 'AI Agent analyzing patterns', duration: 2500 },
      { name: 'Extracting therapeutic insights', duration: 2000 },
      { name: 'Generating evidence-based report', duration: 1500 }
    ];

    for (let stage of stages) {
      setAnalysisStage(stage.name);
      await new Promise(resolve => setTimeout(resolve, stage.duration));
    }

    const mockResults = {
      'metformin': {
        drug: 'Metformin',
        currentUse: 'Type 2 Diabetes',
        repurposingPotential: [
          {
            condition: 'Cancer Prevention',
            confidence: 87,
            evidence: 'Strong',
            trials: 23,
            mechanism: 'Inhibits mTOR pathway and reduces insulin resistance'
          },
          {
            condition: 'Polycystic Ovary Syndrome (PCOS)',
            confidence: 92,
            evidence: 'Very Strong',
            trials: 45,
            mechanism: 'Improves insulin sensitivity and reduces androgen levels'
          },
          {
            condition: 'Aging & Longevity',
            confidence: 76,
            evidence: 'Moderate',
            trials: 12,
            mechanism: 'Activates AMPK pathway, mimics caloric restriction'
          },
          {
            condition: 'Cardiovascular Disease',
            confidence: 84,
            evidence: 'Strong',
            trials: 34,
            mechanism: 'Reduces inflammation and improves endothelial function'
          }
        ],
        keyFindings: [
          'Multiple Phase III trials show 31% reduction in cancer incidence',
          'FDA has approved off-label use for PCOS treatment',
          'Ongoing longevity trials (TAME study) show promising results',
          'Meta-analysis of 300+ studies confirms cardiovascular benefits'
        ],
        patents: 18,
        publications: 3421,
        clinicalTrials: 114
      },
      'aspirin': {
        drug: 'Aspirin',
        currentUse: 'Pain Relief & Anti-inflammatory',
        repurposingPotential: [
          {
            condition: 'Colorectal Cancer Prevention',
            confidence: 89,
            evidence: 'Very Strong',
            trials: 38,
            mechanism: 'COX-2 inhibition reduces inflammation-driven carcinogenesis'
          },
          {
            condition: 'Cardiovascular Disease',
            confidence: 95,
            evidence: 'Very Strong',
            trials: 156,
            mechanism: 'Inhibits platelet aggregation, prevents thrombosis'
          },
          {
            condition: 'Preeclampsia Prevention',
            confidence: 82,
            evidence: 'Strong',
            trials: 27,
            mechanism: 'Reduces placental inflammation and vascular dysfunction'
          }
        ],
        keyFindings: [
          'Daily low-dose aspirin reduces CRC risk by 40% over 10 years',
          'USPSTF recommends aspirin for CVD prevention in high-risk groups',
          'WHO includes aspirin on Essential Medicines List',
          'New research explores Alzheimer\'s prevention potential'
        ],
        patents: 24,
        publications: 8932,
        clinicalTrials: 203
      }
    };

    const drugLower = drug.toLowerCase();
    return mockResults[drugLower] || {
      drug: drug,
      currentUse: 'Various indications',
      repurposingPotential: [
        {
          condition: 'Analysis in progress',
          confidence: 65,
          evidence: 'Preliminary',
          trials: 8,
          mechanism: 'Under investigation'
        }
      ],
      keyFindings: [
        'Limited data available - further research recommended',
        'AI models suggest potential therapeutic applications',
        'Additional clinical validation required'
      ],
      patents: 5,
      publications: 234,
      clinicalTrials: 12
    };
  };

  const handleAnalysis = async () => {
    if (!drugName.trim()) return;
    
    setIsAnalyzing(true);
    setCurrentView('analyzing');
    
    const result = await analyzeData(drugName);
    setResults(result);
    setIsAnalyzing(false);
    setCurrentView('results');
    
    // Increment user's analysis count
    await incrementAnalysisCount();
  };

  const downloadReport = () => {
    if (!results) return;

    const reportHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>PharmaScout AI - Drug Repurposing Report</title>
  <style>
    body {
      font-family: 'Arial', sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
      background: #fff;
    }
    .header {
      text-align: center;
      border-bottom: 3px solid #4F46E5;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      color: #4F46E5;
      font-size: 32px;
      margin: 0 0 10px 0;
    }
    .header p {
      color: #666;
      font-size: 14px;
      margin: 5px 0;
    }
    .user-info {
      background: #F3F4F6;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-size: 14px;
    }
    .section {
      margin: 30px 0;
      page-break-inside: avoid;
    }
    .section h2 {
      color: #4F46E5;
      font-size: 22px;
      border-bottom: 2px solid #E5E7EB;
      padding-bottom: 10px;
      margin-bottom: 20px;
    }
    .drug-info {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 25px;
      border-radius: 10px;
      margin-bottom: 30px;
    }
    .drug-info h3 {
      margin: 0 0 10px 0;
      font-size: 28px;
    }
    .drug-info p {
      margin: 5px 0;
      font-size: 16px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 15px;
      margin: 20px 0;
    }
    .stat-card {
      background: #F3F4F6;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      border: 2px solid #E5E7EB;
    }
    .stat-card .label {
      color: #6B7280;
      font-size: 12px;
      text-transform: uppercase;
      font-weight: 600;
    }
    .stat-card .value {
      color: #1F2937;
      font-size: 32px;
      font-weight: bold;
      margin-top: 5px;
    }
    .repurposing-card {
      background: #F9FAFB;
      border: 2px solid #E5E7EB;
      border-radius: 10px;
      padding: 20px;
      margin-bottom: 20px;
      page-break-inside: avoid;
    }
    .repurposing-card h3 {
      color: #1F2937;
      font-size: 20px;
      margin: 0 0 15px 0;
    }
    .confidence-bar {
      background: #E5E7EB;
      height: 30px;
      border-radius: 15px;
      overflow: hidden;
      margin: 15px 0;
    }
    .confidence-fill {
      background: linear-gradient(90deg, #10B981 0%, #059669 100%);
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 14px;
    }
    .evidence-badge {
      display: inline-block;
      background: #4F46E5;
      color: white;
      padding: 5px 15px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      margin-right: 10px;
    }
    .mechanism {
      background: #FEF3C7;
      border-left: 4px solid #F59E0B;
      padding: 15px;
      margin: 15px 0;
      border-radius: 5px;
    }
    .mechanism strong {
      color: #92400E;
    }
    .findings-list {
      list-style: none;
      padding: 0;
    }
    .findings-list li {
      background: #F0FDF4;
      border-left: 4px solid #10B981;
      padding: 15px;
      margin-bottom: 10px;
      border-radius: 5px;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 2px solid #E5E7EB;
      text-align: center;
      color: #6B7280;
      font-size: 12px;
    }
    .footer strong {
      color: #4F46E5;
    }
    @media print {
      body { padding: 20px; }
      .repurposing-card, .section { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🧬 PharmaScout AI</h1>
    <h2>Drug Repurposing Analysis Report</h2>
    <p>Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    <p>Powered by AI-driven analysis of clinical trials, patents, and scientific literature</p>
  </div>

  ${currentUser ? `
  <div class="user-info">
    <strong>Analyzed by:</strong> ${currentUser.name} (${currentUser.email})<br>
    <strong>Organization:</strong> ${currentUser.organization}<br>
    <strong>Total Analyses:</strong> ${currentUser.analysisCount || 0}
  </div>
  ` : ''}

  <div class="drug-info">
    <h3>${results.drug}</h3>
    <p><strong>Current Primary Use:</strong> ${results.currentUse}</p>
    <p><strong>Analysis Confidence:</strong> High</p>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="label">Clinical Trials</div>
      <div class="value">${results.clinicalTrials}</div>
    </div>
    <div class="stat-card">
      <div class="label">Patents Found</div>
      <div class="value">${results.patents}</div>
    </div>
    <div class="stat-card">
      <div class="label">Publications</div>
      <div class="value">${results.publications.toLocaleString()}</div>
    </div>
  </div>

  <div class="section">
    <h2>Executive Summary</h2>
    <p>
      Our AI-powered analysis has identified <strong>${results.repurposingPotential.length} potential therapeutic applications</strong> 
      for ${results.drug} beyond its current use in ${results.currentUse}. This comprehensive report synthesizes 
      data from ${results.clinicalTrials} clinical trials, ${results.patents} patents, and ${results.publications.toLocaleString()} 
      scientific publications to provide evidence-based recommendations for drug repurposing opportunities.
    </p>
  </div>

  <div class="section">
    <h2>Repurposing Opportunities</h2>
    ${results.repurposingPotential.map((potential, i) => `
      <div class="repurposing-card">
        <h3>${i + 1}. ${potential.condition}</h3>
        <div>
          <span class="evidence-badge">Evidence: ${potential.evidence}</span>
          <span class="evidence-badge">${potential.trials} Clinical Trials</span>
        </div>
        
        <div class="confidence-bar">
          <div class="confidence-fill" style="width: ${potential.confidence}%">
            ${potential.confidence}% Confidence
          </div>
        </div>

        <div class="mechanism">
          <strong>Mechanism of Action:</strong> ${potential.mechanism}
        </div>
      </div>
    `).join('')}
  </div>

  <div class="section">
    <h2>Key Findings</h2>
    <ul class="findings-list">
      ${results.keyFindings.map(finding => `<li>✓ ${finding}</li>`).join('')}
    </ul>
  </div>

  <div class="section">
    <h2>Methodology</h2>
    <p>
      This analysis was conducted using PharmaScout AI's proprietary multi-agent system, which leverages:
    </p>
    <ul>
      <li><strong>Data Sources:</strong> ClinicalTrials.gov, USPTO Patent Database, PubMed/MEDLINE</li>
      <li><strong>AI Models:</strong> Advanced NLP models for pattern recognition and insight extraction</li>
      <li><strong>Vector Database:</strong> Semantic search across millions of medical documents</li>
      <li><strong>Analysis Framework:</strong> LangGraph-orchestrated agent workflows</li>
    </ul>
  </div>

  <div class="section">
    <h2>Recommendations</h2>
    <p>
      Based on the analysis, we recommend the following next steps:
    </p>
    <ul>
      <li>Conduct detailed literature review of the highest-confidence opportunities</li>
      <li>Evaluate regulatory pathways for the identified indications</li>
      <li>Assess commercial viability and market opportunity</li>
      <li>Design preclinical or clinical studies to validate repurposing potential</li>
      <li>Engage with key opinion leaders in relevant therapeutic areas</li>
    </ul>
  </div>

  <div class="footer">
    <p><strong>PharmaScout AI</strong> - Accelerating Drug Discovery Through Artificial Intelligence</p>
    <p>This report is for research purposes only and should not be considered medical or clinical advice.</p>
    <p>© ${new Date().getFullYear()} PharmaScout AI. All rights reserved.</p>
  </div>
</body>
</html>
    `;

    const blob = new Blob([reportHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PharmaScout_${results.drug}_Report_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setTimeout(() => {
      alert('✅ Report downloaded successfully!\n\nThe HTML report can be:\n• Opened in any browser\n• Printed to PDF (Ctrl+P / Cmd+P)\n• Shared via email\n• Converted to other formats');
    }, 100);
  };

  // Landing Page
  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Brain className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                PharmaScout AI
              </span>
            </div>
            <button
              onClick={() => {
                setCurrentView('auth');
                setAuthMode('signin');
              }}
              className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Login
            </button>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-center mb-16">
            <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              AI-Powered Drug Repurposing
            </h1>
            <p className="text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Discover new therapeutic applications for existing medicines in minutes, not months
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  setCurrentView('auth');
                  setAuthMode('signup');
                }}
                className="px-8 py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all transform hover:scale-105 flex items-center gap-2 text-lg font-semibold shadow-lg"
              >
                Get Started
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-shadow">
              <div className="w-14 h-14 bg-indigo-100 rounded-xl flex items-center justify-center mb-4">
                <Clock className="w-8 h-8 text-indigo-600" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">90% Faster</h3>
              <p className="text-gray-600">
                Reduce research time from months to minutes with automated AI analysis
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-shadow">
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">70% Cost Savings</h3>
              <p className="text-gray-600">
                Dramatically reduce R&D costs by leveraging existing drug data
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-shadow">
              <div className="w-14 h-14 bg-pink-100 rounded-xl flex items-center justify-center mb-4">
                <Database className="w-8 h-8 text-pink-600" />
              </div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">Evidence-Based</h3>
              <p className="text-gray-600">
                Analysis backed by clinical trials, patents, and peer-reviewed research
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-12 shadow-xl">
            <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">How It Works</h2>
            <div className="grid md:grid-cols-4 gap-8">
              {[
                { icon: Search, title: 'Enter Drug', desc: 'Input the drug name you want to analyze' },
                { icon: Database, title: 'AI Fetches Data', desc: 'Automatically retrieves trials, patents, papers' },
                { icon: Brain, title: 'AI Analyzes', desc: 'Advanced NLP extracts insights and patterns' },
                { icon: FileText, title: 'Get Report', desc: 'Download comprehensive PDF with findings' }
              ].map((step, i) => (
                <div key={i} className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <step.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-bold text-lg mb-2 text-gray-800">{step.title}</h3>
                  <p className="text-gray-600 text-sm">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Auth Page (Sign In / Sign Up)
  if (currentView === 'auth') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl p-10 w-full max-w-md">
          <div className="flex items-center justify-center mb-8">
            <Brain className="w-12 h-12 text-indigo-600" />
          </div>
          <h2 className="text-3xl font-bold text-center mb-2 text-gray-800">
            {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-center text-gray-600 mb-8">
            {authMode === 'signin' ? 'Sign in to continue your research' : 'Join PharmaScout AI today'}
          </p>

          {/* Toggle between Sign In and Sign Up */}
          <div className="flex gap-2 mb-6 p-1 bg-gray-100 rounded-lg">
            <button
              onClick={() => {
                setAuthMode('signin');
                setAuthError('');
                setAuthSuccess('');
              }}
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                authMode === 'signin'
                  ? 'bg-white text-indigo-600 shadow'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setAuthMode('signup');
                setAuthError('');
                setAuthSuccess('');
              }}
              className={`flex-1 py-2 rounded-lg font-semibold transition-all ${
                authMode === 'signup'
                  ? 'bg-white text-indigo-600 shadow'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Error/Success Messages */}
          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-red-700">{authError}</span>
            </div>
          )}
          {authSuccess && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-green-700">{authSuccess}</span>
            </div>
          )}

          {/* Sign Up Form */}
          {authMode === 'signup' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Dr. Jane Smith"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="researcher@pharma.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Organization *
                </label>
                <div className="relative">
                  <Database className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Pharma Research Inc."
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Must be 8+ characters with uppercase, lowercase, and numbers
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && handleSignUp()}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                onClick={handleSignUp}
                className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold text-lg flex items-center justify-center gap-2"
              >
                <UserPlus className="w-5 h-5" />
                Create Account
              </button>
            </div>
          )}

          {/* Sign In Form */}
          {authMode === 'signin' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="researcher@pharma.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && handleSignIn()}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                onClick={handleSignIn}
                className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold text-lg flex items-center justify-center gap-2"
              >
                <LogIn className="w-5 h-5" />
                Sign In
              </button>
            </div>
          )}

          <button
            onClick={() => setCurrentView('landing')}
            className="w-full mt-6 py-3 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // Dashboard
  if (currentView === 'dashboard') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Brain className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                PharmaScout AI
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-indigo-100 rounded-lg">
                <User className="w-5 h-5 text-indigo-600" />
                <div className="text-left">
                  <div className="text-sm font-semibold text-indigo-900">{currentUser?.name}</div>
                  <div className="text-xs text-indigo-700">{currentUser?.organization}</div>
                </div>
              </div>
              <div className="text-sm text-gray-600 px-3 py-2 bg-white rounded-lg border border-gray-200">
                <span className="font-semibold">{currentUser?.analysisCount || 0}</span> analyses
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-5xl mx-auto px-6 py-12">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4 text-gray-800">Drug Repurposing Analysis</h1>
            <p className="text-xl text-gray-600">
              Enter a drug name to discover new therapeutic applications
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
            <div className="flex gap-4">
              <input
                type="text"
                value={drugName}
                onChange={(e) => setDrugName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAnalysis()}
                placeholder="Enter drug name (e.g., Metformin, Aspirin)"
                className="flex-1 px-6 py-4 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
              />
              <button
                onClick={handleAnalysis}
                disabled={!drugName.trim()}
                className="px-8 py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 font-semibold text-lg shadow-lg hover:shadow-xl"
              >
                <Zap className="w-5 h-5" />
                Analyze
              </button>
            </div>
            <div className="mt-4 text-sm text-gray-500">
              Try: <button onClick={() => setDrugName('Metformin')} className="text-indigo-600 hover:underline font-medium">Metformin</button> or <button onClick={() => setDrugName('Aspirin')} className="text-indigo-600 hover:underline font-medium">Aspirin</button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <Activity className="w-10 h-10 text-indigo-600 mb-3" />
              <h3 className="font-bold text-lg mb-2 text-gray-800">Real-Time Analysis</h3>
              <p className="text-gray-600 text-sm">AI agents work in parallel to fetch and analyze data</p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <Database className="w-10 h-10 text-purple-600 mb-3" />
              <h3 className="font-bold text-lg mb-2 text-gray-800">Multiple Sources</h3>
              <p className="text-gray-600 text-sm">ClinicalTrials.gov, USPTO, PubMed integration</p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <Brain className="w-10 h-10 text-pink-600 mb-3" />
              <h3 className="font-bold text-lg mb-2 text-gray-800">AI-Powered NLP</h3>
              <p className="text-gray-600 text-sm">Advanced models extract meaningful insights</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Analyzing View
  if (currentView === 'analyzing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl p-12 max-w-2xl w-full">
          <div className="text-center mb-8">
            <Brain className="w-20 h-20 text-indigo-600 mx-auto mb-4 animate-pulse" />
            <h2 className="text-3xl font-bold mb-2 text-gray-800">Analyzing {drugName}</h2>
            <p className="text-gray-600">AI agents are processing data from multiple sources...</p>
          </div>
          
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3 text-gray-700">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
              <span className="font-medium">{analysisStage}</span>
            </div>
          </div>

          <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-200">
            <h3 className="font-bold mb-3 text-gray-800">Processing Pipeline:</h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Clinical trials retrieval
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Patent database search
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Scientific literature scan
              </li>
              <li className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                AI pattern recognition
              </li>
              <li className="flex items-center gap-2 text-gray-400">
                <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                Report generation
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Results View
  if (currentView === 'results' && results) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Brain className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                PharmaScout AI
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={downloadReport}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
              >
                <Download className="w-4 h-4" />
                Download Report
              </button>
              <button
                onClick={() => setCurrentView('dashboard')}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
              >
                New Analysis
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold mb-2 text-gray-800">{results.drug}</h1>
                <p className="text-xl text-gray-600">Current Use: {results.currentUse}</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500 mb-1">Analysis Confidence</div>
                <div className="text-3xl font-bold text-green-600">High</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-6 border border-indigo-200">
                <div className="text-sm text-indigo-700 mb-1">Clinical Trials</div>
                <div className="text-3xl font-bold text-indigo-900">{results.clinicalTrials}</div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                <div className="text-sm text-purple-700 mb-1">Patents Found</div>
                <div className="text-3xl font-bold text-purple-900">{results.patents}</div>
              </div>
              <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-6 border border-pink-200">
                <div className="text-sm text-pink-700 mb-1">Publications</div>
                <div className="text-3xl font-bold text-pink-900">{results.publications}</div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Repurposing Potential</h2>
            <div className="space-y-4">
              {results.repurposingPotential.map((potential, i) => (
                <div key={i} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-1">{potential.condition}</h3>
                      <p className="text-sm text-gray-600">Evidence Level: <span className="font-semibold text-indigo-600">{potential.evidence}</span></p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-500 mb-1">Confidence</div>
                      <div className="text-2xl font-bold text-green-600">{potential.confidence}%</div>
                    </div>
                  </div>
                  <p className="text-gray-700 mb-3">
                    <span className="font-semibold">Mechanism:</span> {potential.mechanism}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <FileText className="w-4 h-4" />
                      {potential.trials} clinical trials
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Key Findings</h2>
            <ul className="space-y-3">
              {results.keyFindings.map((finding, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{finding}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default PharmaScoutAI;