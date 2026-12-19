import {
    ArrowUpIcon,
    BotIcon,
    LoaderCircleIcon,
    MessageCircleIcon,
    SparklesIcon,
    XIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/ui'

type Message = { role: 'assistant' | 'user'; content: string }

const starterPrompts = [
    'Help me connect an MCP client',
    'Set up my own AI model',
    'Explain API authentication',
]

export function AgentCompanion() {
    const [open, setOpen] = useState(false)
    const [prompt, setPrompt] = useState('')
    const [messages, setMessages] = useState<Message[]>([])
    const [busy, setBusy] = useState(false)

    const assistantUrl = import.meta.env.VITE_AGENT_ASSISTANT_URL

    async function sendMessage(value = prompt) {
        const text = value.trim()
        if (!text || busy) return
        if (!assistantUrl) {
            setMessages((current) => [
                ...current,
                {
                    role: 'assistant',
                    content:
                        'The AI assistant service is not connected yet. Configure a secured server-side assistant endpoint before enabling chat. You can still use the Developers hub to copy MCP setup details and draft a model provider.',
                },
            ])
            return
        }
        setMessages((current) => [...current, { role: 'user', content: text }])
        setPrompt('')
        setBusy(true)
        try {
            const response = await fetch(assistantUrl, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    prompt: text,
                    context: 'Open Box developer setup assistant',
                }),
            })
            if (!response.ok) throw new Error('Assistant service is not configured yet.')
            const data = (await response.json()) as { message?: string; reply?: string }
            setMessages((current) => [
                ...current,
                {
                    role: 'assistant',
                    content:
                        data.message ?? data.reply ?? 'The assistant returned an empty response.',
                },
            ])
        } catch (error) {
            setMessages((current) => [
                ...current,
                {
                    role: 'assistant',
                    content:
                        error instanceof Error
                            ? error.message
                            : 'Could not reach the assistant service.',
                },
            ])
        } finally {
            setBusy(false)
        }
    }

    return (
        <>
            <Button
                type="button"
                aria-label={open ? 'Close AI setup assistant' : 'Open AI setup assistant'}
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className={cn(
                    'fixed bottom-6 right-6 z-40 size-14 rounded-full p-0 shadow-xl ring-4 ring-background transition-transform hover:scale-105',
                    open && 'rotate-0'
                )}
                title="Open Box AI setup assistant"
            >
                {open ? <XIcon className="size-5" /> : <MessageCircleIcon className="size-5" />}
                {!open && (
                    <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-background bg-emerald-500" />
                )}
            </Button>
            {open && (
                <section
                    aria-label="Open Box AI setup assistant"
                    className="fixed inset-x-3 bottom-24 z-40 flex h-[min(680px,calc(100dvh-8rem))] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl sm:inset-x-auto sm:right-6 sm:w-[390px]"
                >
                    <header className="flex items-center gap-3 border-b p-4">
                        <span className="rounded-xl bg-primary/10 p-2 text-primary">
                            <BotIcon className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-semibold">Open Box setup assistant</h2>
                            <p className="text-xs text-muted-foreground">
                                Agentic setup · review actions before applying
                            </p>
                        </div>
                        <SparklesIcon className="size-4 text-primary" />
                    </header>
                    <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
                        {messages.length === 0 ? (
                            <div className="rounded-xl bg-muted/50 p-4">
                                <p className="text-sm font-medium">
                                    What would you like to set up?
                                </p>
                                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                                    Describe the outcome you want. The assistant will propose a plan
                                    and request confirmation before making changes.
                                </p>
                                <div className="mt-4 space-y-2">
                                    {starterPrompts.map((item) => (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() => void sendMessage(item)}
                                            className="block w-full rounded-lg border bg-background px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-primary/5"
                                        >
                                            {item}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            messages.map((message, index) => (
                                <div
                                    key={`${message.role}-${index}`}
                                    className={cn(
                                        'max-w-[90%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-sm leading-5',
                                        message.role === 'user'
                                            ? 'ml-auto bg-primary text-primary-foreground'
                                            : 'bg-muted'
                                    )}
                                >
                                    {message.content}
                                </div>
                            ))
                        )}
                        {busy && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <LoaderCircleIcon className="size-4 animate-spin" /> Thinking…
                            </div>
                        )}
                    </div>
                    <form
                        className="border-t p-3"
                        onSubmit={(event) => {
                            event.preventDefault()
                            void sendMessage()
                        }}
                    >
                        <div className="flex items-end gap-2">
                            <Textarea
                                value={prompt}
                                onChange={(event) => setPrompt(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter' && !event.shiftKey) {
                                        event.preventDefault()
                                        void sendMessage()
                                    }
                                }}
                                placeholder="Describe what you want to set up…"
                                rows={2}
                                className="max-h-28 min-h-12 resize-none text-sm"
                                aria-label="Message the setup assistant"
                            />
                            <Button
                                type="submit"
                                size="icon"
                                disabled={!prompt.trim() || busy}
                                aria-label="Send message"
                            >
                                <ArrowUpIcon className="size-4" />
                            </Button>
                        </div>
                        <p className="mt-2 px-1 text-[10px] leading-4 text-muted-foreground">
                            Do not include passwords, API keys, or other secrets. Actions require
                            your review.
                        </p>
                    </form>
                </section>
            )}
        </>
    )
}
