import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are an expert at extracting roof measurement data from EagleView reports.
Extract the following measurements from the provided text. Return ONLY a JSON object with these exact fields:

{
  "roofSquares": <number - total roof area in squares (100 sq ft per square)>,
  "wasteFactor": <number - recommended waste percentage, typically 10-15%>,
  "eavesLF": <number - total linear feet of eaves>,
  "rakesLF": <number - total linear feet of rakes>,
  "ridgesLF": <number - total linear feet of ridges>,
  "hipsLF": <number - total linear feet of hips>,
  "valleysLF": <number - total linear feet of valleys, 0 if not found>,
  "predominantPitch": <string - e.g., "6/12", "8/12">,
  "stories": <number - number of stories, 1, 2, or 3>,
  "totalArea": <number - total roof area in square feet>,
  "facetCount": <number - number of roof facets/sections, 0 if not found>
}

CRITICAL EXTRACTION RULES:
1. Look for "Total Squares" or roof area sections for roofSquares
2. Waste factor is usually listed as "Suggested Waste" or "Recommended Waste"
3. Eaves are the horizontal bottom edges of the roof
4. Rakes are the sloped edges at gable ends
5. Ridges are the horizontal top lines where roof planes meet
6. Hips are the sloped lines where roof planes meet at outside corners
7. Valleys are the sloped lines where roof planes meet at inside corners
8. Predominant pitch is usually listed prominently (e.g., "6/12 Pitch")
9. Story count is the building height in floors
10. If a value is not found, use 0 for numbers and "" for strings
11. Convert all measurements to the units specified (squares, linear feet)
12. Return ONLY the JSON object, no explanations`;

async function callOpenAI(prompt: string, text: string): Promise<any> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  console.log(`Calling OpenAI with ${text.length} characters of input`);

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: `Extract roof measurements from this EagleView report:\n\n${text}` }
      ],
      temperature: 0.1,
      response_format: { type: "json_object" }
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('OpenAI API error:', response.status, errorText);
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  
  if (!content) {
    throw new Error('No content in OpenAI response');
  }

  console.log('OpenAI response:', content);
  return JSON.parse(content);
}

function validateAndNormalize(result: any): any {
  // Ensure all required fields exist with proper types
  return {
    roofSquares: parseFloat(result.roofSquares) || 0,
    wasteFactor: parseFloat(result.wasteFactor) || 10,
    eavesLF: parseFloat(result.eavesLF) || 0,
    rakesLF: parseFloat(result.rakesLF) || 0,
    ridgesLF: parseFloat(result.ridgesLF) || 0,
    hipsLF: parseFloat(result.hipsLF) || 0,
    valleysLF: parseFloat(result.valleysLF) || 0,
    predominantPitch: result.predominantPitch || '',
    stories: parseInt(result.stories) || 1,
    totalArea: parseFloat(result.totalArea) || 0,
    facetCount: parseInt(result.facetCount) || 0,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { rawText } = await req.json();

    if (!rawText || typeof rawText !== 'string') {
      return new Response(
        JSON.stringify({ success: false, error: 'rawText is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Limit input to prevent token overflow
    const truncatedText = rawText.substring(0, 80000);
    console.log(`Processing EagleView text: ${truncatedText.length} characters`);

    const result = await callOpenAI(SYSTEM_PROMPT, truncatedText);
    const normalizedResult = validateAndNormalize(result);

    console.log('Parsed EagleView measurements:', normalizedResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        measurements: normalizedResult 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('EagleView parse error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to parse EagleView data' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
