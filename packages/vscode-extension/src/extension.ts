import { join } from "node:path";
import { workspace } from "vscode";
import type { ExtensionContext } from "vscode";
import { LanguageClient, TransportKind } from "vscode-languageclient/node.js";
import type { LanguageClientOptions, ServerOptions } from "vscode-languageclient/node.js";

let client: LanguageClient | undefined;

export async function activate(context: ExtensionContext): Promise<void> {
  // Bundled next to this file — the vsix ships no node_modules.
  const serverModule = context.asAbsolutePath(join("dist", "server.cjs"));

  const serverOptions: ServerOptions = {
    run: { module: serverModule, transport: TransportKind.stdio },
    debug: { module: serverModule, transport: TransportKind.stdio },
  };

  const emitDeclarations = workspace
    .getConfiguration("arvia")
    .get<boolean>("emitDeclarations", true);

  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: "file", language: "arvia" }],
    initializationOptions: { emitDeclarations },
    synchronize: {
      configurationSection: "arvia",
      fileEvents: workspace.createFileSystemWatcher("**/*.arv"),
    },
  };

  client = new LanguageClient("arvia", "Arvia Language Server", serverOptions, clientOptions);
  await client.start();
  context.subscriptions.push({ dispose: () => client?.stop() });
}

export function deactivate(): Promise<void> | undefined {
  return client?.stop();
}
