const jsonResponse = {
    description: 'Successful response.',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                additionalProperties: true,
            },
        },
    },
}

const authErrors = {
    '401': { description: 'Missing or invalid Clerk session token.' },
    '403': { description: 'The signed-in user does not have permission for this operation.' },
}

const rcOperation = (summary: string) => ({
    summary,
    security: [{ bearerAuth: [] }],
    requestBody: {
        required: false,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    additionalProperties: true,
                },
            },
        },
    },
    responses: {
        '200': jsonResponse,
        ...authErrors,
        '502': { description: 'The upstream rclone RC service is unavailable.' },
    },
})

export const OPENAPI_SPEC = {
    openapi: '3.1.0',
    info: {
        title: 'Open Box API',
        version: '1.0.0',
        description:
            'Authenticated API gateway for the Open Box rclone web application. The gateway verifies Clerk session tokens and forwards supported rclone RC operations to the protected runtime. The health endpoint and this specification are public; application operations require a Clerk bearer token.',
    },
    servers: [{ url: 'https://api.open-box.space' }],
    tags: [
        { name: 'Health', description: 'Public service health.' },
        { name: 'Core', description: 'Rclone runtime information.' },
        { name: 'Configuration', description: 'Remote configuration and provider metadata.' },
        { name: 'Operations', description: 'File operation metadata.' },
        { name: 'Mounts', description: 'Mount information.' },
        { name: 'Serving', description: 'Serve instance information.' },
    ],
    paths: {
        '/healthz': {
            get: {
                tags: ['Health'],
                summary: 'Check API gateway health',
                security: [],
                responses: {
                    '200': jsonResponse,
                },
            },
        },
        '/core/version': { post: { tags: ['Core'], ...rcOperation('Read the rclone version.') } },
        '/core/stats': {
            post: { tags: ['Core'], ...rcOperation('Read transfer and runtime statistics.') },
        },
        '/core/transferred': {
            post: { tags: ['Core'], ...rcOperation('Read transfer counters.') },
        },
        '/core/disks': {
            post: { tags: ['Core'], ...rcOperation('Read available disk information.') },
        },
        '/config/listremotes': {
            post: { tags: ['Configuration'], ...rcOperation('List configured remotes.') },
        },
        '/config/providers': {
            post: { tags: ['Configuration'], ...rcOperation('List supported storage providers.') },
        },
        '/config/get': {
            post: { tags: ['Configuration'], ...rcOperation('Read a remote configuration.') },
        },
        '/operations/list': {
            post: { tags: ['Operations'], ...rcOperation('List active operations.') },
        },
        '/operations/stat': {
            post: { tags: ['Operations'], ...rcOperation('Read operation status.') },
        },
        '/mount/listmounts': { post: { tags: ['Mounts'], ...rcOperation('List active mounts.') } },
        '/serve/list': {
            post: { tags: ['Serving'], ...rcOperation('List active serve instances.') },
        },
    },
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Clerk session token for an authenticated Open Box user.',
            },
        },
    },
} as const
