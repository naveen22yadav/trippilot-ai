import { env } from '../config/env.js';
import { DESTINATIONS } from '../data/destinations.js';
import {
  buildBudgetRescueProposal,
  buildWeatherAdjustmentProposal,
  buildWhatIfProposal,
} from '../utils/itineraryEngine.js';
import { haversineKm } from '../utils/haversine.js';

/**
 * Modular LLM text generation helper.
 * Supports Gemini API (default), OpenAI-compatible endpoints, or gracefully returns null for deterministic fallback.
 */
async function callConfiguredLLM(systemPrompt, userPrompt) {
  if (env.aiProvider === 'gemini' && env.geminiApiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text: text.trim(), source: `gemini:${env.geminiModel}` };
      }
    } catch (err) {
      console.warn('[AI] Gemini call failed, using agentic demo engine:', err.message);
    }
  }

  if (env.aiProvider === 'openai' && env.openaiApiKey) {
    try {
      const endpoint = `${env.openaiBaseUrl.replace(/\/$/, '')}/chat/completions`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          model: env.openaiModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.6,
          max_tokens: 700,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return { text: text.trim(), source: `openai:${env.openaiModel}` };
      }
    } catch (err) {
      console.warn('[AI] OpenAI call failed, using agentic demo engine:', err.message);
    }
  }

  return null;
}

/**
 * Recommends destinations matching budget, available days, interests, and season.
 */
