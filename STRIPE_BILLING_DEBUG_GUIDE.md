# Stripe Billing Debugging Guide - llm-tracker

## 🎯 What Got Built (Plain English)

We replaced the Django backend billing system with a Convex-native solution. Here's what it does:

### The System Components

1. **Event Tracker** (`stripeEvents` table)
   - Records every webhook Stripe sends us
   - Prevents the same event from being processed twice (idempotency)
   - Marks events as "received", "processed", or "error"
   - Stores error messages when things fail

2. **Credit Ledger** (`creditLedger` table)
   - Like a bank statement for credits
   - Records every credit transaction: when added, how many, why
   - Immutable audit trail - never delete entries!
   - Helps debug "where did my credits go?" issues

3. **User Record** (with Stripe debugging fields)
   - `stripeCustomerId` - Links to Stripe customer (for debugging)
   - `stripeSubscriptionId` - Links to Stripe subscription (for debugging)
   - `stripeCurrentPeriodStart` / `End` - Billing period window
   - `lastCreditDripAt` - When yearly plan last got monthly credits

### How Credit Allocation Works

**New Subscription:**
- User subscribes → Give them monthly credits
- Bank any existing unused credits (they never expire!)
- Record in ledger with reason "subscription_activation"

**Plan Upgrade/Downgrade:**
- Bank ALL unused credits from old plan
- Give fresh monthly credits for new plan
- Reset consumed to 0
- Record in ledger with reason "plan_change"

**Monthly Renewal:**
- Reset available credits to plan amount
- Reset consumed credits to 0 (fresh start!)
- Record in ledger with reason "invoice_paid"

