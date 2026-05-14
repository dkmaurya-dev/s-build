import { NextRequest, NextResponse } from 'next/server';

/**
 * Handles POST requests from Canvas.dev iframe applications
 * Processes the payload sent from Canvas.dev and stores it in localStorage
 * Redirects the user to the main application after processing
 */
export async function POST(req: NextRequest) {
  try {
    // Parse the request body - supports multiple content types (JSON, form data, URL encoded)
    let body;
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      body = await req.json();
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await req.formData();
      body = Object.fromEntries(formData);
    } else {
      // Fallback to text and attempt to parse as either JSON or URL parameters
      const text = await req.text();
      try {
        body = JSON.parse(text);
      } catch {
        // If JSON parsing fails, try to parse as URL parameters
        const params = new URLSearchParams(text);
        body = Object.fromEntries(params);
      }
    }

    // Return HTML with a script that stores data in localStorage and redirects
    const html = `
    <html>
      <head><title>Redirecting...</title></head>
      <body>
        <script>
          // Store the Canvas.dev data in localStorage
          localStorage.setItem('canvas_data', '${JSON.stringify(body).replace(/'/g, "\\'")}');
          console.log('Canvas data stored in localStorage:', ${JSON.stringify(body)});
          // Redirect to the main application
          window.location.href = "https://answerous.contactous.com:9001/";
        </script>
      </body>
    </html>
    `;

    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        // "X-Frame-Options": "SAMEORIGIN" - Commented out to allow embedding in Canvas.dev iframe
      },
    });
  } catch (error) {
    console.error('Error processing Canvas request:', error);
    return NextResponse.json({ success: false, message: 'Failed to process request' }, { status: 400 });
  }
}
