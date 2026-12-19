import {
    type ClerkEnv,
    clerkInstrumentHandler,
    clerkInstrumentServer,
    isClerkAuthInfo,
} from '@clerk/mcp-tools/fetch'
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'

export interface Env extends ClerkEnv {
    CF_ACCOUNT_ID: string
    CF_API_TOKEN: string
    CLERK_ALLOWED_USER_IDS?: string
    CLERK_READER_USER_IDS?: string
    MCP_RESOURCE_URL?: string
}

export type Role = 'admin' | 'reader'
export type ToolName =
    | 'whoami'
    | 'cf_list_zones'
    | 'cf_list_dns_records'
    | 'cf_list_workers'
    | 'cf_purge_cache'

export const RESOURCE_URL = 'https://mcp.open-box.space/mcp'
const MCP_SERVER_CARD = {
    serverInfo: { name: 'open-box-mcp', version: '1.1.0' },
    endpoint: RESOURCE_URL,
    capabilities: { tools: true, resources: false, prompts: false },
}
const CF_API = 'https://api.cloudflare.com/client/v4'
const AUTH_SCOPES = ['openid', 'profile', 'email']

const TOOL_DEFINITIONS: Array<{
    name: ToolName
    role: Role
    description: string
    inputSchema: z.ZodObject<any>
}> = [
    {
        name: 'whoami',
        role: 'reader',
        description:
            'Show the verified identity, authorization role, audience, and granted scopes.',
        inputSchema: z.object({}),
    },
    {
        name: 'cf_list_zones',
        role: 'reader',
        description: 'List Cloudflare zones available to the configured account credential.',
        inputSchema: z.object({}),
    },
    {
        name: 'cf_list_dns_records',
        role: 'reader',
        description: 'List DNS records in a zone.',
        inputSchema: z.object({ zone_id: z.string(), type: z.string().optional() }),
    },
    {
        name: 'cf_list_workers',
        role: 'reader',
        description: 'List Worker scripts in the configured Cloudflare account.',
        inputSchema: z.object({}),
    },
    {
        name: 'cf_purge_cache',
        role: 'admin',
        description: 'Purge specific URLs, or all cached content in a zone. Admin-only operation.',
        inputSchema: z.object({ zone_id: z.string(), urls: z.array(z.string()).optional() }),
    },
]

function parseIds(value?: string): Set<string> {
    return new Set(
        (value ?? '')
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
    )
}

export function resolveRole(
    userId: string,
    env: Pick<Env, 'CLERK_ALLOWED_USER_IDS' | 'CLERK_READER_USER_IDS'>
): Role | null {
    if (parseIds(env.CLERK_ALLOWED_USER_IDS).has(userId)) return 'admin'
    if (parseIds(env.CLERK_READER_USER_IDS).has(userId)) return 'reader'
    // Fail closed: unset allowlists never grant administrator or reader access.
    return null
}

export function visibleToolNames(role: Role): ToolName[] {
    return TOOL_DEFINITIONS.filter((tool) => tool.role !== 'admin' || role === 'admin').map(
        (tool) => tool.name
    )
}

function requireZoneId(value: string): string {
    const zoneId = value.trim()
    if (!/^[a-f\d]{32}$/i.test(zoneId)) throw new Error('A valid zone_id is required.')
    return zoneId
}

interface CloudflareResponse<T> {
    result: T
    result_info?: { total_pages?: number }
}

async function cloudflareRequest<T>(
    env: Env,
    path: string,
    init?: RequestInit
): Promise<CloudflareResponse<T>> {
    if (!env.CF_API_TOKEN) throw new Error('Cloudflare API access is not configured.')
    const response = await fetch(`${CF_API}${path}`, {
        ...init,
        headers: {
            authorization: `Bearer ${env.CF_API_TOKEN}`,
            'content-type': 'application/json',
            ...init?.headers,
        },
    })
    const body = (await response.json().catch(() => ({}))) as {
        success?: boolean
        result?: T
        result_info?: { total_pages?: number }
    }
    if (!response.ok || body.success === false)
        throw new Error(`Cloudflare API request failed (${response.status}).`)
    return { result: body.result as T, result_info: body.result_info }
}

export async function listDnsRecords(
    env: Env,
    zoneId: string,
    type?: string
): Promise<Array<Record<string, unknown>>> {
    const records: Array<Record<string, unknown>> = []
    let page = 1
    let totalPages: number
    do {
        const filter = type ? `&type=${encodeURIComponent(type)}` : ''
        const response = await cloudflareRequest<Array<Record<string, unknown>>>(
            env,
            `/zones/${requireZoneId(zoneId)}/dns_records?per_page=100&page=${page}${filter}`
        )
        records.push(...response.result)
        totalPages = response.result_info?.total_pages ?? page
        page += 1
    } while (page <= totalPages)
    return records
}

function textResult(value: unknown) {
    return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] }
}