**Yearly Plans (Monthly Drip):**
- Give monthly credits, NOT full year upfront
- Every month → Add monthly amount
- Record in ledger with reason "drip"
- Consumed credits accumulate (don't reset monthly)

**Cancellation:**
- Mark status as "cancelled"
- Keep existing credits (user keeps what they have!)
- No ledger entry

---

## 🔍 Debugging Queries

### Check for Failed Webhooks
```bash
npx convex run stripeBillingDb:listFailedEvents '{"limit":10}'
```

Returns events that failed to process with error messages.

### Check User's Billing State
```bash
# Find user
npx convex run users:findByEmail '{"email":"customer@example.com"}'

# Check their credit history
npx convex run stripeBillingDb:listLedgerForUser '{"userId":"<user_id>","limit":20}'
```

### Verify Credits Match Stripe
```bash
# Get Stripe subscription
stripe subscriptions retrieve sub_xxx

# Compare with Convex user record
npx convex run users:findByEmail '{"email":"customer@example.com"}'
```

---

## 🔧 Common Debugging Scenarios

### Scenario 1: User reports wrong credit balance

**Investigation Steps:**
1. Get user record: `npx convex run users:findByEmail '{"email":"user@example.com"}'`
2. Check ledger: `npx convex run stripeBillingDb:listLedgerForUser '{"userId":"xxx"}'`
3. Look for failed events: `npx convex run stripeBillingDb:listFailedEvents`
4. Compare with Stripe: Use `stripeSubscriptionId` to check Stripe dashboard

**Common Causes:**
- Webhook failed → Check failed events
- Credits not reset on renewal → Check for `invoice.paid` event
- Manual intervention needed → Check ledger notes

### Scenario 2: Subscription created but no credits

**Check:**
```bash
# Find the subscription.created event
npx convex run stripeBillingDb:findStripeEventById '{"eventId":"evt_xxx"}'

# Look for corresponding ledger entry
npx convex run stripeBillingDb:listLedgerForUser '{"userId":"xxx"}'
```

**If event status is "error":**
- Read error message in event record
- Fix bug in code
- Manually allocate credits if needed

### Scenario 3: Duplicate credit allocation

**This shouldn't happen!** Idempotency prevents this.

**To verify:**
```bash
# Check if event was processed twice
npx convex run stripeBillingDb:findStripeEventById '{"eventId":"evt_xxx"}'

# Check ledger for duplicate entries
npx convex run stripeBillingDb:listLedgerForUser '{"userId":"xxx"}'
```

---

## 📊 User Record Fields (Debugging)

When you run `findByEmail`, you'll see:

```javascript
{
  "email": "customer@example.com",
  "subscriptionTier": "Starter",  // Plan name
  "subscriptionInterval": "annual",  // monthly or annual
  "subscriptionStatus": "active",  // active, cancelled, expired
  "currentCycleCreditsAvailable": 700,  // Credits remaining
  "currentCycleCreditsConsumed": 0,  // Credits used this cycle

  // Debugging fields (match with Stripe):
  "stripeCustomerId": "cus_xxx",  // Lookup customer in Stripe
  "stripeSubscriptionId": "sub_xxx",  // Lookup subscription in Stripe
  "stripeCurrentPeriodStart": 1761658000000,  // Billing period start
  "stripeCurrentPeriodEnd": 1764336000000,  // Billing period end
  "lastCreditDripAt": 1761658000000  // Last monthly drip (annual plans only)
}
```

**How to use these fields:**
1. Copy `stripeCustomerId` → Search in Stripe dashboard
2. Copy `stripeSubscriptionId` → View subscription details in Stripe
3. Compare period dates → Verify billing cycle matches
4. Check `lastCreditDripAt` → Ensure monthly drip happened (annual plans)

---

## 🚨 Error Recovery

### If Webhook Failed

**Option 1: Wait for Stripe Auto-Retry (Recommended)**
- Stripe retries failed webhooks automatically
- First retry: 1 hour later
- Continues for 3 days
- Fix the bug, deploy, and wait

**Option 2: Manually Resend Event**
```bash
stripe events resend evt_xxx
```

**Option 3: Manual Credit Allocation (Last Resort)**
```bash
# Update user manually
npx convex run users:updateUserSubscription '{
  "djangoUserId": "user-id",
  "subscriptionTier": "Starter",
  "subscriptionInterval": "monthly",
  "currentCycleCreditsAvailable": 700,
  "currentCycleCreditsConsumed": 0
}'

# Add ledger entry for audit trail
npx convex run stripeBillingDb:insertStripeBillingLedger '{
  "userId": "convex-user-id",
  "amount": 700,
  "transactionType": "subscription_renewal",
  "operation": "manual_fix",
  "description": "Manual credit allocation for failed webhook evt_xxx",
  "balanceAfter": 700,
  "metadata": "{\"note\":\"Recovered from failed webhook\"}"
}'
```

---

## 📋 Credit Amounts by Plan

| Plan | Monthly Credits | Yearly Credits (Total) | Monthly Drip (Yearly) |
|------|----------------|----------------------|---------------------|
| Starter | 700 | 8,400 | 700/month |
| Growth | 5,500 | 66,000 | 5,500/month |
| Scale | 30,000 | 360,000 | 30,000/month |
| Enterprise | 150,000 | 1,800,000 | 150,000/month |

**One-Time Packs:**
- Mini: 1,000 credits
- Growth: 5,000 credits
- Agency: 15,000 credits
- Enterprise: 80,000 credits

---

## 🔐 Idempotency Protection

**How it works:**
```typescript
// Before processing ANY webhook:
const existing = await findStripeEventById(event.id);
if (existing) {
  return { received: true, duplicate: true };
}
```

**What this means:**
- ✅ Safe to retry/resend events
- ✅ No duplicate charges
- ✅ No race conditions
- ⚠️ Failed events can't auto-retry (need manual cleanup)

---

## 🎯 Quick Reference

| Issue | Command | What to Look For |
|-------|---------|-----------------|
| Missing credits | `listLedgerForUser` | Missing ledger entry for subscription event |
| Failed webhook | `listFailedEvents` | Error message in event record |
| Wrong tier | `findByEmail` | Compare `subscriptionTier` with Stripe |
| Billing period wrong | `findByEmail` | Check `stripeCurrentPeriodStart/End` |
| Annual plan not dripping | `findByEmail` | Check `lastCreditDripAt` (should update monthly) |

---

## ✅ Same Debugging Mechanism as Garen

**Yes! We have the same debugging capabilities:**

1. ✅ `stripeCustomerId` in user record (for Stripe dashboard lookup)
2. ✅ `stripeSubscriptionId` in user record (for subscription lookup)
3. ✅ `stripeCurrentPeriodStart/End` (billing window tracking)
4. ✅ `lastCreditDripAt` (annual plan monthly drip tracking)
5. ✅ Failed event tracking (`stripeEvents` table with error messages)
6. ✅ Complete audit trail (`creditLedger` table)
7. ✅ Idempotency protection (prevent duplicate processing)

**Difference from Garen:**
- We reuse existing `creditLedger` table (simpler)
- Garen has separate `billingDb.ts`, we have `stripeBillingDb.ts`
- Otherwise identical debugging experience!

---

## 🔄 Testing with Stripe CLI

```bash
# Forward webhooks to your deployment
stripe listen --forward-to https://brave-chinchilla-40.convex.site/stripe/webhook

# Trigger test events with custom email
stripe trigger customer.subscription.created --override customer:email=hello@indexsy.com

# Check if processed
npx convex run users:findByEmail '{"email":"hello@indexsy.com"}'
```

---

## 💡 Pro Tips

1. **Always check stripeEvents first** - Tells you if event was processed
2. **Use stripeSubscriptionId** - Quick lookup in Stripe dashboard
3. **Compare timestamps** - Verify billing periods match
4. **Check ledger for gaps** - Missing entries = failed webhooks
5. **Never delete ledger entries** - Immutable audit log!
