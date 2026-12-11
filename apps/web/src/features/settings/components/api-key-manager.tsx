import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Panel } from "@workspace/ui/components/panel"
import { CopyIcon, KeyRoundIcon, TrashIcon } from "lucide-react"
import { toast } from "sonner"
import { createApiKey, deleteApiKey, getApiKeys } from "../hooks/use-settings"

export function ApiKeyManager({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState("EstateLeads CRM")
  const [newKey, setNewKey] = useState("")
  const keysQuery = useQuery({
    queryKey: ["workspace-api-keys", workspaceId],
    queryFn: () => getApiKeys({ data: { workspaceId } }),
    staleTime: 15_000,
  })
  const createMutation = useMutation({
    mutationFn: () => createApiKey({ data: { workspaceId, name } }),
    onSuccess: (result) => {
      setNewKey(result.key)
      queryClient.invalidateQueries({ queryKey: ["workspace-api-keys", workspaceId] })
      toast.success("API key created", { description: "Copy it now. It will not be shown again." })
    },
    onError: (error: Error) => toast.error(error.message || "Couldn't create the API key."),
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteApiKey({ data: { workspaceId, id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-api-keys", workspaceId] })
      toast.success("API key revoked")
    },
    onError: (error: Error) => toast.error(error.message || "Couldn't revoke the API key."),
  })

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">API Access</h2>
        <p className="text-sm text-muted-foreground">
          Create a secure key for EstateLeads to connect to this workspace. The full key is shown only once.
        </p>
      </div>
      <Panel className="flex flex-col gap-3 p-5">
        <label className="text-sm font-medium" htmlFor="api-key-name">Key name</label>
        <Input id="api-key-name" value={name} onChange={event => setName(event.target.value)} placeholder="EstateLeads CRM" />
        <div>
          <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !name.trim()}>
            <KeyRoundIcon />{createMutation.isPending ? "Creating…" : "Create API key"}
          </Button>
        </div>
        {newKey && (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-sm font-medium">Copy your new key now</p>
            <code className="block break-all text-xs">{newKey}</code>
            <div>
              <Button variant="outline" size="sm" onClick={() => {
                void navigator.clipboard.writeText(newKey)
                toast.success("API key copied")
              }}>
                <CopyIcon />Copy API key
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Paste this key into EstateLeads CRM → Integrations → WhatsApp Inbox Connection.</p>
          </div>
        )}
      </Panel>
      <Panel className="divide-y divide-border">
        {keysQuery.isLoading ? <div className="p-5 text-sm text-muted-foreground">Loading API keys…</div> :
          (keysQuery.data || []).length === 0 ? <div className="p-5 text-sm text-muted-foreground">No API keys have been created yet.</div> :
          (keysQuery.data || []).map(key => (
            <div key={key.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{key.name}</p>
                <p className="text-xs text-muted-foreground">Created {new Date(key.createdAt * 1000).toLocaleDateString()}</p>
              </div>
              <Button variant="ghost" size="icon" disabled={deleteMutation.isPending} aria-label={"Revoke " + key.name} onClick={() => {
                if (window.confirm("Revoke this API key? Existing connections using it will stop working.")) deleteMutation.mutate(key.id)
              }}>
                <TrashIcon />
              </Button>
            </div>
          ))}
      </Panel>
    </div>
  )
}
