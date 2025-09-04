/**
 * InsightIQ Chatbot Widget
 * Embeddable chatbot widget for websites
 */
(function() {
  'use strict';

  // Widget configuration from script attributes
  const script = document.currentScript || document.querySelector('script[data-chatbot-id]');
  if (!script) {
    console.error('InsightIQ Widget: Script tag with data-chatbot-id not found');
    return;
  }

  const config = {
    chatbotId: script.getAttribute('data-chatbot-id'),
    primaryColor: script.getAttribute('data-primary-color') || '#3B82F6',
    position: script.getAttribute('data-position') || 'bottom-right',
    welcomeMessage: script.getAttribute('data-welcome-message') || 'Hi! How can I help you today?',
    botName: script.getAttribute('data-bot-name') || 'Assistant',
    apiBase: script.getAttribute('data-api-base') || window.location.origin
  };

  if (!config.chatbotId) {
    console.error('InsightIQ Widget: data-chatbot-id is required');
    return;
  }

  // Widget state
  let isOpen = false;
  let conversationId = null;
  let sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  let messages = [];

  // Create widget styles
  const styles = `
    .insightiq-widget-container {
      position: fixed;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      ${getPositionStyles(config.position)}
    }
    
    .insightiq-widget-button {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background-color: ${config.primaryColor};
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s ease;
      color: white;
    }
    
    .insightiq-widget-button:hover {
      transform: scale(1.05);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
    }
    
    .insightiq-widget-chat {
      width: 350px;
      height: 500px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
      display: none;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid #e5e7eb;
    }
    
    .insightiq-widget-chat.open {
      display: flex;
    }
    
    .insightiq-widget-header {
      background-color: ${config.primaryColor};
      color: white;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .insightiq-widget-header-content {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .insightiq-widget-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background-color: rgba(255, 255, 255, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
    }
    
    .insightiq-widget-close {
      background: none;
      border: none;
      color: white;
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      opacity: 0.8;
    }
    
    .insightiq-widget-close:hover {
      opacity: 1;
      background-color: rgba(255, 255, 255, 0.1);
    }
    
    .insightiq-widget-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background-color: #f9fafb;
    }
    
    .insightiq-widget-message {
      margin-bottom: 16px;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    
    .insightiq-widget-message.user {
      flex-direction: row-reverse;
    }
    
    .insightiq-widget-message-content {
      max-width: 70%;
      padding: 12px 16px;
      border-radius: 12px;
      font-size: 14px;
      line-height: 1.4;
    }
    
    .insightiq-widget-message.user .insightiq-widget-message-content {
      background-color: ${config.primaryColor};
      color: white;
      border-bottom-right-radius: 4px;
    }
    
    .insightiq-widget-message.assistant .insightiq-widget-message-content {
      background-color: white;
      color: #374151;
      border: 1px solid #e5e7eb;
      border-bottom-left-radius: 4px;
    }
    
    .insightiq-widget-message-avatar {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background-color: ${config.primaryColor};
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
      flex-shrink: 0;
    }
    
    .insightiq-widget-input-container {
      padding: 16px;
      background: white;
      border-top: 1px solid #e5e7eb;
      display: flex;
      gap: 8px;
    }
    
    .insightiq-widget-input {
      flex: 1;
      border: 1px solid #d1d5db;
      border-radius: 20px;
      padding: 8px 16px;
      font-size: 14px;
      outline: none;
      resize: none;
      font-family: inherit;
    }
    
    .insightiq-widget-input:focus {
      border-color: ${config.primaryColor};
      box-shadow: 0 0 0 1px ${config.primaryColor};
    }
    
    .insightiq-widget-send {
      background-color: ${config.primaryColor};
      border: none;
      border-radius: 50%;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: white;
    }
    
    .insightiq-widget-send:disabled {
      background-color: #d1d5db;
      cursor: not-allowed;
    }
    
    .insightiq-widget-typing {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 12px 16px;
      background-color: white;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      border-bottom-left-radius: 4px;
      max-width: 70%;
    }
    
    .insightiq-widget-typing-dot {
      width: 6px;
      height: 6px;
      background-color: #9ca3af;
      border-radius: 50%;
      animation: insightiq-typing 1.4s infinite ease-in-out;
    }
    
    .insightiq-widget-typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .insightiq-widget-typing-dot:nth-child(2) { animation-delay: -0.16s; }
    
    @keyframes insightiq-typing {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }
    
    .insightiq-widget-sources {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    
    .insightiq-widget-source {
      background-color: rgba(0, 0, 0, 0.1);
      color: #6b7280;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
    }
    
    @media (max-width: 480px) {
      .insightiq-widget-chat {
        width: calc(100vw - 32px);
        height: calc(100vh - 100px);
        max-width: 350px;
        max-height: 500px;
      }
    }
  `;

  function getPositionStyles(position) {
    switch (position) {
      case 'bottom-left':
        return 'bottom: 20px; left: 20px;';
      case 'top-right':
        return 'top: 20px; right: 20px;';
      case 'top-left':
        return 'top: 20px; left: 20px;';
      default:
        return 'bottom: 20px; right: 20px;';
    }
  }

  // Create and inject styles
  const styleSheet = document.createElement('style');
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);

  // Create widget HTML
  function createWidget() {
    const container = document.createElement('div');
    container.className = 'insightiq-widget-container';
    container.innerHTML = `
      <button class="insightiq-widget-button" id="insightiq-widget-toggle">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h4l4 4 4-4h4c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
        </svg>
      </button>
      
      <div class="insightiq-widget-chat" id="insightiq-widget-chat">
        <div class="insightiq-widget-header">
          <div class="insightiq-widget-header-content">
            <div class="insightiq-widget-avatar">🤖</div>
            <div>
              <div style="font-weight: 600; font-size: 14px;">${config.botName}</div>
              <div style="font-size: 12px; opacity: 0.9;">Online</div>
            </div>
          </div>
          <button class="insightiq-widget-close" id="insightiq-widget-close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>
        
        <div class="insightiq-widget-messages" id="insightiq-widget-messages">
          <!-- Messages will be inserted here -->
        </div>
        
        <div class="insightiq-widget-input-container">
          <input 
            type="text" 
            class="insightiq-widget-input" 
            id="insightiq-widget-input"
            placeholder="Type your message..."
            maxlength="500"
          />
          <button class="insightiq-widget-send" id="insightiq-widget-send">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(container);
    return container;
  }

  // Message management
  function addMessage(role, content, sources = []) {
    const message = { role, content, sources, timestamp: new Date() };
    messages.push(message);
    renderMessage(message);
    scrollToBottom();
  }

  function renderMessage(message) {
    const messagesContainer = document.getElementById('insightiq-widget-messages');
    const messageEl = document.createElement('div');
    messageEl.className = `insightiq-widget-message ${message.role}`;
    
    const isUser = message.role === 'user';
    messageEl.innerHTML = `
      ${!isUser ? '<div class="insightiq-widget-message-avatar">🤖</div>' : ''}
      <div class="insightiq-widget-message-content">
        ${message.content}
        ${message.sources && message.sources.length > 0 ? `
          <div class="insightiq-widget-sources">
            ${message.sources.map((_, index) => `
              <span class="insightiq-widget-source">Source ${index + 1}</span>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
    
    messagesContainer.appendChild(messageEl);
  }

  function showTyping() {
    const messagesContainer = document.getElementById('insightiq-widget-messages');
    const typingEl = document.createElement('div');
    typingEl.className = 'insightiq-widget-message assistant';
    typingEl.id = 'insightiq-typing-indicator';
    typingEl.innerHTML = `
      <div class="insightiq-widget-message-avatar">🤖</div>
      <div class="insightiq-widget-typing">
        <div class="insightiq-widget-typing-dot"></div>
        <div class="insightiq-widget-typing-dot"></div>
        <div class="insightiq-widget-typing-dot"></div>
      </div>
    `;
    messagesContainer.appendChild(typingEl);
    scrollToBottom();
  }

  function hideTyping() {
    const typingEl = document.getElementById('insightiq-typing-indicator');
    if (typingEl) {
      typingEl.remove();
    }
  }

  function scrollToBottom() {
    const messagesContainer = document.getElementById('insightiq-widget-messages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // API communication
  async function sendMessage(content) {
    try {
      const response = await fetch(`${config.apiBase}/api/chat/${config.chatbotId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: content,
          sessionId: sessionId,
          conversationId: conversationId,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!conversationId) {
        conversationId = data.conversationId;
      }

      return data;
    } catch (error) {
      console.error('InsightIQ Widget: Failed to send message', error);
      return {
        response: "I apologize, but I'm experiencing technical difficulties. Please try again later or contact support.",
        sources: [],
      };
    }
  }

  // Event handlers
  function toggleWidget() {
    isOpen = !isOpen;
    const chatEl = document.getElementById('insightiq-widget-chat');
    const buttonEl = document.getElementById('insightiq-widget-toggle');
    
    if (isOpen) {
      chatEl.classList.add('open');
      buttonEl.style.display = 'none';
      
      // Add welcome message if this is the first time opening
      if (messages.length === 0) {
        addMessage('assistant', config.welcomeMessage);
      }
    } else {
      chatEl.classList.remove('open');
      buttonEl.style.display = 'flex';
    }
  }

  async function handleSendMessage() {
    const input = document.getElementById('insightiq-widget-input');
    const sendButton = document.getElementById('insightiq-widget-send');
    const content = input.value.trim();
    
    if (!content) return;

    // Add user message
    addMessage('user', content);
    input.value = '';
    
    // Disable input while processing
    input.disabled = true;
    sendButton.disabled = true;
    
    // Show typing indicator
    showTyping();
    
    try {
      // Send message to API
      const response = await sendMessage(content);
      
      // Hide typing and add response
      hideTyping();
      addMessage('assistant', response.response, response.sources);
    } catch (error) {
      hideTyping();
      addMessage('assistant', "I apologize, but I'm experiencing technical difficulties. Please try again later.");
    } finally {
      // Re-enable input
      input.disabled = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  // Initialize widget
  function init() {
    const widget = createWidget();
    
    // Event listeners
    document.getElementById('insightiq-widget-toggle').addEventListener('click', toggleWidget);
    document.getElementById('insightiq-widget-close').addEventListener('click', toggleWidget);
    
    const input = document.getElementById('insightiq-widget-input');
    const sendButton = document.getElementById('insightiq-widget-send');
    
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    });
    
    sendButton.addEventListener('click', handleSendMessage);
    
    // Focus input when chat opens
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.target.classList.contains('open')) {
          setTimeout(() => input.focus(), 100);
        }
      });
    });
    
    observer.observe(document.getElementById('insightiq-widget-chat'), {
      attributes: true,
      attributeFilter: ['class']
    });

    console.log('InsightIQ Widget initialized successfully');
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose API for external control
  window.InsightIQ = {
    open: () => {
      if (!isOpen) toggleWidget();
    },
    close: () => {
      if (isOpen) toggleWidget();
    },
    sendMessage: (message) => {
      if (!isOpen) toggleWidget();
      const input = document.getElementById('insightiq-widget-input');
      input.value = message;
      handleSendMessage();
    }
  };
})();
