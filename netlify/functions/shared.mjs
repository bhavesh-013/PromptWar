function getAllowedOriginHeader(request) {
  const configured = [];
  if (process.env.FRONTEND_URL) {
    configured.push(process.env.FRONTEND_URL);
  }
  if (process.env.ALLOWED_ORIGINS) {
    configured.push(...process.env.ALLOWED_ORIGINS.split(','));
  }

  const allowedSet = new Set(
    configured.map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)
  );

  if (allowedSet.size === 0) {
    return '*';
  }

  const requestOrigin = request.headers.get('origin')?.trim().replace(/\/+$/, '');
  if (requestOrigin && allowedSet.has(requestOrigin)) {
    return requestOrigin;
  }

  return Array.from(allowedSet)[0];
}

export function buildCorsHeaders(request, allowedMethod = 'POST') {
  return {
    'Access-Control-Allow-Origin': getAllowedOriginHeader(request),
    'Access-Control-Allow-Methods': `${allowedMethod}, OPTIONS`,
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

export function jsonResponse(status, body, request, allowedMethod = 'POST', extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(request, allowedMethod),
      ...extraHeaders,
    },
  });
}

export async function handleNetlifyRequest(request, { allowedMethod, handler }) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(request, allowedMethod),
    });
  }

  if (request.method !== allowedMethod) {
    return jsonResponse(
      405,
      {
        ok: false,
        code: 'METHOD_NOT_ALLOWED',
        error: `Method ${request.method} is not allowed. Use ${allowedMethod}.`,
      },
      request,
      allowedMethod,
      { Allow: `${allowedMethod}, OPTIONS` }
    );
  }

  let payload = {};
  if (allowedMethod === 'POST') {
    const rawBody = await request.text();
    if (rawBody.trim()) {
      try {
        payload = JSON.parse(rawBody);
      } catch {
        return jsonResponse(
          400,
          {
            ok: false,
            code: 'INVALID_REQUEST_JSON',
            error: 'Invalid JSON request body.',
          },
          request,
          allowedMethod
        );
      }
    }
  }

  try {
    const result = await handler(payload);
    return jsonResponse(result.status, result.body, request, allowedMethod);
  } catch (err) {
    return jsonResponse(
      500,
      {
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error: err instanceof Error && err.message ? err.message : 'Internal server error.',
      },
      request,
      allowedMethod
    );
  }
}
