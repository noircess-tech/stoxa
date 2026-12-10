# Shared FileUploader

Use the same component in desktop, PWA and native organisation workspaces. Supply the record's authorized attachment metadata and an adapter bound to its organisation, application and record. Mount with a stable scope key (organisation + application + record + account), and remount whenever that scope changes. Do not use user-selected URLs as adapter endpoints.

Props: attachments (array of id, name, size, type, category); categories (id, label); accept (MIME/extension list); maxBytes (default 10 MiB per file); maxFiles (default 5, includes saved and queued files); readOnly; adapter; onChanged (refresh the authorized list after a confirmed mutation). UI validation is advisory; validate size, content, file count, permissions, subscription, tenant and ownership on the server.

Adapter methods:
- upload(file, { category, signal, operationId, onProgress }) -> committed attachment metadata
- replace(id, file, same options) -> committed attachment metadata; replace atomically, keep old file until commit
- read(id, { signal }) -> Blob; check access for every read
- remove(id, { signal }) -> void after confirmed deletion

Report actual bytes with onProgress({loaded,total}); when transport cannot report bytes, the UI displays indeterminate progress. Honor AbortSignal; a cancelled request may already have committed on the server, so reconcile on the server and use operationId as a scoped idempotency key. Retry only on explicit action, reuse operationId, never auto-replay mutations on reconnect. Delete/replace must be tenant scoped and audit logged. Do not expose public R2 objects or permanent URLs; use authorized reads and private storage. Prefer validated images/text for inline previews; PDF/Office and other files are downloaded for external viewing, not rendered as arbitrary HTML. Temporary native downloads are cleaned after sharing. Do not persist selected files in browser storage or use this component as offline storage.

The interactive sample workspace demonstrates this API with a temporary in-memory adapter, not R2 or a real upload endpoint. Files are discarded when leaving that record view, changing workspace scope or resetting the demo. Live module document APIs, storage permissions, scanning and R2 integration must be implemented before enabling production document uploads. Existing profile photo flow remains separate.
