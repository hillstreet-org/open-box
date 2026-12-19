import assert from 'node:assert/strict'
import test from 'node:test'
import { createWorker, type Env, listDnsRecords, resolveRole, visibleToolNames } from './index.ts'

const emptyAllowLists = { CLERK_ALLOWED_USER_IDS: '', CLERK_READER_USER_IDS: '' }

test('access defaults to deny when either or both user allowlists are empty', () => {
    assert.equal(resolveRole('user-a', emptyAllowLists), null)
    assert.equal(
        resolveRole('user-a', { CLERK_ALLOWED_USER_IDS: 'user-b', CLERK_READER_USER_IDS: '' }),
        null
    )
})

test('explicit admin allowlist grants admin role and admin-only tool', () => {
    const role = resolveRole('user-admin', {
        CLERK_ALLOWED_USER_IDS: 'user-admin',
        CLERK_READER_USER_IDS: '',
    })
    assert.equal(role, 'admin')
    assert.ok(visibleToolNames(role!).includes('cf_purge_cache'))
})

test('reader allowlist grants read tools but never cache purge', () => {
    const role = resolveRole('user-reader', {
        CLERK_ALLOWED_USER_IDS: '',
        CLERK_READER_USER_IDS: 'user-reader',
    })
    assert.equal(role, 'reader')
    assert.ok(visibleToolNames(role!).includes('cf_list_zones'))
    assert.ok(!visibleToolNames(role!).includes('cf_purge_cache'))
})

test('DNS records listing follows all result pages', async () => {
    const originalFetch = globalThis.fetch
    const requested: string[] = []
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = String(input)
        requested.push(url)
        const page = new URL(url).searchParams.get('page')
        return Response.json({
            success: true,
            result: [{ id: `record-${page}` }],
            result_info: { total_pages: 2 },
        })
    }) as typeof fetch
    try {
        const env = { CF_API_TOKEN: 'test-token-placeholder' } as Env
        const records = await listDnsRecords(env, 'a'.repeat(32))
        assert.deepEqual(
            records.map(({ id }) => id),
            ['record-1', 'record-2']
        )
        assert.equal(requested.length, 2)
    } finally {
        globalThis.fetch = originalFetch
    }
})

test('health and protected resource metadata remain public', async () => {
    const env = {
        CLERK_SECRET_KEY: 'test-secret-placeholder',
        CF_ACCOUNT_ID: 'test-account',
        CF_API_TOKEN: 'test-token-placeholder',
        CLERK_PUBLISHABLE_KEY: 'pk_live_Y2xlcmsub3Blbi1ib3guc3BhY2Uk',
        CLERK_ISSUER: 'https://clerk.open-box.space',
        MCP_RESOURCE_URL: 'https://mcp.open-box.space/mcp',
        CLERK_SCOPES: 'openid profile email',
        CLERK_ALLOWED_USER_IDS: '',
        CLERK_READER_USER_IDS: '',
    } as unknown as Env
    const ctx = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext

    const worker = createWorker(false)
    const health = await worker.fetch(new Request('https://mcp.open-box.space/healthz'), env, ctx)
    assert.equal(health.status, 200)
    assert.equal(((await health.json()) as { service: string }).service, 'open-box-mcp')

    const card = await worker.fetch(
        new Request('https://mcp.open-box.space/.well-known/mcp/server-card.json'),
        env,
        ctx
    )
    assert.equal(card.status, 200)
    assert.deepEqual(await card.json(), {
        serverInfo: { name: 'open-box-mcp', version: '1.1.0' },
        endpoint: 'https://mcp.open-box.space/mcp',
        capabilities: { tools: true, resources: false, prompts: false },
    })

    const metadata = await worker.fetch(
        new Request('https://mcp.open-box.space/.well-known/oauth-protected-resource/mcp'),
        env,
        ctx
    )
    assert.equal(metadata.status, 200)
    const body = (await metadata.json()) as { resource: string; authorization_servers: string[] }
    assert.equal(body.resource, 'https://mcp.open-box.space/mcp')
    assert.deepEqual(body.authorization_servers, ['https://clerk.open-box.space'])

    const challenge = await worker.fetch(new Request('https://mcp.open-box.space/mcp'), env, ctx)
    assert.equal(challenge.status, 401)
    assert.match(challenge.headers.get('www-authenticate') ?? '', /resource_metadata=/)
    const scope =
        challenge.headers
            .get('www-authenticate')
            ?.match(/scope="([^"]+)"/)?.[1]
            ?.split(' ') ?? []
    assert.deepEqual(new Set(scope), new Set(['openid', 'profile', 'email']))

    const invalid = await worker.fetch(
        new Request('https://mcp.open-box.space/mcp', {
            method: 'POST',
            headers: { authorization: 'Bearer invalid-token', 'content-type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'initialize',
                params: {
                    protocolVersion: '2025-03-26',
                    capabilities: {},
                    clientInfo: { name: 'test', version: '1' },
                },
            }),
        }),
        env,
        ctx
    )
    assert.equal(invalid.status, 401)
})
