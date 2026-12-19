import {
    ArrowUpRightIcon,
    BotIcon,
    CheckIcon,
    ChevronRightIcon,
    CircleHelpIcon,
    CloudIcon,
    Code2Icon,
    CopyIcon,
    ExternalLinkIcon,
    KeyRoundIcon,
    PlugZapIcon,
    PuzzleIcon,
    SearchIcon,
    ShieldCheckIcon,
    SparklesIcon,
    WebhookIcon,
    WorkflowIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/ui'

const sections = [
    { id: 'overview', label: 'Overview', icon: WorkflowIcon },
    { id: 'connectors', label: 'Connectors', icon: PlugZapIcon },
    { id: 'skills', label: 'Plugins & skills', icon: PuzzleIcon },
    { id: 'models', label: 'AI providers', icon: SparklesIcon },
    { id: 'api', label: 'API keys', icon: KeyRoundIcon },
    { id: 'webhooks', label: 'Webhooks', icon: WebhookIcon },
] as const

type Section = (typeof sections)[number]['id']

const connectors = [
    {
        name: 'Open Box MCP',
        kind: 'MCP server',
        description: 'Connect an MCP-compatible agent to Open Box tools.',
        url: 'https://mcp.open-box.space/mcp',
        tags: ['MCP', 'OAuth'],
    },
    {
        name: 'Cloudflare',
        kind: 'MCP connector',
        description: 'Manage Cloudflare resources through an authorized agent client.',
        url: 'https://mcp.cloudflare.com/mcp',
        tags: ['MCP', 'OAuth'],
    },
    {
        name: 'TinyFish',
        kind: 'MCP connector',
        description: 'Add web research and browser automation to supported agent clients.',
        url: 'https://agent.tinyfish.ai/mcp',
        tags: ['MCP', 'Web'],
    },
    {
        name: 'OpenAPI',
        kind: 'API connector',
        description: 'Discover the authenticated Open Box API and its operations.',
        url: 'https://api.open-box.space/openapi.json',
        tags: ['REST', 'OpenAPI'],
    },
]

const capabilities = [
    {
        title: 'Connect an agent',
        detail: 'Use OAuth sign-in with MCP clients; user access and tool roles remain enforced.',
        icon: PlugZapIcon,
        section: 'connectors' as const,
    },
    {
        title: 'Bring an AI model',
        detail: 'Configure an OpenAI-compatible provider endpoint and model identifier.',
        icon: SparklesIcon,
        section: 'models' as const,
    },
    {
        title: 'Manage developer access',
        detail: 'Review API discovery and authentication details before integrating.',
        icon: Code2Icon,
        section: 'api' as const,
    },
    {
        title: 'Share agent capabilities',
        detail: 'Publish skills and setup instructions for agents to discover.',
        icon: PuzzleIcon,
        section: 'skills' as const,
    },
]

function copyText(value: string, label: string) {
    void navigator.clipboard.writeText(value).then(
        () => toast.success(`${label} copied`),
        () => toast.error('Clipboard access was blocked')
    )
}

function SectionButton({
    active,
    label,
    icon: Icon,
    onClick,
}: {
    active: boolean
    label: string
    icon: typeof WorkflowIcon
    onClick: () => void
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                active
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
        >
            <Icon className="size-4 shrink-0" />
            <span className="flex-1">{label}</span>
            {active ? <ChevronRightIcon className="size-4" /> : null}
        </button>
    )
}

export function DevelopersPage() {
    const [section, setSection] = useState<Section>('overview')
    const [search, setSearch] = useState('')
    const [providerName, setProviderName] = useState('')
    const [providerUrl, setProviderUrl] = useState('')
    const [modelId, setModelId] = useState('')
    const [apiKey, setApiKey] = useState('')
    const [showKey, setShowKey] = useState(false)
    const [savedProvider, setSavedProvider] = useState<{
        name: string
        url: string
        model: string
    } | null>(null)

    const filteredConnectors = useMemo(
        () =>
            connectors.filter((item) =>
                `${item.name} ${item.kind} ${item.description} ${item.tags.join(' ')}`
                    .toLowerCase()
                    .includes(search.toLowerCase())
            ),
        [search]
    )

    const registerProvider = () => {
        if (!providerName.trim() || !providerUrl.trim() || !modelId.trim()) {
            toast.error('Add a provider name, endpoint, and model ID first.')
            return
        }
        setSavedProvider({
            name: providerName.trim(),
            url: providerUrl.trim(),
            model: modelId.trim(),
        })
        setApiKey('')
        toast.success('Provider details added for this session. No API key was saved.')
    }

    return (
        <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6">
            <PageHeader
                title="Developers & agents"
                description="Connect AI agents, add your own model endpoints, and find the right API setup for every client."
            />
            <div className="mt-6 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
                <aside className="h-fit rounded-xl border bg-card p-3">
                    <div className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Workspace
                    </div>
                    <nav aria-label="Developer settings" className="space-y-1">
                        {sections.map((item) => (
                            <SectionButton
                                key={item.id}
                                label={item.label}
                                icon={item.icon}
                                active={section === item.id}
                                onClick={() => {
                                    setSection(item.id)
                                    setSearch('')
                                }}
                            />
                        ))}
                    </nav>
                    <div className="mt-4 border-t px-3 pt-4 text-xs leading-5 text-muted-foreground">
                        <ShieldCheckIcon className="mb-2 size-4 text-emerald-500" />
                        Secrets are never written to browser storage by this setup page.
                    </div>
                </aside>

                <main className="min-w-0 space-y-6">
                    {section === 'overview' && (
                        <>
                            <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
                                <div className="relative z-10 max-w-2xl">
                                    <Badge variant="secondary" className="mb-4 gap-1">
                                        <SparklesIcon /> Agent-ready workspace
                                    </Badge>
                                    <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                        Bring your tools. Bring your model.
                                    </h2>
                                    <p className="mt-3 text-sm leading-6 text-muted-foreground">
                                        One place to connect clients, discover agent capabilities,
                                        and prepare API integrations. You stay in control of
                                        credentials and permissions.
                                    </p>
                                    <div className="mt-6 flex flex-wrap gap-2">
                                        <Button onClick={() => setSection('connectors')}>
                                            <PlugZapIcon /> Connect an agent
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => setSection('models')}
                                        >
                                            <SparklesIcon /> Add an AI provider
                                        </Button>
                                    </div>
                                </div>
                                <BotIcon className="absolute -right-5 -bottom-8 size-48 text-primary/10" />
                            </section>
                            <section className="grid gap-3 sm:grid-cols-2">
                                {capabilities.map(
                                    ({ title, detail, icon: Icon, section: destination }) => (
                                        <button
                                            key={title}
                                            type="button"
                                            onClick={() => setSection(destination)}
                                            className="group rounded-xl border bg-card p-5 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="rounded-lg bg-primary/10 p-2 text-primary">
                                                    <Icon className="size-4" />
                                                </span>
                                                <ArrowUpRightIcon className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                            </div>
                                            <h3 className="mt-4 font-medium">{title}</h3>
                                            <p className="mt-1 text-sm leading-5 text-muted-foreground">
                                                {detail}
                                            </p>
                                        </button>
                                    )
                                )}
                            </section>
                            <section className="rounded-xl border bg-card p-5 sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="font-semibold">Quick connection details</h3>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Use these public discovery endpoints to configure
                                            clients.
                                        </p>
                                    </div>
                                    <Badge variant="outline">OAuth protected</Badge>
                                </div>
                                <div className="mt-5 space-y-3">
                                    {[
                                        ['MCP server', 'https://mcp.open-box.space/mcp'],
                                        [
                                            'API specification',
                                            'https://api.open-box.space/openapi.json',
                                        ],
                                        ['Agent instructions', 'https://open-box.space/auth.md'],
                                    ].map(([name, url]) => (
                                        <div
                                            key={name}
                                            className="flex items-center gap-3 rounded-lg bg-muted/50 px-3 py-2.5"
                                        >
                                            <span className="w-32 shrink-0 text-sm text-muted-foreground">
                                                {name}
                                            </span>
                                            <code className="min-w-0 flex-1 truncate text-xs">
                                                {url}
                                            </code>
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Copy ${name} URL`}
                                                onClick={() => copyText(url, name)}
                                            >
                                                <CopyIcon />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </>
                    )}

                    {section === 'connectors' && (
                        <section className="space-y-5">
                            <div>
                                <h2 className="text-xl font-semibold">Connectors</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Set up Open Box in MCP clients and compatible applications.
                                </p>
                            </div>
                            <div className="relative">
                                <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="h-10 pl-9"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search connectors"
                                />
                            </div>
                            <div className="grid gap-3 md:grid-cols-2">
                                {filteredConnectors.map((item) => (
                                    <article
                                        key={item.name}
                                        className="rounded-xl border bg-card p-5"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <span className="rounded-lg bg-primary/10 p-2 text-primary">
                                                    <PlugZapIcon className="size-4" />
                                                </span>
                                                <div>
                                                    <h3 className="font-medium">{item.name}</h3>
                                                    <p className="text-xs text-muted-foreground">
                                                        {item.kind}
                                                    </p>
                                                </div>
                                            </div>
                                            <Badge variant="outline">Available</Badge>
                                        </div>
                                        <p className="mt-4 min-h-10 text-sm leading-5 text-muted-foreground">
                                            {item.description}
                                        </p>
                                        <div className="mt-4 flex flex-wrap gap-1.5">
                                            {item.tags.map((tag) => (
                                                <Badge key={tag} variant="secondary">
                                                    {tag}
                                                </Badge>
                                            ))}
                                        </div>
                                        <div className="mt-4 flex items-center gap-2">
                                            <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2.5 py-2 text-xs">
                                                {item.url}
                                            </code>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                aria-label={`Copy ${item.name} endpoint`}
                                                onClick={() =>
                                                    copyText(item.url, `${item.name} endpoint`)
                                                }
                                            >
                                                <CopyIcon />
                                            </Button>
                                        </div>
                                        <p className="mt-3 text-xs text-muted-foreground">
                                            Add this URL in your client’s MCP server settings, then
                                            authorize in the browser.
                                        </p>
                                    </article>
                                ))}
                            </div>
                        </section>
                    )}

                    {section === 'skills' && (
                        <section className="space-y-5">
                            <div>
                                <h2 className="text-xl font-semibold">Plugins & skills</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Publish discoverable agent instructions and review supported
                                    setup resources.
                                </p>
                            </div>
                            <article className="rounded-xl border bg-card p-5 sm:p-6">
                                <div className="flex items-start gap-3">
                                    <span className="rounded-lg bg-violet-500/10 p-2 text-violet-500">
                                        <PuzzleIcon className="size-5" />
                                    </span>
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-semibold">Open Box API skill</h3>
                                            <Badge variant="secondary">Published</Badge>
                                        </div>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Auth guidance and safe-use notes for compatible agents.
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                    <div className="rounded-lg bg-muted/50 p-3">
                                        <span className="text-xs text-muted-foreground">
                                            Skill document
                                        </span>
                                        <code className="mt-1 block break-all text-xs">
                                            https://open-box.space/.well-known/agent-skills/open-box-api/SKILL.md
                                        </code>
                                    </div>
                                    <div className="rounded-lg bg-muted/50 p-3">
                                        <span className="text-xs text-muted-foreground">
                                            Discovery index
                                        </span>
                                        <code className="mt-1 block break-all text-xs">
                                            https://open-box.space/.well-known/agent-skills/index.json
                                        </code>
                                    </div>
                                </div>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            copyText(
                                                'https://open-box.space/.well-known/agent-skills/index.json',
                                                'Skill index'
                                            )
                                        }
                                    >
                                        <CopyIcon /> Copy discovery URL
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        onClick={() =>
                                            window.open(
                                                'https://open-box.space/auth.md',
                                                '_blank',
                                                'noopener,noreferrer'
                                            )
                                        }
                                    >
                                        Read auth.md <ExternalLinkIcon />
                                    </Button>
                                </div>
                            </article>
                            <div className="rounded-xl border border-dashed p-5">
                                <div className="flex gap-3">
                                    <CircleHelpIcon className="mt-0.5 size-4 text-muted-foreground" />
                                    <div>
                                        <h3 className="text-sm font-medium">
                                            Your own skills and plugins
                                        </h3>
                                        <p className="mt-1 text-sm leading-5 text-muted-foreground">
                                            Use an MCP client’s own extension catalog to install
                                            third-party plugins. This workspace publishes its agent
                                            skill but does not install software into external
                                            clients on your behalf.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {section === 'models' && (
                        <section className="space-y-5">
                            <div>
                                <h2 className="text-xl font-semibold">AI providers</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Bring your own model endpoint. Provider details here are a local
                                    setup draft, not yet connected to server-side inference.
                                </p>
                            </div>
                            <div className="rounded-xl border bg-card p-5 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <span className="rounded-lg bg-primary/10 p-2 text-primary">
                                        <CloudIcon className="size-5" />
                                    </span>
                                    <div>
                                        <h3 className="font-semibold">Add a compatible provider</h3>
                                        <p className="text-sm text-muted-foreground">
                                            For hosted APIs, gateways, or self-hosted endpoints.
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <label className="space-y-1.5 text-sm">
                                        <span>Provider label</span>
                                        <Input
                                            value={providerName}
                                            onChange={(e) => setProviderName(e.target.value)}
                                            placeholder="My model provider"
                                        />
                                    </label>
                                    <label className="space-y-1.5 text-sm">
                                        <span>Base URL</span>
                                        <Input
                                            value={providerUrl}
                                            onChange={(e) => setProviderUrl(e.target.value)}
                                            placeholder="https://your-provider.example/v1"
                                        />
                                    </label>
                                    <label className="space-y-1.5 text-sm">
                                        <span>Model ID</span>
                                        <Input
                                            value={modelId}
                                            onChange={(e) => setModelId(e.target.value)}
                                            placeholder="your-model-name"
                                        />
                                    </label>
                                    <label className="space-y-1.5 text-sm">
                                        <span>
                                            API key{' '}
                                            <span className="text-muted-foreground">
                                                (optional draft)
                                            </span>
                                        </span>
                                        <div className="flex gap-2">
                                            <Input
                                                type={showKey ? 'text' : 'password'}
                                                autoComplete="off"
                                                value={apiKey}
                                                onChange={(e) => setApiKey(e.target.value)}
                                                placeholder="Not stored or submitted"
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setShowKey(!showKey)}
                                            >
                                                {showKey ? 'Hide' : 'Show'}
                                            </Button>
                                        </div>
                                    </label>
                                </div>
                                <p className="mt-3 text-xs text-muted-foreground">
                                    For safety, the API key remains only in this page’s memory and
                                    is cleared when you add the provider or leave. It is not sent to
                                    a backend or saved.
                                </p>
                                <Button className="mt-4" onClick={registerProvider}>
                                    Add provider draft
                                </Button>
                            </div>
                            {savedProvider && (
                                <div className="rounded-xl border bg-card p-5">
                                    <div className="flex items-center gap-2">
                                        <CheckIcon className="size-4 text-emerald-500" />
                                        <h3 className="font-medium">{savedProvider.name}</h3>
                                        <Badge variant="outline">Draft only</Badge>
                                    </div>
                                    <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
                                        {savedProvider.url} · {savedProvider.model}
                                    </p>
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        This provider is not yet callable by Open Box; a secured
                                        provider-management and inference backend must be connected
                                        first.
                                    </p>
                                </div>
                            )}
                            <div className="rounded-xl border border-dashed p-5">
                                <h3 className="font-medium">Recommended connection pattern</h3>
                                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                                    Store provider secrets in a server-side secret vault, scope each
                                    credential to one provider, and route model calls through an
                                    authenticated backend. Never place production keys in browser
                                    code or source control.
                                </p>
                            </div>
                        </section>
                    )}

                    {section === 'api' && (
                        <section className="space-y-5">
                            <div>
                                <h2 className="text-xl font-semibold">API keys</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Developer access information for applications and automation.
                                </p>
                            </div>
                            <article className="rounded-xl border bg-card p-5">
                                <div className="flex items-start gap-3">
                                    <KeyRoundIcon className="mt-1 size-5 text-primary" />
                                    <div>
                                        <h3 className="font-semibold">One API key workspace</h3>
                                        <p className="mt-1 text-sm leading-5 text-muted-foreground">
                                            Manage application credentials from one unified API Keys
                                            area. Open Box currently authenticates API requests with
                                            Clerk session JWTs and does not expose an API-key
                                            issuance endpoint yet, so no fake keys are displayed or
                                            generated here.
                                        </p>
                                    </div>
                                </div>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            copyText(
                                                'https://api.open-box.space/openapi.json',
                                                'OpenAPI URL'
                                            )
                                        }
                                    >
                                        <CopyIcon /> Copy OpenAPI URL
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        onClick={() =>
                                            window.open(
                                                'https://clerk.open-box.space/.well-known/oauth-authorization-server',
                                                '_blank',
                                                'noopener,noreferrer'
                                            )
                                        }
                                    >
                                        OAuth metadata <ExternalLinkIcon />
                                    </Button>
                                </div>
                            </article>
                            <div className="rounded-xl border bg-muted/40 p-4">
                                <div className="flex gap-3">
                                    <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                                    <p className="text-xs leading-5 text-muted-foreground">
                                        Keep access tokens in a trusted client secret store and use
                                        least-privilege scopes. Never paste production secrets into
                                        prompts, chat, or browser forms.
                                    </p>
                                </div>
                            </div>
                        </section>
                    )}

                    {section === 'webhooks' && (
                        <section className="space-y-5">
                            <div>
                                <h2 className="text-xl font-semibold">Webhooks</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Configure event delivery for external services.
                                </p>
                            </div>
                            <article className="rounded-xl border bg-card p-5">
                                <div className="flex items-start gap-3">
                                    <WebhookIcon className="mt-1 size-5 text-primary" />
                                    <div>
                                        <h3 className="font-semibold">Webhook endpoints</h3>
                                        <Badge variant="outline" className="mt-2">
                                            Not available in the current API
                                        </Badge>
                                        <p className="mt-2 text-sm leading-5 text-muted-foreground">
                                            Open Box does not currently provide a webhook
                                            registration or delivery API. This section will need a
                                            secured event source, signing, retries, and delivery
                                            history before endpoints can be registered here.
                                        </p>
                                    </div>
                                </div>
                            </article>
                        </section>
                    )}
                </main>
            </div>
        </div>
    )
}