export async function recommendDestinations({ origin, budget, days, activities = [], season = 'Winter' }) {
  const numBudget = Math.max(3000, Number(budget) || 25000);
  const numDays = Math.max(1, Number(days) || 4);
  const dailyBudget = numBudget / numDays;

  const scored = DESTINATIONS.map((d) => {
    let score = 0;
    const matchedInterests = activities.filter((a) => d.interests.includes(a));
    score += matchedInterests.length * 18;
    if (d.seasons.includes(season)) score += 20;

    // Fit to budget
    const moderateTotal = d.avgDailyCost.Moderate * numDays;
    const budgetTotal = d.avgDailyCost.Budget * numDays;
    const estPerTraveller = dailyBudget >= d.avgDailyCost.Moderate ? moderateTotal : budgetTotal;
    const transportBuffer = d.country === 'India' ? 4200 : 22000;
    const estimatedExpense = Math.round(estPerTraveller + transportBuffer);
    const fitsBudget = estimatedExpense <= numBudget * 1.1;
    if (fitsBudget) score += 22;

    const daysDiff = Math.abs(d.idealDays - numDays);
    score += Math.max(0, 12 - daysDiff * 3);

    const recommendedStyle =
      numBudget >= d.avgDailyCost.Luxury * numDays + transportBuffer
        ? 'Luxury'
        : numBudget >= moderateTotal + transportBuffer
          ? 'Moderate'
          : 'Budget';

    return {
      slug: d.slug,
      name: d.name,
      state: d.state,
      country: d.country,
      tagline: d.tagline,
      description: d.description,
      heroImage: d.heroImage,
      estimatedExpenses: estimatedExpense,
      recommendedDuration: d.idealDays,
      recommendedStyle,
      fitsBudget,
      attractions: d.attractions.slice(0, 4).map((a) => a.title),
      bestMonths: d.bestMonths,
      matchScore: Math.min(99, Math.max(58, Math.round(score + 25))),
      whyItSuits: `Strong ${season.toLowerCase()} destination from ${origin || 'your city'} with ${
        matchedInterests.length > 0 ? matchedInterests.join(', ') : 'diverse culture & cuisine'
      } highlights${fitsBudget ? ` and comfortably near your ₹${numBudget.toLocaleString('en-IN')} budget.` : ' (tight budget — Budget style recommended).'}`,
      isEstimate: true,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  const top = scored.slice(0, 4);

  // Optional live LLM enrichment summary
  const llm = await callConfiguredLLM(
    'You are TripPilot AI, a concise expert travel agent. Write a single 2-sentence introduction explaining why the selected destinations fit the user criteria. Do not invent live flight prices.',
    `Origin: ${origin}, Budget: INR ${numBudget}, Days: ${numDays}, Season: ${season}, Activities: ${activities.join(', ')}. Top picks: ${top.map((t) => t.name).join(', ')}.`
  );

  return {
    recommendations: top,
    aiSummary:
      llm?.text ||
      `Based on your ₹${numBudget.toLocaleString('en-IN')} budget for ${numDays} days in ${season}, I ranked ${top.map((t) => t.name).join(', ')} highest for activity match, travel feasibility, and value.`,
    source: llm?.source || 'demo-rule-agent',
    isEstimate: true,
  };
}

/**
 * Agentic conversational travel assistant that inspects trip context, runs real planning tools,
 * and returns structured proposals for user approval before saving changes.
 */
export async function runTravelAssistant({ trip, message }) {
  const lower = String(message || '').toLowerCase();
  let proposal = null;
  let actions = [];
  let replyText = '';

  // Tool 1: Budget Rescue / Reduce budget
  if (
    lower.includes('reduce') ||
    lower.includes('budget') ||
    lower.includes('cheaper') ||
    lower.includes('save money') ||
    lower.includes('expensive') ||
    lower.includes('rescue')
  ) {
    const amountMatch = message.replace(/,/g, '').match(/(\d{4,6})/);
    const targetBudget = amountMatch ? Number(amountMatch[1]) : Math.round((trip.budget || 30000) * (lower.includes('reduce') ? 0.85 : 1));
    proposal = buildBudgetRescueProposal(trip, targetBudget);
    actions = ['Ran Budget Analysis Tool', 'Generated Budget Rescue Proposal'];
    replyText = `I audited your **${trip.destination}** expenses (currently **₹${(trip.expenses?.total || 0).toLocaleString('en-IN')}** vs. your **₹${(trip.budget || 0).toLocaleString('en-IN')}** cap). The biggest drivers are **${(trip.expenses?.expensiveCategories || ['Accommodation', 'Transportation']).join(' & ')}**.\n\nI prepared a **Budget Rescue Mode** plan below targeting **₹${proposal.proposedTotal.toLocaleString('en-IN')}** (saving **₹${Math.max(0, (trip.expenses?.total || 0) - proposal.proposedTotal).toLocaleString('en-IN')}**). Review the changes and click **Approve & Apply** to update your trip.`;
  }
  // Tool 2: Bad Weather / Rain
  else if (lower.includes('rain') || lower.includes('weather') || lower.includes('storm') || lower.includes('indoor')) {
    const dayMatch = lower.match(/day\s*(\d+)/);
    const dayNum = dayMatch ? Number(dayMatch[1]) : lower.includes('tomorrow') ? Math.min(2, trip.durationDays) : null;
    proposal = buildWeatherAdjustmentProposal(trip, dayNum);
    actions = ['Checked Forecast Alerts', 'Swapped Outdoor → Indoor Activities'];
    replyText = `I reviewed your schedule for weather risks and prepared **${proposal.title}**. ${proposal.summary}\n\nNothing has been changed yet — approve the proposal card below to apply these indoor swaps and recalculate your budget.`;
  }
  // Tool 3: Transport change (bus/train/flight/car)
  else if (
    (lower.includes('change') || lower.includes('switch') || lower.includes('instead') || lower.includes('by')) &&
    (lower.includes('train') || lower.includes('bus') || lower.includes('flight') || lower.includes('car'))
  ) {
    const targetTransport = lower.includes('train')
      ? 'Train'
      : lower.includes('bus')
        ? 'Bus'
        : lower.includes('flight')
          ? 'Flight'
          : 'Car';
    proposal = buildWhatIfProposal(trip, { transportPreference: targetTransport });
    actions = [`Simulated Transport → ${targetTransport}`, 'Recalculated INR Budget'];
    const diff = proposal.proposedTotal - proposal.currentTotal;
    replyText = `I simulated switching your intercity transport from **${trip.transportPreference}** to **${targetTransport}**. Your total estimated cost changes by **${diff >= 0 ? '+' : ''}₹${diff.toLocaleString('en-IN')}** (new estimate: **₹${proposal.proposedTotal.toLocaleString('en-IN')}**).\n\nApprove below to save this change.`;
  }
  // Tool 4: Add or remove days
  else if (
    lower.includes('add') && lower.includes('day') ||
    lower.includes('extend') ||
    lower.includes('shorten') ||
    lower.includes('remove') && lower.includes('day')
  ) {
    const isRemove = lower.includes('shorten') || lower.includes('remove');
    const numMatch = lower.match(/(\d+)\s*(?:more\s*)?day/);
    const delta = numMatch ? Number(numMatch[1]) : 1;
    const targetDays = isRemove ? Math.max(1, trip.durationDays - delta) : Math.min(14, trip.durationDays + delta);
    proposal = buildWhatIfProposal(trip, { days: targetDays });
    actions = [`Adjusted Duration: ${trip.durationDays} → ${targetDays} days`, 'Rebalanced Itinerary & Costs'];
    replyText = `I recalculated your trip for **${targetDays} days** (previously ${trip.durationDays} days). New estimated total: **₹${proposal.proposedTotal.toLocaleString('en-IN')}**.\n\nInspect the proposal below and approve to apply.`;
  }
  // Tool 5: Places near hotel
  else if (lower.includes('near') && (lower.includes('hotel') || lower.includes('stay'))) {
    const hotel = trip.hotel || { name: 'your hotel', lat: trip.coordinates?.lat, lng: trip.coordinates?.lng };
    const allActs = trip.itinerary.flatMap((d) => d.activities.map((a) => ({ ...a, day: d.day })));
    const sorted = allActs
      .map((a) => ({
        ...a,
        distKm: haversineKm(hotel.lat, hotel.lng, a.lat, a.lng),
      }))
      .sort((a, b) => a.distKm - b.distKm)
      .slice(0, 4);
    actions = ['Computed Haversine Proximity to Hotel'];
    replyText = `Based on coordinates around **${hotel.name}** (${hotel.area || trip.destination}), your closest planned spots are:\n\n${sorted
      .map((s) => `- **${s.title}** (Day ${s.day}, ${s.slot}) — ~**${s.distKm} km** away via ${s.transport}`)
      .join('\n')}\n\nTip: Group nearby spots together to minimize cab fare.`;
  }
  // Tool 6: Day-specific question ("What should I visit on day two?")
  else if (lower.includes('day')) {
    const wordToNum = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
    let dayNum = 1;
    const digitMatch = lower.match(/day\s*(\d+)/);
    if (digitMatch) {
      dayNum = Number(digitMatch[1]);
    } else {
      for (const [w, n] of Object.entries(wordToNum)) {
        if (lower.includes(`day ${w}`)) dayNum = n;
      }
    }
    const dayPlan = trip.itinerary.find((d) => d.day === dayNum) || trip.itinerary[0];
    if (dayPlan) {
      actions = [`Retrieved Day ${dayPlan.day} Schedule`];
      replyText = `Here is your **Day ${dayPlan.day} (${dayPlan.date})** plan — *${dayPlan.theme}*:\n\n${dayPlan.activities
        .map((a) => `- **${a.slot}: ${a.title}** (${a.durationHours}h, ₹${a.estimatedCost.toLocaleString('en-IN')}) — ${a.mealSuggestion}`)
        .join('\n')}\n\nWeather: ${dayPlan.weatherSummary?.condition || 'Pleasant'}, ${dayPlan.weatherSummary?.tempC ?? 24}°C (${dayPlan.weatherSummary?.rainChance ?? 15}% rain chance). Estimated activity spend: **₹${(dayPlan.dayEstimatedCost || 0).toLocaleString('en-IN')}**.`;
    }
  }

  // If no specialized tool matched, ask configured LLM or provide helpful contextual reply
  let source = 'demo-rule-agent';
  if (!replyText) {
    const contextSummary = `Trip: ${trip.title} from ${trip.origin} to ${trip.destination}, ${trip.durationDays} days, ${trip.travellers} travellers, Style: ${trip.travelStyle}, Transport: ${trip.transportPreference}, Budget: INR ${trip.budget}, Estimated Total: INR ${trip.expenses?.total}. Over budget: ${trip.expenses?.overBudget}.`;
    const llm = await callConfiguredLLM(
      'You are TripPilot AI, an intelligent action-oriented travel agent. Answer concisely using the provided trip context. Never claim prices are live bookings; label estimates clearly. Suggest one concrete action the user can ask next.',
      `${contextSummary}\n\nUser asks: ${message}`
    );
    if (llm) {
      replyText = llm.text;
      source = llm.source;
      actions = ['Answered via Live LLM with Trip Context'];
    } else {
      actions = ['Analyzed Live Trip Context'];
      replyText = `I'm managing your **${trip.durationDays}-day ${trip.destination}** trip (${trip.travellers} traveller${trip.travellers > 1 ? 's' : ''}, **₹${(trip.expenses?.total || 0).toLocaleString('en-IN')}** estimated vs. **₹${(trip.budget || 0).toLocaleString('en-IN')}** budget).\n\nTry asking me to take an action:\n- *"Can I reduce my budget?"* (launches Budget Rescue Mode)\n- *"What if it rains tomorrow?"* (prepares indoor swap proposal)\n- *"Switch transport from ${trip.transportPreference.toLowerCase()} to train"*\n- *"Add one more day to my trip"*\n- *"Suggest places near my hotel"*`;
    }
  }

  return {
    reply: replyText,
    source,
    actions,
    proposal,
  };
}
