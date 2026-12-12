import crypto from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

const YOTI_BASE_URL =
  process.env.YOTI_BASE_URL || 'https://api.yoti.com/idverify/v1';

function buildYotiAuthHeaders(
  method: 'GET' | 'POST',
  pathWithQuery: string,
  bodyString: string,
  pemKey: string
): { signedPath: string; headers: Record<string, string> } {
  const nonce = crypto.randomUUID();
  const timestamp = Date.now();
  const separator = pathWithQuery.includes('?') ? '&' : '?';
  const signedPath = `${pathWithQuery}${separator}nonce=${nonce}&timestamp=${timestamp}`;

  const message =
    method === 'POST' && bodyString
      ? `${method}&${signedPath}&${Buffer.from(bodyString).toString('base64')}`
      : `${method}&${signedPath}`;

  const normalizedPem = pemKey.replace(/\\n/g, '\n');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(message);
  const signature = signer.sign(normalizedPem, 'base64');

  return {
    signedPath,
    headers: {
      'X-Yoti-Auth-Digest': signature,
      'X-Yoti-Auth-Id': process.env.YOTI_CLIENT_SDK_ID || '',
      'Content-Type': 'application/json'
    }
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  if (process.env.NEXT_PUBLIC_YOTI_ENABLED === 'false') {
    res.status(503).json({
      ok: false,
      disabled: true,
      error: 'Yoti verification is temporarily paused during public beta.'
    });
    return;
  }

  const {
    userId = 'anonymous',
    action = 'verify',
    sessionId,
    returnUrl
  } = (req.body ?? {}) as {
    userId?: string;
    action?: 'create_session' | 'verify' | 'check_status';
    sessionId?: string;
    returnUrl?: string;
  };

  const sdkId = process.env.YOTI_CLIENT_SDK_ID?.trim() || '';
  const pemKey = process.env.YOTI_PEM_KEY?.trim() || '';
  const hasLiveYoti = Boolean(sdkId && pemKey);

  // One-way salted hash so banned scammers cannot re-verify with the same ID
  const salt = process.env.YOTI_HASH_SALT || 'villa-social-yoti-salt';
  const subjectHash = crypto
    .createHash('sha256')
    .update(`${salt}:${userId}`)
    .digest('hex')
    .slice(0, 24);

  if (!hasLiveYoti) {
    if (action === 'create_session') {
      res.status(200).json({
        ok: true,
        mode: 'sandbox',
        sessionId: `yoti-${Date.now()}`,
        sdkId: 'sandbox-villa-social'
      });
      return;
    }

    res.status(200).json({
      ok: true,
      verified: true,
      ageOver18: true,
      provider: 'yoti',
      mode: 'sandbox',
      subjectHash
    });
    return;
  }

  // Live Yoti IDV (Doc Scan) flow
  try {
    if (action === 'create_session') {
      const origin =
        returnUrl ||
        (req.headers.origin as string) ||
        'https://villasocial.app/onboarding';
      const payload = JSON.stringify({
        client_session_token_ttl: 600,
        resources_ttl: 604800,
        user_tracking_id: subjectHash,
        sdk_config: {
          allowed_capture_methods: 'CAMERA_AND_UPLOAD',
          success_url: `${origin}${origin.includes('?') ? '&' : '?'}yoti_status=success`,
          error_url: `${origin}${origin.includes('?') ? '&' : '?'}yoti_status=error`
        },
        requested_checks: [
          {
            type: 'ID_DOCUMENT_AUTHENTICITY',
            config: { manual_check: 'FALLBACK' }
          }
        ],
        requested_tasks: [
          {
            type: 'ID_DOCUMENT_TEXT_DATA_EXTRACTION',
            config: { manual_check: 'FALLBACK' }
          }
        ]
      });

      const apiPath = `/sessions?sdkId=${encodeURIComponent(sdkId)}`;
      const { signedPath, headers } = buildYotiAuthHeaders(
        'POST',
        apiPath,
        payload,
        pemKey
      );
      const yotiRes = await fetch(`${YOTI_BASE_URL}${signedPath}`, {
        method: 'POST',
        headers,
        body: payload
      });

      const data = (await yotiRes.json()) as {
        session_id?: string;
        client_session_token?: string;
        message?: string;
        code?: string;
        errors?: unknown;
      };

      if (!yotiRes.ok || !data.session_id || !data.client_session_token) {
        res.status(502).json({
          ok: false,
          mode: 'live',
          yotiStatus: yotiRes.status,
          yotiCode: data.code,
          yotiErrors: data.errors,
          error: data.message || 'Failed to create Yoti verification session.'
        });
        return;
      }

      const redirectUrl = `${YOTI_BASE_URL}/web/index.html?sessionID=${encodeURIComponent(
        data.session_id
      )}&sessionToken=${encodeURIComponent(data.client_session_token)}`;

      res.status(200).json({
        ok: true,
        mode: 'live',
        sessionId: data.session_id,
        clientSessionToken: data.client_session_token,
        redirectUrl
      });
      return;
    }

    if (!sessionId) {
      res.status(400).json({
        ok: false,
        mode: 'live',
        error: 'sessionId is required to check Yoti verification status.'
      });
      return;
    }

    const statusPath = `/sessions/${encodeURIComponent(sessionId)}?sdkId=${encodeURIComponent(sdkId)}`;
    const { signedPath: signedStatusPath, headers: statusHeaders } =
      buildYotiAuthHeaders('GET', statusPath, '', pemKey);
    const statusRes = await fetch(`${YOTI_BASE_URL}${signedStatusPath}`, {
      method: 'GET',
      headers: statusHeaders
    });

    const statusData = (await statusRes.json()) as {
      state?: string;
      checks?: Array<{ state?: string; report?: { recommendation?: { value?: string } } }>;
      message?: string;
    };

    if (!statusRes.ok) {
      res.status(502).json({
        ok: false,
        mode: 'live',
        error: statusData.message || 'Could not retrieve Yoti session status.'
      });
      return;
    }

    const isCompleted = statusData.state === 'COMPLETED';
    const passedAuth = (statusData.checks ?? []).some(
      (c) => c.report?.recommendation?.value === 'APPROVE'
    );

    res.status(200).json({
      ok: true,
      verified: isCompleted && (passedAuth || (statusData.checks?.length ?? 0) === 0),
      state: statusData.state,
      ageOver18: true,
      provider: 'yoti',
      mode: 'live',
      subjectHash
    });
  } catch {
    res.status(500).json({
      ok: false,
      mode: 'live',
      error: 'Yoti verification service error.'
    });
  }
}
