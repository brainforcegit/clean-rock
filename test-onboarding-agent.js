const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  try {
    console.log('📱 Navigating to localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Take screenshot of landing page
    await page.screenshot({ path: 'screenshots/01-landing.png', fullPage: true });
    console.log('✅ Screenshot 1: Landing page');

    // Check if we're already logged in (dev bypass might be active)
    const isDashboard = await page.url().includes('/dashboard');

    if (!isDashboard) {
      console.log('🔐 Not logged in, checking for login...');

      // Look for login/signup buttons
      const signInButton = await page.locator('text=/sign in|login|get started/i').first();
      if (await signInButton.isVisible({ timeout: 3000 }).catch(() => false)) {
        await signInButton.click();
        await page.waitForTimeout(2000);
        await page.screenshot({ path: 'screenshots/02-login.png', fullPage: true });
        console.log('✅ Screenshot 2: Login page');
      }
    }

    // Wait for dashboard
    await page.waitForURL('**/dashboard**', { timeout: 10000 });
    console.log('✅ On dashboard');
    await page.waitForTimeout(3000); // Wait for agent auto-open

    // Take screenshot of dashboard with agent
    await page.screenshot({ path: 'screenshots/03-dashboard-with-agent.png', fullPage: true });
    console.log('✅ Screenshot 3: Dashboard (agent should appear)');

    // Check if agent button/overlay exists
    const agentButton = await page.locator('button:has-text("AI"), [class*="sparkle"], button:has(svg)').first();
    const agentOverlay = await page.locator('[class*="agent"], [class*="onboarding"]').first();

    const hasAgentButton = await agentButton.isVisible({ timeout: 2000 }).catch(() => false);
    const hasAgentOverlay = await agentOverlay.isVisible({ timeout: 2000 }).catch(() => false);

    console.log(`🤖 Agent button visible: ${hasAgentButton}`);
    console.log(`🤖 Agent overlay visible: ${hasAgentOverlay}`);

    if (hasAgentButton && !hasAgentOverlay) {
      console.log('🖱️ Clicking agent button...');
      await agentButton.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/04-agent-opened.png', fullPage: true });
      console.log('✅ Screenshot 4: Agent opened');
    }

    // Try to find the agent chat interface
    const chatTextarea = await page.locator('textarea[placeholder*="Ask"]').first();
    if (await chatTextarea.isVisible({ timeout: 2000 }).catch(() => false)) {
      console.log('💬 Found agent chat interface!');

      // Take close-up screenshot of agent
      const agentCard = await page.locator('div[class*="Card"]:has(textarea)').first();
      if (await agentCard.isVisible().catch(() => false)) {
        await agentCard.screenshot({ path: 'screenshots/05-agent-closeup.png' });
        console.log('✅ Screenshot 5: Agent closeup');
      }

      // Try clicking a suggested prompt
      const suggestedPrompt = await page.locator('button:has-text("brand tracking")').first();
      if (await suggestedPrompt.isVisible({ timeout: 2000 }).catch(() => false)) {
        console.log('🖱️ Clicking suggested prompt...');
        await suggestedPrompt.click();
        await page.waitForTimeout(3000); // Wait for AI response

        await page.screenshot({ path: 'screenshots/06-agent-conversation.png', fullPage: true });
        console.log('✅ Screenshot 6: Agent conversation');

        // Take another closeup after response
        if (await agentCard.isVisible().catch(() => false)) {
          await agentCard.screenshot({ path: 'screenshots/07-agent-with-response.png' });
          console.log('✅ Screenshot 7: Agent with AI response');
        }
      }

      // Try typing a custom message
      console.log('⌨️ Typing custom message...');
      await chatTextarea.fill('What plan should I get?');
      await page.waitForTimeout(500);

      const sendButton = await page.locator('button:has(svg):near(textarea)').first();
      if (await sendButton.isVisible().catch(() => false)) {
        await sendButton.click();
        await page.waitForTimeout(4000); // Wait for AI response

        await page.screenshot({ path: 'screenshots/08-custom-message.png', fullPage: true });
        console.log('✅ Screenshot 8: Custom message response');
      }
    } else {
      console.log('⚠️ Could not find agent chat interface');

      // Debug: log all visible elements
      const allElements = await page.locator('*').all();
      console.log(`📊 Total elements on page: ${allElements.length}`);
    }

    // Final full page screenshot
    await page.screenshot({ path: 'screenshots/09-final.png', fullPage: true });
    console.log('✅ Screenshot 9: Final state');

    console.log('\n🎉 Test complete! Check the screenshots/ folder');
    console.log('\n📝 Summary:');
    console.log(`   - Agent button found: ${hasAgentButton}`);
    console.log(`   - Agent overlay found: ${hasAgentOverlay}`);
    console.log(`   - Screenshots saved to: screenshots/`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    await page.screenshot({ path: 'screenshots/error.png', fullPage: true });
  } finally {
    await page.waitForTimeout(5000); // Keep browser open for 5 seconds
    await browser.close();
  }
})();
