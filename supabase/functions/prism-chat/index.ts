import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PDF_TEXT_LIMIT = 40000; // Cap extracted PDF text to avoid blowing context

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, mode, carrierId, carrierName, sessionId, state } = await req.json();
    
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not configured');
    }
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Supabase credentials not configured');
    }

    // Create admin client to fetch prompts
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch prompts from database
    const modeKey = `MODE_${mode.toUpperCase()}`;
    
    console.log('Fetching prompts for mode:', modeKey, 'carrier:', carrierId);

    // Fetch BASE_SYSTEM prompt
    const { data: basePromptData, error: baseError } = await supabaseAdmin
      .from('kronos_base_prompts')
      .select('prompt_text')
      .eq('key', 'BASE_SYSTEM')
      .single();

    if (baseError) {
      console.error('Error fetching BASE_SYSTEM prompt:', baseError);
    }

    // Fetch MODE prompt
    const { data: modePromptData, error: modeError } = await supabaseAdmin
      .from('kronos_base_prompts')
      .select('prompt_text')
      .eq('key', modeKey)
      .single();

    if (modeError) {
      console.error('Error fetching mode prompt:', modeError);
    }

    // Fetch carrier-specific module with state awareness
    // Strategy: 1) state-specific carrier key (e.g. STATE_FARM_FL), 2) original carrierId + state, 3) original carrierId (any state), 4) GENERIC
    const selectedState = state || 'TX';
    
    // Build a state-suffixed carrier key (e.g. state-farm + FL -> STATE_FARM_FL)
    const stateCarrierKey = `${carrierId.replace(/-/g, '_').toUpperCase()}_${selectedState}`;
    const modeKey_carrier = `MODE_${mode.toUpperCase().replace('MODE_', '')}`;
    
    console.log('Looking for carrier prompt:', stateCarrierKey, 'or', carrierId, 'state:', selectedState);

    let carrierModuleData = null;

    // 1) Try state-specific carrier key (batch-inserted format like STATE_FARM_FL)
    const { data: stateKeyData } = await supabaseAdmin
      .from('kronos_prompt_modules')
      .select('prompt_text')
      .eq('carrier', stateCarrierKey)
      .eq('state', selectedState)
      .eq('is_active', true)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    if (stateKeyData) {
      carrierModuleData = stateKeyData;
      console.log('Using state-specific carrier prompt:', stateCarrierKey);
    }

    // 2) Try original carrierId with matching state
    if (!carrierModuleData) {
      const { data: carrierStateData } = await supabaseAdmin
        .from('kronos_prompt_modules')
        .select('prompt_text')
        .eq('carrier', carrierId)
        .eq('mode', mode)
        .eq('state', selectedState)
        .eq('is_active', true)
        .order('version', { ascending: false })
        .limit(1)
        .single();
      
      if (carrierStateData) {
        carrierModuleData = carrierStateData;
        console.log('Using carrier+state prompt:', carrierId, selectedState);
      }
    }

    // 3) Try original carrierId without state filter (legacy TX prompts)
    if (!carrierModuleData) {
      const { data: carrierData } = await supabaseAdmin
        .from('kronos_prompt_modules')
        .select('prompt_text')
        .eq('carrier', carrierId)
        .eq('mode', mode)
        .eq('is_active', true)
        .order('version', { ascending: false })
        .limit(1)
        .single();
      
      if (carrierData) {
        carrierModuleData = carrierData;
        console.log('Using carrier prompt (any state):', carrierId);
      }
    }

    // 4) Fallback to GENERIC
    if (!carrierModuleData) {
      console.log('No carrier-specific module found, using GENERIC fallback');
      const { data: genericData } = await supabaseAdmin
        .from('kronos_prompt_modules')
        .select('prompt_text')
        .eq('carrier', 'GENERIC')
        .eq('mode', mode)
        .eq('is_active', true)
        .order('version', { ascending: false })
        .limit(1)
        .single();
      
      carrierModuleData = genericData;
    }

    // Fetch UPPA_SIU_MODULE (applies to all sessions)
    const { data: uppaModuleData } = await supabaseAdmin
      .from('kronos_prompt_modules')
      .select('prompt_text')
      .eq('carrier', 'ALL')
      .eq('mode', 'UPPA_SIU_MODULE')
      .eq('is_active', true)
      .order('version', { ascending: false })
      .limit(1)
      .single();

    console.log('UPPA/SIU compliance module loaded:', !!uppaModuleData);

    // Compose system prompt
    const basePart = basePromptData?.prompt_text || 'You are Kratos GPT, an AI assistant for insurance claims built by Prism Intelligence.';
    const modePart = modePromptData?.prompt_text || '';
    const carrierPart = carrierModuleData?.prompt_text || '';
    const uppaPart = uppaModuleData?.prompt_text || '';

    let systemPrompt = [basePart, modePart, carrierPart, uppaPart]
      .filter(Boolean)
      .join('\n\n');

    // Replace carrier name tokens
    systemPrompt = systemPrompt.replace(/{CARRIER_NAME}/g, carrierName || 'the insurance carrier');

    console.log('Composed system prompt length:', systemPrompt.length);

    // Build messages array for the API
    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((msg: any) => {
        // Handle attachments (for coverage mode with images)
        if (msg.attachments && msg.attachments.length > 0 && mode === 'coverage') {
          const content: any[] = [];
          
          // Add text content if present
          if (msg.content) {
            content.push({ type: 'text', text: msg.content });
          }
          
          // Add image attachments
          for (const attachment of msg.attachments) {
            if (attachment.type === 'image' && attachment.base64) {
              content.push({
                type: 'image_url',
                image_url: { url: attachment.base64 }
              });
            }
          }
          
          // For PDFs with extracted text, include the text
          for (const attachment of msg.attachments) {
            if (attachment.type === 'pdf' && attachment.extractedText) {
              const truncatedText = attachment.extractedText.slice(0, PDF_TEXT_LIMIT);
              content.push({
                type: 'text',
                text: `\n[PDF EXTRACT - ${attachment.name}]\n${truncatedText}${attachment.extractedText.length > PDF_TEXT_LIMIT ? '\n[...truncated]' : ''}`
              });
            }
          }
          
          return { role: msg.role, content };
        }
        
        // For non-coverage mode or messages without attachments
        let textContent = msg.content || '';
        
        if (msg.attachments && msg.attachments.length > 0) {
          // Append PDF extracted text for non-coverage modes
          for (const attachment of msg.attachments) {
            if (attachment.type === 'pdf' && attachment.extractedText) {
              const truncatedText = attachment.extractedText.slice(0, PDF_TEXT_LIMIT);
              textContent += `\n\n[PDF EXTRACT - ${attachment.name}]\n${truncatedText}${attachment.extractedText.length > PDF_TEXT_LIMIT ? '\n[...truncated]' : ''}`;
            } else if (attachment.type === 'pdf') {
              textContent += `\n\n[Attached PDF: ${attachment.name}]`;
            }
          }
          
          // Mention image attachments
          const imageAttachments = msg.attachments.filter((a: any) => a.type === 'image');
          if (imageAttachments.length > 0) {
            textContent += `\n\n[Attached images: ${imageAttachments.map((a: any) => a.name).join(', ')}]`;
          }
        }
        
        return { role: msg.role, content: textContent };
      })
    ];

    console.log('Calling OpenAI with mode:', mode, 'carrier:', carrierName, 'session:', sessionId);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: apiMessages,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 401) {
        return new Response(JSON.stringify({ error: 'Invalid API key. Please check your OpenAI API key configuration.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      throw new Error(`OpenAI error: ${response.status}`);
    }

    const data = await response.json();
    const assistantResponse = data.choices?.[0]?.message?.content;

    if (!assistantResponse) {
      throw new Error('No response from AI');
    }

    console.log('Prism response generated successfully via OpenAI');

    // Detect and log compliance warnings
    const detectedWarnings: string[] = [];
    if (assistantResponse.includes('[UPPA RISK DETECTED]')) detectedWarnings.push('UPPA');
    if (assistantResponse.includes('[SIU RISK DETECTED]')) detectedWarnings.push('SIU');

    if (detectedWarnings.length > 0 && sessionId) {
      // Get user_id from the session
      const { data: sessionData } = await supabaseAdmin
        .from('kronos_sessions')
        .select('user_id')
        .eq('id', sessionId)
        .single();

      if (sessionData) {
        const lastUserMsg = messages[messages.length - 1];
        const triggerContent = lastUserMsg?.content?.slice(0, 500) || '';

        const auditRows = detectedWarnings.map((wt) => ({
          session_id: sessionId,
          user_id: sessionData.user_id,
          warning_type: wt,
          trigger_content: triggerContent,
          carrier: carrierId,
          mode,
        }));

        const { error: auditError } = await supabaseAdmin
          .from('compliance_audit_log')
          .insert(auditRows);

        if (auditError) {
          console.error('Failed to log compliance warning:', auditError);
        } else {
          console.log('Compliance warnings logged:', detectedWarnings.join(', '));
        }

        // Send email notifications to admin users
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (RESEND_API_KEY) {
          try {
            // Get admin user emails
            const { data: adminRoles } = await supabaseAdmin
              .from('user_roles')
              .select('user_id')
              .eq('role', 'admin');

            if (adminRoles && adminRoles.length > 0) {
              const adminUserIds = adminRoles.map(r => r.user_id);
              const { data: adminProfiles } = await supabaseAdmin
                .from('profiles')
                .select('email, first_name')
                .in('id', adminUserIds);

              // Get triggering user's profile
              const { data: userProfile } = await supabaseAdmin
                .from('profiles')
                .select('email, first_name, last_name')
                .eq('id', sessionData.user_id)
                .single();

              const userName = userProfile
                ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim() || userProfile.email
                : 'Unknown user';

              const warningLabels = detectedWarnings.map(w =>
                w === 'UPPA' ? '⚠️ UPPA Risk' : '🔴 SIU Risk'
              ).join(', ');

              const adminEmails = (adminProfiles || []).map(p => p.email).filter(Boolean);

              if (adminEmails.length > 0) {
                const emailHtml = `
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
                    <div style="background: #0A1628; border-radius: 12px; padding: 32px; color: #ffffff;">
                      <h1 style="margin: 0 0 8px; font-size: 22px; color: #ffffff;">
                        🛡️ Compliance Alert — Arcane
                      </h1>
                      <p style="color: #a0aec0; margin: 0 0 24px; font-size: 14px;">
                        A compliance warning was triggered in Prism
                      </p>
                      
                      <div style="background: ${detectedWarnings.includes('SIU') ? '#2d1f1f' : '#2d2a1f'}; border: 1px solid ${detectedWarnings.includes('SIU') ? '#e53e3e44' : '#ecc94b44'}; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                        <p style="margin: 0; font-size: 18px; font-weight: 700; color: ${detectedWarnings.includes('SIU') ? '#fc8181' : '#f6e05e'};">
                          ${warningLabels}
                        </p>
                      </div>

                      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                        <tr>
                          <td style="padding: 8px 0; color: #a0aec0; width: 120px;">User</td>
                          <td style="padding: 8px 0; color: #ffffff; font-weight: 600;">${userName}</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #a0aec0;">Carrier</td>
                          <td style="padding: 8px 0; color: #ffffff;">${carrierName || carrierId}</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #a0aec0;">Mode</td>
                          <td style="padding: 8px 0; color: #ffffff; text-transform: capitalize;">${mode}</td>
                        </tr>
                        <tr>
                          <td style="padding: 8px 0; color: #a0aec0; vertical-align: top;">Trigger</td>
                          <td style="padding: 8px 0; color: #cbd5e0; font-size: 13px;">${triggerContent.slice(0, 200)}${triggerContent.length > 200 ? '...' : ''}</td>
                        </tr>
                      </table>

                      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #2d3748;">
                        <p style="color: #718096; font-size: 12px; margin: 0;">
                          Review the full details in Settings → Compliance Audit Log
                        </p>
                      </div>
                    </div>
                  </div>
                `;

                await fetch('https://api.resend.com/emails', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${RESEND_API_KEY}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    from: 'Arcane Compliance <onboarding@resend.dev>',
                    to: adminEmails,
                    subject: `🛡️ Compliance Alert: ${warningLabels} — ${userName}`,
                    html: emailHtml,
                  }),
                });

                console.log('Compliance alert emails sent to:', adminEmails.join(', '));
              }
            }
          } catch (emailError) {
            console.error('Failed to send compliance alert email:', emailError);
            // Don't throw — email failure shouldn't block the chat response
          }
        }
      }
    }

    return new Response(JSON.stringify({ response: assistantResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Prism error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'An unexpected error occurred' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