async function callTool(
    name: ToolName,
    args: Record<string, unknown>,
    authInfo: Parameters<typeof isClerkAuthInfo>[0],
    role: Role,
    env: Env
) {
    if (!isClerkAuthInfo(authInfo))
        throw new Error('A verified Clerk OAuth access token is required.')
    if (name === 'whoami') {
        const auth = authInfo.extra.auth
        return textResult({
            user_id: authInfo.extra.userId,
            role,
            client_id: auth?.clientId,
            scopes: auth?.scopes,
            token_type: auth?.tokenType,
        })
    }
    if (name === 'cf_list_zones') {
        const zones = await cloudflareRequest<Array<Record<string, unknown>>>(
            env,
            '/zones?per_page=50'
        )
        return textResult(
            zones.result.map(({ id, name, status, plan }) => ({ id, name, status, plan }))
        )
    }
    if (name === 'cf_list_dns_records') {
        const zoneId = requireZoneId(String(args.zone_id ?? ''))
        const records = await listDnsRecords(
            env,
            zoneId,
            typeof args.type === 'string' ? args.type : undefined
        )
        return textResult(
            records.map(({ id, name, type, content, proxied, ttl }) => ({
                id,
                name,
                type,
                content,
                proxied,
                ttl,
            }))
        )
    }
    if (name === 'cf_list_workers') {
        if (!env.CF_ACCOUNT_ID) throw new Error('Cloudflare account is not configured.')
        const scripts = await cloudflareRequest<Array<Record<string, unknown>>>(
            env,
            `/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/workers/scripts`
        )
        return textResult(
            scripts.result.map(({ id, created_on, modified_on }) => ({
                id,
                created_on,
                modified_on,
            }))
        )
    }
    if (name === 'cf_purge_cache') {
        if (role !== 'admin') throw new Error('This action requires the MCP administrator role.')
        const zoneId = requireZoneId(String(args.zone_id ?? ''))
        const urls = Array.isArray(args.urls)
            ? args.urls.filter((url): url is string => typeof url === 'string')
            : []
        const payload = urls.length ? { files: urls } : { purge_everything: true }
        const response = await cloudflareRequest<unknown>(env, `/zones/${zoneId}/purge_cache`, {
            method: 'POST',
            body: JSON.stringify(payload),
        })
        return textResult(response.result)
    }
    throw new Error('Unknown tool.')
}

function createServer(authInfo: Parameters<typeof isClerkAuthInfo>[0], env: Env) {
    if (!isClerkAuthInfo(authInfo)) throw new Error('Verified Clerk OAuth access token required.')
    const role = resolveRole(authInfo.extra.userId, env)
    if (!role) throw new Error('This user is not authorized for this MCP server.')

    const server = new McpServer({ name: 'open-box-mcp', version: '1.1.0' })
    clerkInstrumentServer(server)
    const visible = new Set(visibleToolNames(role))
    for (const tool of TOOL_DEFINITIONS) {
        if (!visible.has(tool.name)) continue
        server.registerTool(
            tool.name,
            { description: tool.description, inputSchema: tool.inputSchema },
            async (args) => {
                try {
                    return await callTool(
                        tool.name,
                        args as Record<string, unknown>,
                        authInfo,
                        role,
                        env
                    )
                } catch (error) {
                    return {
                        isError: true,
                        content: [
                            {
                                type: 'text',
                                text: error instanceof Error ? error.message : 'Tool call failed.',
                            },
                        ],
                    }
                }
            }
        )
    }
    return server
}

const handlers = new WeakMap<Env, ReturnType<typeof createMcpHandler>>()
function handlerFor(env: Env) {
    let handler = handlers.get(env)
    if (!handler) {
        handler = createMcpHandler(({ authInfo }) => createServer(authInfo, env), {
            responseMode: 'json',
        })
        handlers.set(env, handler)
    }
    return handler
}

export function createWorker(reporting: boolean) {
    const protectedHandler = clerkInstrumentHandler<Env>(
        async (request, { authInfo, env }) => {
            if (!isClerkAuthInfo(authInfo))
                return Response.json({ error: 'invalid_token' }, { status: 401 })
            if (!resolveRole(authInfo.extra.userId, env))
                return Response.json({ error: 'forbidden' }, { status: 403 })
            return handlerFor(env).fetch(request, { authInfo })
        },
        {
            resourceUrl: RESOURCE_URL,
            requiredScopes: ['profile'],
            challengeScopes: AUTH_SCOPES,
            discoverable: false,
            reporting,
        }
    )

    return {
        fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
            const url = new URL(request.url)
            if (url.pathname === '/healthz')
                return Promise.resolve(
                    Response.json({ ok: true, service: 'open-box-mcp', resource: RESOURCE_URL })
                )
            if (request.method === 'GET' && url.pathname === '/.well-known/mcp/server-card.json')
                return Promise.resolve(
                    Response.json(MCP_SERVER_CARD, {
                        headers: { 'Cache-Control': 'public, max-age=3600' },
                    })
                )
            return protectedHandler(request, env, ctx)
        },
    }
}

export default createWorker(true)
